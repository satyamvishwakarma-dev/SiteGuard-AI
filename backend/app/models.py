"""SQLAlchemy ORM models — strictly Zero-PII (anonymous worker tags only)."""
from __future__ import annotations
from datetime import datetime, timezone
from sqlalchemy import Boolean, Column, DateTime, Float, ForeignKey, Integer, String, Text
from sqlalchemy.orm import relationship
from app.database import Base


def utcnow() -> datetime:
    return datetime.now(timezone.utc)


class Camera(Base):
    __tablename__ = "cameras"

    id = Column(Integer, primary_key=True, index=True)
    code = Column(String(32), unique=True, nullable=False, index=True)
    name = Column(String(120), nullable=False)
    zone = Column(String(80), nullable=False)
    source = Column(String(255), default="demo")
    is_active = Column(Boolean, default=True, nullable=False)
    night_mode = Column(Boolean, default=False, nullable=False)
    status = Column(String(32), default="safe", nullable=False)
    fps = Column(Float, default=30.0)
    last_frame_at = Column(DateTime(timezone=True), nullable=True)
    created_at = Column(DateTime(timezone=True), default=utcnow)

    @property
    def source_type(self) -> str:
        return "video" if (self.source or "").startswith("upload://") else ("demo" if self.source == "demo" else "camera")


class Team(Base):
    __tablename__ = "teams"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100), unique=True, nullable=False)
    zone = Column(String(80), nullable=False)
    safety_score = Column(Float, default=94.0, nullable=False)
    streak_days = Column(Integer, default=14, nullable=False)
    nudge_response_rate = Column(Float, default=100.0, nullable=False)
    worker_count = Column(Integer, default=45, nullable=False)
    updated_at = Column(DateTime(timezone=True), default=utcnow, onupdate=utcnow)

    workers = relationship("Worker", back_populates="team")
    nudges = relationship("Nudge", back_populates="team")


class Worker(Base):
    """Zero-PII anonymous worker entity (W-01 tags only — never stores faces or names)."""
    __tablename__ = "workers"

    id = Column(Integer, primary_key=True, index=True)
    anon_tag = Column(String(24), unique=True, nullable=False, index=True)
    role = Column(String(32), default="worker", nullable=False)
    team_id = Column(Integer, ForeignKey("teams.id"), nullable=True)
    zone = Column(String(80), default="Zone 04 Crane 3", nullable=False)
    pos_x = Column(Float, default=0.5, nullable=False)
    pos_y = Column(Float, default=0.5, nullable=False)
    ppe_compliant = Column(Boolean, default=True, nullable=False)
    status = Column(String(32), default="safe", nullable=False)
    last_seen_at = Column(DateTime(timezone=True), default=utcnow)

    team = relationship("Team", back_populates="workers")


class Alert(Base):
    __tablename__ = "alerts"

    id = Column(Integer, primary_key=True, index=True)
    camera_id = Column(Integer, ForeignKey("cameras.id"), nullable=True)
    worker_tag = Column(String(24), nullable=True)
    alert_type = Column(String(64), nullable=False, index=True)
    severity = Column(String(24), default="warning", nullable=False)
    title = Column(String(200), nullable=False)
    zone = Column(String(80), nullable=False)
    detail = Column(Text, default="")
    legal_clause = Column(String(160), nullable=True)
    legal_explanation = Column(Text, nullable=True)
    recommended_action = Column(Text, nullable=True)
    action_taken = Column(String(180), default="Supervisor notified")
    audio_url = Column(String(255), nullable=True)
    acknowledged = Column(Boolean, default=False, nullable=False)
    acknowledged_at = Column(DateTime(timezone=True), nullable=True)
    created_at = Column(DateTime(timezone=True), default=utcnow, index=True)


class NearMiss(Base):
    __tablename__ = "near_misses"

    id = Column(Integer, primary_key=True, index=True)
    camera_id = Column(Integer, ForeignKey("cameras.id"), nullable=True)
    worker_tag = Column(String(24), nullable=False)
    machinery_id = Column(String(48), nullable=False)
    zone = Column(String(80), nullable=False)
    distance_m = Column(Float, nullable=False)
    ttc_seconds = Column(Float, nullable=False)
    risk_level = Column(String(24), default="high", nullable=False)
    resolved = Column(Boolean, default=False, nullable=False)
    pos_x = Column(Float, default=0.52)
    pos_y = Column(Float, default=0.27)
    created_at = Column(DateTime(timezone=True), default=utcnow, index=True)


class HazardReport(Base):
    __tablename__ = "hazard_reports"

    id = Column(Integer, primary_key=True, index=True)
    source = Column(String(64), default="Field Web Form", nullable=False)
    zone = Column(String(80), nullable=False)
    title = Column(String(200), nullable=False)
    description = Column(Text, nullable=False)
    reporter_tag = Column(String(48), default="Anonymous (#842)", nullable=False)
    severity = Column(String(24), default="warning", nullable=False)
    photo_url = Column(String(255), nullable=True)
    verified = Column(Boolean, default=False, nullable=False)
    status = Column(String(64), default="", nullable=False)
    created_at = Column(DateTime(timezone=True), default=utcnow, index=True)


class Nudge(Base):
    __tablename__ = "nudges"

    id = Column(Integer, primary_key=True, index=True)
    team_id = Column(Integer, ForeignKey("teams.id"), nullable=True)
    zone = Column(String(80), default="All Zones", nullable=False)
    category = Column(String(48), default="hydration", nullable=False)
    message = Column(Text, nullable=False)
    acknowledged = Column(Boolean, default=True, nullable=False)
    created_at = Column(DateTime(timezone=True), default=utcnow, index=True)

    team = relationship("Team", back_populates="nudges")


class DailyReport(Base):
    __tablename__ = "daily_reports"

    id = Column(Integer, primary_key=True, index=True)
    site_name = Column(String(120), default="Site Alpha-04 • Greater Noida", nullable=False)
    report_date = Column(String(32), nullable=False)
    file_path = Column(String(255), nullable=False)
    total_alerts = Column(Integer, default=0)
    total_near_misses = Column(Integer, default=0)
    team_safety_score = Column(Float, default=94.0)
    created_at = Column(DateTime(timezone=True), default=utcnow)
