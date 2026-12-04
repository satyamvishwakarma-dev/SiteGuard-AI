"""Anonymous Team Safety Leaderboard and Positive Nudges (Zero-PII)."""
from __future__ import annotations
from typing import List
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from app.database import get_db
from app.models import Nudge, Team
from app.schemas import NudgeCreate, NudgeOut, TeamOut
from app.ws_manager import ws_manager

router = APIRouter(prefix="/api", tags=["Teams & Nudges"])


@router.get("/teams/leaderboard", response_model=List[TeamOut])
def get_leaderboard(db: Session = Depends(get_db)):
    return db.query(Team).order_by(Team.safety_score.desc()).all()


@router.get("/nudges", response_model=List[NudgeOut])
def list_nudges(db: Session = Depends(get_db)):
    return db.query(Nudge).order_by(Nudge.created_at.desc()).limit(30).all()


@router.post("/nudges", response_model=NudgeOut, status_code=201)
async def create_nudge(payload: NudgeCreate, db: Session = Depends(get_db)):
    nudge = Nudge(
        team_id=payload.team_id,
        zone=payload.zone,
        category=payload.category,
        message=payload.message,
        acknowledged=True,
    )
    db.add(nudge)
    db.commit()
    db.refresh(nudge)
    await ws_manager.broadcast("nudge", {"id": nudge.id, "team_id": nudge.team_id, "zone": nudge.zone, "category": nudge.category, "message": nudge.message})
    return nudge
