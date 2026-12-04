"""Alerts and Near-Miss endpoints."""
from __future__ import annotations
from datetime import datetime, timezone
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from app.database import get_db
from app.models import Alert, NearMiss
from app.schemas import AlertOut, NearMissOut
from app.ws_manager import ws_manager

router = APIRouter(prefix="/api", tags=["Alerts & Near-Misses"])


@router.get("/alerts", response_model=List[AlertOut])
def list_alerts(
    limit: int = Query(30, ge=1, le=200),
    severity: Optional[str] = None,
    acknowledged: Optional[bool] = None,
    db: Session = Depends(get_db),
):
    q = db.query(Alert)
    if severity:
        q = q.filter(Alert.severity == severity)
    if acknowledged is not None:
        q = q.filter(Alert.acknowledged == acknowledged)
    return q.order_by(Alert.created_at.desc()).limit(limit).all()


@router.post("/alerts/{alert_id}/ack", response_model=AlertOut)
async def acknowledge_alert(alert_id: int, db: Session = Depends(get_db)):
    alert = db.query(Alert).filter(Alert.id == alert_id).first()
    if not alert:
        raise HTTPException(status_code=404, detail="Alert not found")
    alert.acknowledged = True
    alert.acknowledged_at = datetime.now(timezone.utc)
    db.commit()
    db.refresh(alert)
    await ws_manager.broadcast("alert_updated", {"id": alert.id, "acknowledged": True})
    return alert


@router.get("/near-misses", response_model=List[NearMissOut])
def list_near_misses(limit: int = Query(20, ge=1, le=100), db: Session = Depends(get_db)):
    return db.query(NearMiss).order_by(NearMiss.created_at.desc()).limit(limit).all()
