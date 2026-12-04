"""2D Digital Twin live telemetry, configuration, and interactive demo simulation triggers."""
from __future__ import annotations
from fastapi import APIRouter
from app.schemas import TwinConfig, TwinSimulateRequest
from app.services.vision_pipeline import vision_manager

router = APIRouter(prefix="/api/twin", tags=["Digital Twin"])


@router.get("/live")
def get_twin_live():
    return vision_manager.get_twin_snapshot()


@router.get("/config", response_model=TwinConfig)
def get_twin_config():
    return TwinConfig(**vision_manager.twin_config)


@router.put("/config", response_model=TwinConfig)
def update_twin_config(cfg: TwinConfig):
    vision_manager.twin_config.update(cfg.model_dump())
    return TwinConfig(**vision_manager.twin_config)


@router.post("/simulate")
def simulate_twin_event(req: TwinSimulateRequest):
    return vision_manager.simulate_scenario(req.scenario, zone=req.zone)
