"""Crowd-sourced worker hazard reports (multipart photo upload + supervisor verification)."""
from __future__ import annotations
import shutil
import uuid
from typing import List, Optional
from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile
from sqlalchemy.orm import Session
from app.config import settings
from app.database import get_db
from app.models import HazardReport
from app.schemas import HazardReportOut
from app.ws_manager import ws_manager

router = APIRouter(prefix="/api/hazards", tags=["Crowd-Sourced Hazards"])


@router.get("", response_model=List[HazardReportOut])
def list_hazards(db: Session = Depends(get_db)):
    return db.query(HazardReport).order_by(HazardReport.created_at.desc()).limit(50).all()


@router.post("", response_model=HazardReportOut, status_code=201)
async def create_hazard(
    title: str = Form(...),
    description: str = Form(...),
    zone: str = Form("AREA C"),
    source: str = Form("Telegram Safety Bot"),
    reporter_tag: str = Form("Anonymous (#842)"),
    severity: str = Form("warning"),
    photo: Optional[UploadFile] = File(None),
    db: Session = Depends(get_db),
):
    photo_url = None
    if photo and photo.filename:
        ext = photo.filename.rsplit(".", 1)[-1].lower() if "." in photo.filename else "jpg"
        safe_name = f"hazard_{uuid.uuid4().hex[:10]}.{ext}"
        with open(settings.uploads_dir / safe_name, "wb") as out_f:
            shutil.copyfileobj(photo.file, out_f)
        photo_url = f"/static/uploads/{safe_name}"

    report = HazardReport(
        source=source, zone=zone, title=title, description=description,
        reporter_tag=reporter_tag, severity=severity, photo_url=photo_url,
        verified=False, status="",
    )
    db.add(report)
    db.commit()
    db.refresh(report)

    await ws_manager.broadcast("hazard", {
        "id": report.id, "source": report.source, "zone": report.zone, "title": report.title,
        "description": report.description, "reporter_tag": report.reporter_tag,
        "severity": report.severity, "photo_url": report.photo_url, "verified": False, "status": "",
    })
    return report


@router.post("/{hazard_id}/verify", response_model=HazardReportOut)
async def verify_hazard(hazard_id: int, db: Session = Depends(get_db)):
    report = db.query(HazardReport).filter(HazardReport.id == hazard_id).first()
    if not report:
        raise HTTPException(status_code=404, detail="Hazard report not found")
    report.verified = True
    report.status = "Crew Dispatched"
    db.commit()
    db.refresh(report)
    await ws_manager.broadcast("hazard", {"id": report.id, "verified": True, "status": report.status})
    return report
