"""Fast Lane (<2s): OpenCV + YOLOv8 + Centroid/IoU Tracker + CLAHE Night Enhancement + 2D Twin Mapper."""
from __future__ import annotations
import logging
import math
import re
import threading
import time
from dataclasses import dataclass
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple

import cv2
import numpy as np

from app.config import settings
from app.database import SessionLocal
from app.models import Alert, Camera, NearMiss
from app.services.rag_engine import rag_engine
from app.services.voice_service import voice_service
from app.ws_manager import ws_manager

logger = logging.getLogger("siteguard.vision")

SAFETY_EVENTS: Dict[str, Dict[str, str]] = {
    "no_helmet": {"type": "PPE violation", "severity": "warning", "title": "Missing hard hat detected"},
    "no_hardhat": {"type": "PPE violation", "severity": "warning", "title": "Missing hard hat detected"},
    "no_hard_hat": {"type": "PPE violation", "severity": "warning", "title": "Missing hard hat detected"},
    "no_safety_helmet": {"type": "PPE violation", "severity": "warning", "title": "Missing hard hat detected"},
    "missing_helmet": {"type": "PPE violation", "severity": "warning", "title": "Missing hard hat detected"},
    "helmet_missing": {"type": "PPE violation", "severity": "warning", "title": "Missing hard hat detected"},
    "without_helmet": {"type": "PPE violation", "severity": "warning", "title": "Missing hard hat detected"},
    "without_hardhat": {"type": "PPE violation", "severity": "warning", "title": "Missing hard hat detected"},
    "no_vest": {"type": "PPE violation", "severity": "warning", "title": "High-visibility vest missing"},
    "no_safety_vest": {"type": "PPE violation", "severity": "warning", "title": "High-visibility vest missing"},
    "missing_vest": {"type": "PPE violation", "severity": "warning", "title": "High-visibility vest missing"},
    "without_vest": {"type": "PPE violation", "severity": "warning", "title": "High-visibility vest missing"},
    "without_safety_vest": {"type": "PPE violation", "severity": "warning", "title": "High-visibility vest missing"},
    "no_harness": {"type": "Work at height", "severity": "danger", "title": "Safety harness missing"},
    "missing_harness": {"type": "Work at height", "severity": "danger", "title": "Safety harness missing"},
    "without_harness": {"type": "Work at height", "severity": "danger", "title": "Safety harness missing"},
    "fall": {"type": "Man-down", "severity": "danger", "title": "Possible worker fall detected"},
    "fallen_person": {"type": "Man-down", "severity": "danger", "title": "Possible worker fall detected"},
    "person_down": {"type": "Man-down", "severity": "danger", "title": "Possible worker fall detected"},
    "man_down": {"type": "Man-down", "severity": "danger", "title": "Possible worker fall detected"},
    "fire": {"type": "Fire risk", "severity": "danger", "title": "Possible fire detected"},
    "smoke": {"type": "Fire risk", "severity": "warning", "title": "Possible smoke detected"},
}
def normalize_class_name(name: str) -> str:
    return re.sub(r"[^a-z0-9]+", "_", str(name).strip().lower()).strip("_")


def apply_night_enhancement(frame: np.ndarray, gamma: float = 1.45) -> np.ndarray:
    """Apply CLAHE luminance equalization + gamma lift + subtle phosphor night-vision tint."""
    lab = cv2.cvtColor(frame, cv2.COLOR_BGR2LAB)
    l_chan, a_chan, b_chan = cv2.split(lab)
    clahe = cv2.createCLAHE(clipLimit=3.0, tileGridSize=(8, 8))
    l_eq = clahe.apply(l_chan)
    enhanced = cv2.cvtColor(cv2.merge((l_eq, a_chan, b_chan)), cv2.COLOR_LAB2BGR)

    inv_gamma = 1.0 / max(gamma, 0.1)
    table = np.array([((i / 255.0) ** inv_gamma) * 255 for i in range(256)], dtype="uint8")
    enhanced = cv2.LUT(enhanced, table)

    b, g, r = cv2.split(enhanced)
    g = np.clip(g.astype(np.int16) + 28, 0, 255).astype(np.uint8)
    b = (b * 0.65).astype(np.uint8)
    r = (r * 0.65).astype(np.uint8)
    return cv2.merge((b, g, r))


@dataclass
class TrackedEntity:
    tag: str
    bbox: Tuple[int, int, int, int]
    centroid: Tuple[float, float]
    velocity: Tuple[float, float] = (0.0, 0.0)
    missed: int = 0


class SimpleCentroidIoUTracker:
    """Zero-PII centroid + IoU tracker assigning anonymous W-01..W-99 tags only."""

    def __init__(self, max_distance: float = 85.0) -> None:
        self.max_distance = max_distance
        self.tracks: Dict[str, TrackedEntity] = {}
        self._next_id = 1

    @staticmethod
    def _iou(a: Tuple[int, int, int, int], b: Tuple[int, int, int, int]) -> float:
        ax1, ay1, ax2, ay2 = a
        bx1, by1, bx2, by2 = b
        ix1, iy1 = max(ax1, bx1), max(ay1, by1)
        ix2, iy2 = min(ax2, bx2), min(ay2, by2)
        inter = max(0, ix2 - ix1) * max(0, iy2 - iy1)
        if inter <= 0:
            return 0.0
        area_a = max(1, (ax2 - ax1) * (ay2 - ay1))
        area_b = max(1, (bx2 - bx1) * (by2 - by1))
        return inter / float(area_a + area_b - inter)

    def update(self, bboxes: List[Tuple[int, int, int, int]]) -> List[TrackedEntity]:
        updated = set()
        for box in bboxes:
            cx, cy = (box[0] + box[2]) / 2.0, (box[1] + box[3]) / 2.0
            best_tag, best_score = None, -1.0
            for tag, tr in self.tracks.items():
                if tag in updated:
                    continue
                dist = math.hypot(cx - tr.centroid[0], cy - tr.centroid[1])
                iou = self._iou(box, tr.bbox)
                if dist <= self.max_distance or iou > 0.25:
                    score = iou * 100.0 - dist * 0.25
                    if score > best_score:
                        best_score, best_tag = score, tag
            if best_tag is None:
                tag = f"W-{self._next_id:02d}"
                self._next_id += 1
                self.tracks[tag] = TrackedEntity(tag=tag, bbox=box, centroid=(cx, cy))
                updated.add(tag)
            else:
                tr = self.tracks[best_tag]
                tr.velocity = (cx - tr.centroid[0], cy - tr.centroid[1])
                tr.bbox = box
                tr.centroid = (cx, cy)
                tr.missed = 0
                updated.add(best_tag)
        for tag in list(self.tracks.keys()):
            if tag not in updated:
                self.tracks[tag].missed += 1
                if self.tracks[tag].missed > 15:
                    del self.tracks[tag]
        return list(self.tracks.values())


class VisionPipelineManager:
    def __init__(self) -> None:
        self._stop_event = threading.Event()
        self._threads: Dict[int, threading.Thread] = {}
        self._frames: Dict[int, bytes] = {}
        self._frame_lock = threading.Lock()
        self._yolo = None
        self._yolo_attempted = False
        self._yolo_lock = threading.Lock()
        self._inference_lock = threading.Lock()
        self._safety_violation_labels = False
        self._alert_lock = threading.Lock()
        self._alert_last_seen: Dict[Tuple[int, str], float] = {}

        self.twin_config: Dict[str, Any] = {
            "radar_zone": "Zone 04 Crane 3",
            "crane_x": 0.52,
            "crane_y": 0.27,
            "inner_ring_m": 15.0,
            "outer_ring_m": 30.0,
            "show_permits": True,
            "show_crane_radius": True,
        }
        self._breach_active = False
        self._live_workers: List[Dict[str, Any]] = [
            {"tag": "W-01", "role": "worker", "zone": "Sector 1", "x": 0.14, "y": 0.22, "vx": 0.002, "vy": 0.001, "status": "safe"},
            {"tag": "W-02", "role": "worker", "zone": "Sector 1", "x": 0.22, "y": 0.31, "vx": -0.0015, "vy": 0.001, "status": "safe"},
            {"tag": "W-03", "role": "supervisor", "zone": "Zone 04 Crane 3", "x": 0.44, "y": 0.20, "vx": 0.001, "vy": -0.001, "status": "safe"},
            {"tag": "W-04", "role": "worker", "zone": "Area C", "x": 0.77, "y": 0.22, "vx": 0.0018, "vy": 0.0012, "status": "caution"},
            {"tag": "W-05", "role": "worker", "zone": "Sector 3", "x": 0.26, "y": 0.69, "vx": -0.001, "vy": 0.001, "status": "safe"},
            {"tag": "W-06", "role": "supervisor", "zone": "Material Bay", "x": 0.68, "y": 0.68, "vx": 0.0012, "vy": -0.001, "status": "safe"},
        ]
        self._twin_thread: Optional[threading.Thread] = None

    def _get_yolo(self, force: bool = False):
        if settings.DEMO_MODE and not force:
            return self._yolo
        with self._yolo_lock:
            if self._yolo_attempted:
                return self._yolo
            self._yolo_attempted = True
            try:
                from ultralytics import YOLO  # type: ignore
                self._yolo = YOLO(settings.YOLO_MODEL)
                names = getattr(self._yolo, "names", {})
                class_names = names.values() if isinstance(names, dict) else (names or [])
                normalized_names = [normalize_class_name(name) for name in class_names]
                self._safety_violation_labels = any(name in SAFETY_EVENTS for name in normalized_names)
                logger.info("YOLOv8 loaded: %s", settings.YOLO_MODEL)
            except Exception as exc:
                logger.warning("YOLOv8 unavailable (%s); uploaded videos will stream without automatic detections", exc)
                self._yolo = None
            return self._yolo

    def start_all(self) -> None:
        self._stop_event.clear()
        db = SessionLocal()
        try:
            for cam in db.query(Camera).filter(Camera.is_active == True).all():  # noqa: E712
                self.start_camera(cam.id)
        finally:
            db.close()
        if self._twin_thread is None or not self._twin_thread.is_alive():
            self._twin_thread = threading.Thread(target=self._twin_broadcast_loop, daemon=True, name="twin-loop")
            self._twin_thread.start()

    def stop_all(self) -> None:
        self._stop_event.set()
        for t in list(self._threads.values()):
            if t.is_alive():
                t.join(timeout=1.5)
        self._threads.clear()

    def start_camera(self, camera_id: int) -> bool:
        if camera_id in self._threads and self._threads[camera_id].is_alive():
            return True
        t = threading.Thread(target=self._camera_worker_loop, args=(camera_id,), daemon=True, name=f"cam-{camera_id}")
        self._threads[camera_id] = t
        t.start()
        return True

    def stop_camera(self, camera_id: int) -> bool:
        db = SessionLocal()
        try:
            cam = db.query(Camera).filter(Camera.id == camera_id).first()
            if cam:
                cam.is_active = False
                db.commit()
        finally:
            db.close()
        return True

    def get_latest_jpeg(self, camera_id: int) -> Optional[bytes]:
        with self._frame_lock:
            return self._frames.get(camera_id)

    def _publish_video_alert(self, camera_id: int, zone: str, label: str, confidence: float) -> None:
        normalized = normalize_class_name(label)
        event = SAFETY_EVENTS.get(normalized)
        review_only = event is None and normalized in {"person", "worker", "construction_worker"} and not self._safety_violation_labels
        if event is None and not review_only:
            return

        alert_key = "ppe_review" if review_only else normalized
        cooldown = 12 * 60 * 60 if review_only else 90
        now = time.monotonic()
        with self._alert_lock:
            last_seen = self._alert_last_seen.get((camera_id, alert_key), 0.0)
            if now - last_seen < cooldown:
                return
            self._alert_last_seen[(camera_id, alert_key)] = now

        if review_only:
            alert_type = "Safety review"
            severity = "warning"
            title = "Worker detected — PPE review required"
            detail = (
                "A worker was detected, but the configured model has no explicit hazard classes for missing PPE, "
                "falls, smoke, or fire. Review the video manually; no safety violation has been confirmed."
            )
            action_taken = "Supervisor review requested"
        else:
            assert event is not None
            alert_type = event["type"]
            severity = event["severity"]
            title = f"{event['title']} in uploaded video"
            detail = f"Safety model detected '{label}' at {confidence:.0%} confidence in the uploaded video."
            action_taken = "Supervisor notified via live dashboard"

        db = SessionLocal()
        try:
            camera = db.query(Camera).filter(Camera.id == camera_id).first()
            if not camera:
                return
            camera.status = severity
            alert = Alert(
                camera_id=camera_id,
                alert_type=alert_type,
                severity=severity,
                title=title,
                zone=zone,
                detail=detail,
                action_taken=action_taken,
            )
            db.add(alert)
            db.commit()
            db.refresh(alert)
            payload = {
                "id": alert.id,
                "camera_id": camera_id,
                "alert_type": alert.alert_type,
                "severity": alert.severity,
                "title": alert.title,
                "zone": alert.zone,
                "detail": alert.detail,
                "action_taken": alert.action_taken,
                "audio_url": alert.audio_url,
                "acknowledged": alert.acknowledged,
                "created_at": alert.created_at.isoformat() if alert.created_at else None,
            }
        except Exception:
            db.rollback()
            logger.exception("Could not save video safety alert for camera %s", camera_id)
            return
        finally:
            db.close()

        if not review_only:
            rag_engine.enqueue_alert(alert.id)
        ws_manager.broadcast_threadsafe("alert", payload)

    @staticmethod
    def _hazard_overlaps_worker(worker_box: Tuple[int, int, int, int], hazard_box: Tuple[int, int, int, int]) -> bool:
        wx1, wy1, wx2, wy2 = worker_box
        hx1, hy1, hx2, hy2 = hazard_box
        center_x, center_y = (hx1 + hx2) / 2.0, (hy1 + hy2) / 2.0
        if wx1 <= center_x <= wx2 and wy1 <= center_y <= wy2:
            return True
        ix1, iy1, ix2, iy2 = max(wx1, hx1), max(wy1, hy1), min(wx2, hx2), min(wy2, hy2)
        intersection = max(0, ix2 - ix1) * max(0, iy2 - iy1)
        hazard_area = max(1, (hx2 - hx1) * (hy2 - hy1))
        return intersection / float(hazard_area) >= 0.35

    def _annotate_video_frame(self, camera_id: int, zone: str, frame: np.ndarray, yolo: Any, tracker: SimpleCentroidIoUTracker) -> int:
        try:
            # The model is shared by all camera threads. Serialize prediction setup and
            # inference so Ultralytics cannot fuse the same PyTorch model concurrently.
            with self._inference_lock:
                result = yolo(
                    frame,
                    verbose=False,
                    conf=settings.VISION_CONFIDENCE,
                    imgsz=settings.VISION_IMAGE_SIZE,
                    max_det=100,
                )[0]
            names = getattr(result, "names", None) or getattr(yolo, "names", {})
            detections = []
            person_detections = []
            safety_detections = []
            person_boxes: List[Tuple[int, int, int, int]] = []
            for box in getattr(result, "boxes", []):
                coords = tuple(int(value) for value in box.xyxy[0].tolist())
                class_id = int(box.cls[0].item())
                confidence = float(box.conf[0].item())
                label = names.get(class_id, str(class_id)) if isinstance(names, dict) else names[class_id]
                normalized = normalize_class_name(label)
                detections.append((coords, str(label), normalized, confidence))
                if normalized in {"person", "worker", "construction_worker"}:
                    person_boxes.append(coords)
                    person_detections.append((coords, confidence))
                elif normalized in SAFETY_EVENTS:
                    safety_detections.append((coords, str(label), normalized, confidence))

            tracks = tracker.update(person_boxes)
            for tracked in tracks:
                if tracked.missed > 0:
                    continue
                x1, y1, x2, y2 = tracked.bbox
                related = [hit for hit in safety_detections if self._hazard_overlaps_worker(tracked.bbox, hit[0]) and hit[3] >= 0.25]
                related.sort(key=lambda hit: (hit[2] in SAFETY_EVENTS and SAFETY_EVENTS[hit[2]]["severity"] == "danger", hit[3]), reverse=True)
                if related:
                    _, _, label_key, _ = related[0]
                    status = SAFETY_EVENTS[label_key]
                    color = (40, 50, 235) if status["severity"] == "danger" else (0, 185, 255)
                    worker_label = f"{tracked.tag} • {status['title'].upper()}"
                elif self._safety_violation_labels:
                    color = (80, 210, 110)
                    worker_label = f"{tracked.tag} • CLEAR"
                else:
                    color = (0, 185, 255)
                    worker_label = f"{tracked.tag} • PPE UNVERIFIED"
                cv2.rectangle(frame, (x1, y1), (x2, y2), color, 3)
                cv2.putText(frame, worker_label, (x1, max(18, y1 - 7)), cv2.FONT_HERSHEY_SIMPLEX, 0.52, color, 2)

            for (x1, y1, x2, y2), label, normalized, confidence in detections:
                if normalized in {"person", "worker", "construction_worker"}:
                    if confidence >= 0.45:
                        self._publish_video_alert(camera_id, zone, label, confidence)
                    continue
                event = SAFETY_EVENTS.get(normalized)
                color = (40, 50, 235) if event and event["severity"] == "danger" else ((0, 185, 255) if event else (185, 190, 200))
                cv2.rectangle(frame, (x1, y1), (x2, y2), color, 2)
                cv2.putText(frame, f"{label} {confidence:.0%}", (x1, max(16, y1 - 6)), cv2.FONT_HERSHEY_SIMPLEX, 0.48, color, 2)
                if confidence >= 0.45:
                    self._publish_video_alert(camera_id, zone, label, confidence)
            return len(person_detections)
        except Exception:
            logger.exception("Video frame analysis failed for camera %s", camera_id)
            return 0

    @staticmethod
    def _render_video_status(cam: Camera, message: str) -> np.ndarray:
        frame = np.zeros((360, 640, 3), dtype=np.uint8)
        frame[:] = (18, 22, 28)
        cv2.putText(frame, cam.name[:52], (22, 150), cv2.FONT_HERSHEY_SIMPLEX, 0.65, (210, 220, 230), 1)
        cv2.putText(frame, message, (22, 192), cv2.FONT_HERSHEY_SIMPLEX, 0.58, (0, 190, 255), 2)
        return frame

    def _render_synthetic_frame(self, cam: Camera, tick: int) -> np.ndarray:
        w, h = 640, 360
        frame = np.zeros((h, w, 3), dtype=np.uint8)
        frame[:] = (22, 18, 14)
        cv2.rectangle(frame, (0, int(h * 0.58)), (w, h), (36, 30, 24), -1)
        for gx in range(0, w, 64):
            cv2.line(frame, (gx, int(h * 0.58)), (gx, h), (48, 42, 36), 1)

        shift = int(math.sin(tick * 0.08 + cam.id) * 42)
        wx1 = max(60, min(w - 140, 210 + shift))
        wy1 = 155
        wx2 = max(140, min(w - 90, 410 - shift // 2))
        wy2 = 165

        cv2.rectangle(frame, (wx1, wy1), (wx1 + 46, wy1 + 115), (40, 170, 220), -1)
        cv2.circle(frame, (wx1 + 23, wy1 - 14), 14, (235, 235, 235), -1)

        if cam.status == "danger":
            cv2.rectangle(frame, (wx2 - 20, wy2 + 85), (wx2 + 95, wy2 + 132), (35, 45, 220), 2)
            cv2.putText(frame, "MAN-DOWN W-05 [96%]", (wx2 - 20, wy2 + 78), cv2.FONT_HERSHEY_SIMPLEX, 0.5, (70, 70, 255), 2)
            cv2.rectangle(frame, (wx1 - 6, wy1 - 32), (wx1 + 52, wy1 + 120), (80, 210, 110), 2)
            cv2.putText(frame, "W-01 HELMET+VEST", (wx1 - 6, wy1 - 38), cv2.FONT_HERSHEY_SIMPLEX, 0.45, (80, 220, 120), 1)
        elif cam.status == "warning" or self._breach_active:
            cv2.rectangle(frame, (wx1 - 8, wy1 - 34), (wx1 + 54, wy1 + 122), (0, 180, 255), 2)
            lbl = "CRANE BREACH <15m W-04" if self._breach_active else "NO HARNESS 15.2m W-03"
            cv2.putText(frame, lbl, (wx1 - 8, wy1 - 40), cv2.FONT_HERSHEY_SIMPLEX, 0.48, (0, 200, 255), 2)
        else:
            cv2.rectangle(frame, (wx1 - 6, wy1 - 32), (wx1 + 52, wy1 + 120), (80, 210, 110), 2)
            cv2.putText(frame, "W-01 PPE OK [98%]", (wx1 - 6, wy1 - 38), cv2.FONT_HERSHEY_SIMPLEX, 0.45, (80, 220, 120), 1)
            cv2.rectangle(frame, (wx2, wy2), (wx2 + 44, wy2 + 110), (40, 170, 220), -1)
            cv2.circle(frame, (wx2 + 22, wy2 - 14), 13, (235, 235, 235), -1)
            cv2.rectangle(frame, (wx2 - 6, wy2 - 30), (wx2 + 50, wy2 + 116), (80, 210, 110), 2)
            cv2.putText(frame, "W-02 PPE OK [97%]", (wx2 - 6, wy2 - 36), cv2.FONT_HERSHEY_SIMPLEX, 0.45, (80, 220, 120), 1)

        if cam.night_mode and settings.ENABLE_NIGHT_ENHANCEMENT:
            frame = apply_night_enhancement(frame)

        ts = datetime.now(timezone.utc).strftime("%H:%M:%S UTC")
        mode_tag = "NIGHT-CLAHE" if cam.night_mode else "DAYLIGHT"
        cv2.rectangle(frame, (0, 0), (w, 30), (12, 16, 24), -1)
        cv2.putText(frame, f"{cam.code.upper()} | {cam.zone} | {mode_tag} | {ts} | ZERO-PII", (10, 20), cv2.FONT_HERSHEY_SIMPLEX, 0.46, (220, 230, 240), 1)
        return frame

    def _camera_worker_loop(self, camera_id: int) -> None:
        tracker = SimpleCentroidIoUTracker()
        cap = None
        tick = 0
        interval = 1.0 / max(1, settings.VISION_FPS)

        while not self._stop_event.is_set():
            db = SessionLocal()
            try:
                cam = db.query(Camera).filter(Camera.id == camera_id).first()
                if not cam or not cam.is_active:
                    break
                source, night_mode = cam.source, cam.night_mode
            finally:
                db.close()

            frame = None
            uploaded_video = bool(source and source.startswith("upload://"))
            live_source = bool(source and source != "demo")
            should_read_source = live_source
            if should_read_source:
                if cap is None:
                    if uploaded_video:
                        stored_name = Path(source[len("upload://"):]).name
                        cap = cv2.VideoCapture(str(settings.uploads_dir / stored_name))
                    else:
                        cap = cv2.VideoCapture(int(source) if source.isdigit() else source)
                if cap is not None and cap.isOpened():
                    ok, raw = cap.read()
                    if not ok and uploaded_video:
                        cap.set(cv2.CAP_PROP_POS_FRAMES, 0)
                        ok, raw = cap.read()
                    if ok and raw is not None:
                        raw_h, raw_w = raw.shape[:2]
                        scale = min(1280.0 / max(1, raw_w), 720.0 / max(1, raw_h), 1.0)
                        frame = cv2.resize(raw, (max(1, int(raw_w * scale)), max(1, int(raw_h * scale))), interpolation=cv2.INTER_LINEAR) if scale < 1.0 else raw.copy()
                        if night_mode and settings.ENABLE_NIGHT_ENHANCEMENT:
                            frame = apply_night_enhancement(frame)
                        yolo = self._get_yolo(force=True)
                        if yolo is not None:
                            worker_count = self._annotate_video_frame(camera_id, cam.zone, frame, yolo, tracker)
                            safety_status = "PPE UNVERIFIED" if not self._safety_violation_labels else "SAFETY MODEL ACTIVE"
                            overlay_color = (0, 185, 255) if not self._safety_violation_labels else (80, 210, 110)
                            cv2.rectangle(frame, (0, 0), (frame.shape[1], 32), (12, 16, 24), -1)
                            cv2.putText(frame, f"{cam.code.upper()} | {worker_count} WORKERS | {safety_status} | {cam.zone}", (10, 22), cv2.FONT_HERSHEY_SIMPLEX, 0.55, overlay_color, 2)
                        else:
                            cv2.putText(frame, "AI MODEL UNAVAILABLE • VIDEO ONLY", (10, 24), cv2.FONT_HERSHEY_SIMPLEX, 0.48, (0, 190, 255), 1)
                elif uploaded_video:
                    frame = self._render_video_status(cam, "VIDEO SOURCE UNAVAILABLE")

            if frame is None:
                frame = self._render_video_status(cam, "VIDEO SOURCE UNAVAILABLE" if uploaded_video else "CAMERA SOURCE UNAVAILABLE") if live_source else self._render_synthetic_frame(cam, tick)

            ok, jpg = cv2.imencode(".jpg", frame, [int(cv2.IMWRITE_JPEG_QUALITY), 78])
            if ok:
                with self._frame_lock:
                    self._frames[camera_id] = jpg.tobytes()
            tick += 1
            time.sleep(interval)

        if cap is not None:
            cap.release()

    def _twin_broadcast_loop(self) -> None:
        while not self._stop_event.is_set():
            cx, cy = self.twin_config["crane_x"], self.twin_config["crane_y"]
            for w in self._live_workers:
                if self._breach_active and w["tag"] == "W-04":
                    w["x"] += (cx + 0.03 - w["x"]) * 0.25
                    w["y"] += (cy + 0.02 - w["y"]) * 0.25
                    w["status"] = "breach"
                else:
                    w["x"] += w["vx"]
                    w["y"] += w["vy"]
                    if w["x"] < 0.07 or w["x"] > 0.92:
                        w["vx"] *= -1
                    if w["y"] < 0.11 or w["y"] > 0.88:
                        w["vy"] *= -1
                    dist = math.hypot(w["x"] - cx, w["y"] - cy)
                    w["status"] = "breach" if dist < 0.075 else ("caution" if dist < 0.14 else "safe")
            ws_manager.broadcast_threadsafe("twin_update", self.get_twin_snapshot())
            time.sleep(1.2)

    def get_twin_snapshot(self) -> Dict[str, Any]:
        cx, cy = self.twin_config["crane_x"], self.twin_config["crane_y"]
        min_dist = min((math.hypot(w["x"] - cx, w["y"] - cy) for w in self._live_workers), default=0.5)
        risk = "high" if (self._breach_active or min_dist < 0.08) else ("moderate" if min_dist < 0.14 else "low")
        return {
            "config": self.twin_config,
            "risk_level": risk,
            "breach_active": self._breach_active,
            "workers": self._live_workers,
            "crane": {
                "id": "CRANE-03",
                "zone": self.twin_config["radar_zone"],
                "x": cx,
                "y": cy,
                "inner_ring_m": self.twin_config["inner_ring_m"],
                "outer_ring_m": self.twin_config["outer_ring_m"],
            },
        }

    def simulate_scenario(self, scenario: str, zone: str = "Zone 04 Crane 3") -> Dict[str, Any]:
        db = SessionLocal()
        try:
            if scenario == "step_back":
                self._breach_active = False
                for w in self._live_workers:
                    if w["tag"] == "W-04":
                        w["x"], w["y"], w["status"] = 0.78, 0.24, "safe"
                ws_manager.broadcast_threadsafe("twin_update", self.get_twin_snapshot())
                return {"scenario": "step_back", "risk_level": "low", "message": "Worker W-04 stepped clear outside 30m Crane 3 ring."}

            if scenario == "breach":
                self._breach_active = True
                for w in self._live_workers:
                    if w["tag"] == "W-04":
                        w["x"], w["y"], w["status"] = self.twin_config["crane_x"] + 0.035, self.twin_config["crane_y"] + 0.02, "breach"
                _, audio_url = voice_service.synthesize(
                    "Chetavni. Zone 04 Crane 3 ke 15 meter danger ring mein pravesh hua hai. Turant peeche hatein.",
                    lang="hi",
                )
                nm = NearMiss(
                    worker_tag="W-04", machinery_id="CRANE-03", zone=zone,
                    distance_m=9.4, ttc_seconds=3.4, risk_level="critical",
                    pos_x=self.twin_config["crane_x"] + 0.035, pos_y=self.twin_config["crane_y"] + 0.02,
                )
                db.add(nm)
                alert = Alert(
                    worker_tag="W-04", alert_type="Near-miss", severity="danger",
                    title="Worker W-04 breached 15m Crane 3 swing radius (TTC 3.4s)",
                    zone=zone,
                    detail="Predictive trajectory model flagged 3.4s collision window inside Zone 04 Crane 3.",
                    action_taken="Hindi PA Warning & Crane Hold Signal Sent",
                    audio_url=audio_url,
                )
                db.add(alert)
                db.commit()
                db.refresh(alert)
                db.refresh(nm)
                rag_engine.enqueue_alert(alert.id)
                ws_manager.broadcast_threadsafe("near_miss", {"id": nm.id, "worker_tag": nm.worker_tag, "machinery_id": nm.machinery_id, "zone": nm.zone, "distance_m": nm.distance_m, "ttc_seconds": nm.ttc_seconds, "risk_level": nm.risk_level})
                ws_manager.broadcast_threadsafe("alert", {"id": alert.id, "alert_type": alert.alert_type, "severity": alert.severity, "title": alert.title, "zone": alert.zone, "detail": alert.detail, "action_taken": alert.action_taken, "audio_url": alert.audio_url, "acknowledged": False})
                ws_manager.broadcast_threadsafe("twin_update", self.get_twin_snapshot())
                return {"scenario": "breach", "alert_id": alert.id, "near_miss_id": nm.id, "audio_url": audio_url}

            _, audio_url = voice_service.synthesize("Emergency Man Down detected in Sector 3 Pit. Dispatch site medic immediately.", lang="en")
            alert = Alert(
                worker_tag="W-05", alert_type="Man-down", severity="danger",
                title="Man-Down stationary posture detected in Sector 3 Pit",
                zone="Sector 3",
                detail="Zero motion detected for 8 seconds; BOCW Rule 41 emergency dispatch triggered.",
                action_taken="Site Medic Dispatched", audio_url=audio_url,
            )
            db.add(alert)
            db.commit()
            db.refresh(alert)
            rag_engine.enqueue_alert(alert.id)
            ws_manager.broadcast_threadsafe("alert", {"id": alert.id, "alert_type": alert.alert_type, "severity": alert.severity, "title": alert.title, "zone": alert.zone, "detail": alert.detail, "action_taken": alert.action_taken, "audio_url": alert.audio_url, "acknowledged": False})
            return {"scenario": "man_down", "alert_id": alert.id, "audio_url": audio_url}
        finally:
            db.close()


vision_manager = VisionPipelineManager()
