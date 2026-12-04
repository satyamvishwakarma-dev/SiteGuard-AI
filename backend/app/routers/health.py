"""Health & readiness endpoint."""
from __future__ import annotations
from datetime import datetime, timezone
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from app.config import settings
from app.database import get_db
from app.models import Alert, Camera, Team

router = APIRouter(prefix="/api", tags=["Health"])


@router.get("/health")
def health_check(db: Session = Depends(get_db)):
    return {
        "status": "ok",
        "app": settings.APP_NAME,
        "demo_mode": settings.DEMO_MODE,
        "llm_provider": settings.LLM_PROVIDER,
        "cameras_count": db.query(Camera).count(),
        "alerts_count": db.query(Alert).count(),
        "teams_count": db.query(Team).count(),
        "timestamp": datetime.now(timezone.utc).isoformat(),
    }
