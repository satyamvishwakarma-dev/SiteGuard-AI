"""Camera CRUD, start/stop controls, night-mode toggle, and MJPEG live stream."""
from __future__ import annotations
import asyncio
from pathlib import Path
from typing import List, Union
from uuid import uuid4

import cv2
from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile
from fastapi.responses import Response, StreamingResponse
from sqlalchemy.orm import Session
from app.config import settings
from app.database import get_db
from app.models import Camera
from app.schemas import CameraCreate, CameraOut, CameraUpdate
from app.services.vision_pipeline import vision_manager

router = APIRouter(prefix="/api", tags=["Cameras"])
MAX_VIDEO_BYTES = 500 * 1024 * 1024
ALLOWED_VIDEO_SUFFIXES = {".mp4", ".mov", ".avi", ".mkv", ".webm", ".m4v"}


def _resolve_camera(db: Session, camera_id: Union[int, str]) -> Camera:
    cam = None
    if isinstance(camera_id, int) or str(camera_id).isdigit():
        cam = db.query(Camera).filter(Camera.id == int(camera_id)).first()
    if cam is None:
        cam = db.query(Camera).filter(Camera.code == str(camera_id)).first()
    if cam is None:
        raise HTTPException(status_code=404, detail=f"Camera '{camera_id}' not found")
    return cam


@router.get("/cameras", response_model=List[CameraOut])
def list_cameras(db: Session = Depends(get_db)):
    return db.query(Camera).order_by(Camera.id.asc()).all()


@router.post("/cameras", response_model=CameraOut, status_code=201)
def create_camera(payload: CameraCreate, db: Session = Depends(get_db)):
    cam = Camera(**payload.model_dump())
    db.add(cam)
    db.commit()
    db.refresh(cam)
    if cam.is_active:
        vision_manager.start_camera(cam.id)
    return cam


@router.post("/cameras/upload", response_model=CameraOut, status_code=201)
async def upload_video(
    file: UploadFile = File(...),
    zone: str = Form("Uploaded video"),
    db: Session = Depends(get_db),
):
    """Store a construction clip and immediately run it through the camera pipeline."""
    original_name = Path(file.filename or "construction-video.mp4").name
    suffix = Path(original_name).suffix.lower()
    if suffix not in ALLOWED_VIDEO_SUFFIXES:
        await file.close()
        raise HTTPException(status_code=415, detail="Upload an MP4, MOV, AVI, MKV, WebM, or M4V video.")

    stored_name = f"upload-{uuid4().hex}{suffix}"
    destination = settings.uploads_dir / stored_name
    total_bytes = 0
    try:
        with destination.open("wb") as output:
            while chunk := await file.read(1024 * 1024):
                total_bytes += len(chunk)
                if total_bytes > MAX_VIDEO_BYTES:
                    raise HTTPException(status_code=413, detail="Video exceeds the 500 MB upload limit.")
                output.write(chunk)

        if total_bytes == 0:
            raise HTTPException(status_code=400, detail="The uploaded video is empty.")

        capture = cv2.VideoCapture(str(destination))
        readable, _ = capture.read()
        capture.release()
        if not readable:
            raise HTTPException(status_code=400, detail="The file could not be decoded as a video.")

        safe_zone = (zone or "Uploaded video").strip()[:80] or "Uploaded video"
        stem = Path(original_name).stem[:96] or "Construction video"
        cam = Camera(
            code=f"vid-{uuid4().hex[:10]}",
            name=f"VIDEO • {stem}"[:120],
            zone=safe_zone,
            source=f"upload://{stored_name}",
            is_active=True,
            night_mode=False,
            status="safe",
            fps=24.0,
        )
        db.add(cam)
        db.commit()
        db.refresh(cam)
        vision_manager.start_camera(cam.id)
        return cam
    except HTTPException:
        destination.unlink(missing_ok=True)
        raise
    except Exception as exc:
        db.rollback()
        destination.unlink(missing_ok=True)
        raise HTTPException(status_code=500, detail=f"Could not start video analysis: {exc}") from exc
    finally:
        await file.close()


@router.patch("/cameras/{camera_id}", response_model=CameraOut)
def update_camera(camera_id: str, payload: CameraUpdate, db: Session = Depends(get_db)):
    cam = _resolve_camera(db, camera_id)
    for k, v in payload.model_dump(exclude_unset=True).items():
        setattr(cam, k, v)
    db.commit()
    db.refresh(cam)
    if cam.is_active:
        vision_manager.start_camera(cam.id)
    return cam


@router.post("/cameras/{camera_id}/start", response_model=CameraOut)
def start_camera(camera_id: str, db: Session = Depends(get_db)):
    cam = _resolve_camera(db, camera_id)
    cam.is_active = True
    db.commit()
    db.refresh(cam)
    vision_manager.start_camera(cam.id)
    return cam


@router.post("/cameras/{camera_id}/stop", response_model=CameraOut)
def stop_camera(camera_id: str, db: Session = Depends(get_db)):
    cam = _resolve_camera(db, camera_id)
    cam.is_active = False
    db.commit()
    db.refresh(cam)
    vision_manager.stop_camera(cam.id)
    return cam


@router.get("/stream/{camera_id}")
async def stream_camera(camera_id: str, db: Session = Depends(get_db)):
    cam = _resolve_camera(db, camera_id)
    if cam.is_active:
        vision_manager.start_camera(cam.id)

    async def mjpeg_generator():
        while True:
            frame = vision_manager.get_latest_jpeg(cam.id)
            if frame:
                yield b"--frame\r\nContent-Type: image/jpeg\r\n\r\n" + frame + b"\r\n"
            await asyncio.sleep(0.16)

    return StreamingResponse(mjpeg_generator(), media_type="multipart/x-mixed-replace; boundary=frame")


@router.get("/snapshot/{camera_id}")
def snapshot_camera(camera_id: str, db: Session = Depends(get_db)):
    """Return the latest processed frame as a cache-busted JPEG for browser previews."""
    cam = _resolve_camera(db, camera_id)
    if cam.is_active:
        vision_manager.start_camera(cam.id)
    frame = vision_manager.get_latest_jpeg(cam.id)
    if not frame:
        raise HTTPException(status_code=503, detail="Camera frame is warming up; retry shortly.")
    return Response(
        content=frame,
        media_type="image/jpeg",
        headers={
            "Cache-Control": "no-store, no-cache, must-revalidate, max-age=0",
            "Pragma": "no-cache",
            "Expires": "0",
        },
    )
