"""Pydantic v2 request and response schemas."""
from __future__ import annotations
from datetime import datetime
from typing import List, Optional
from pydantic import BaseModel, ConfigDict, Field


class CameraCreate(BaseModel):
    code: str
    name: str
    zone: str
    source: str = "demo"
    night_mode: bool = False


class CameraUpdate(BaseModel):
    name: Optional[str] = None
    zone: Optional[str] = None
    source: Optional[str] = None
    night_mode: Optional[bool] = None
    is_active: Optional[bool] = None
    status: Optional[str] = None


class CameraOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    code: str
    name: str
    zone: str
    source: str
    source_type: str = "camera"
    is_active: bool
    night_mode: bool
    status: str
    fps: float


class AlertOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    camera_id: Optional[int] = None
    worker_tag: Optional[str] = None
    alert_type: str
    severity: str
    title: str
    zone: str
    detail: str
    legal_clause: Optional[str] = None
    legal_explanation: Optional[str] = None
    recommended_action: Optional[str] = None
    action_taken: str
    audio_url: Optional[str] = None
    acknowledged: bool
    created_at: datetime


class NearMissOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    camera_id: Optional[int] = None
    worker_tag: str
    machinery_id: str
    zone: str
    distance_m: float
    ttc_seconds: float
    risk_level: str
    resolved: bool
    pos_x: float
    pos_y: float
    created_at: datetime


class TeamOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    name: str
    zone: str
    safety_score: float
    streak_days: int
    nudge_response_rate: float
    worker_count: int


class NudgeCreate(BaseModel):
    team_id: Optional[int] = None
    zone: str = "Zone 04 Crane 3"
    category: str = "hydration"
    message: str = "Hydration & shade break recommended — Heat Index 31°C."


class NudgeOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    team_id: Optional[int] = None
    zone: str
    category: str
    message: str
    acknowledged: bool
    created_at: datetime


class HazardReportOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    source: str
    zone: str
    title: str
    description: str
    reporter_tag: str
    severity: str
    photo_url: Optional[str] = None
    verified: bool
    status: str
    created_at: datetime


class RuleAskRequest(BaseModel):
    question: str = Field(..., min_length=2, max_length=600)
    zone: Optional[str] = None


class RuleCitation(BaseModel):
    id: str
    code: str
    title: str
    summary: str
    action: str
    score: float = 0.0


class RuleAskResponse(BaseModel):
    question: str
    answer: str
    provider: str
    citations: List[RuleCitation]


class TwinConfig(BaseModel):
    radar_zone: str = "Zone 04 Crane 3"
    crane_x: float = 0.52
    crane_y: float = 0.27
    inner_ring_m: float = 15.0
    outer_ring_m: float = 30.0
    show_permits: bool = True
    show_crane_radius: bool = True


class TwinSimulateRequest(BaseModel):
    scenario: str = Field(..., pattern="^(breach|step_back|man_down)$")
    zone: str = "Zone 04 Crane 3"


class DailyReportOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    site_name: str
    report_date: str
    total_alerts: int
    total_near_misses: int
    team_safety_score: float
    download_url: str
    created_at: datetime
