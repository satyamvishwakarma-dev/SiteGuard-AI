"""SiteGuard AI — FastAPI Application Entrypoint (Dual-Lane Local-First Safety Engine)."""
from __future__ import annotations
import asyncio
import logging
from contextlib import asynccontextmanager
from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from app.config import settings
from app.database import SessionLocal, init_db
from app.models import Camera
from app.routers import alerts, analytics, cameras, hazards, health, reports, rules, teams, twin, voice
from app.services.rag_engine import rag_engine
from app.services.scheduler import site_scheduler
from app.services.vision_pipeline import vision_manager
from app.ws_manager import ws_manager

logging.basicConfig(level=logging.INFO, format="%(asctime)s | %(levelname)-7s | %(name)s | %(message)s")
logger = logging.getLogger("siteguard.main")


@asynccontextmanager
async def lifespan(app: FastAPI):
    init_db()
    ws_manager.bind_loop(asyncio.get_running_loop())

    db = SessionLocal()
    try:
        if db.query(Camera).count() == 0:
            from scripts.seed_demo_data import seed_all
            seed_all()
            logger.info("Database was empty — seeded initial SiteGuard AI demo dataset")
    except Exception as exc:
        logger.warning("Auto-seed skipped: %s", exc)
    finally:
        db.close()

    rag_engine.init_vector_store()
    rag_engine.start_worker()
    vision_manager.start_all()
    site_scheduler.start()
    yield
    site_scheduler.stop()
    vision_manager.stop_all()
    await rag_engine.stop_worker()


app = FastAPI(
    title="SiteGuard AI Backend",
    description="Dual-Lane Local-First Construction Safety AI (Fast Lane Vision + Smart Lane BOCW/OSHA RAG)",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.mount("/static/audio", StaticFiles(directory=str(settings.audio_dir)), name="audio")
app.mount("/static/uploads", StaticFiles(directory=str(settings.uploads_dir)), name="uploads")

for r in (health.router, cameras.router, alerts.router, twin.router, teams.router, hazards.router, rules.router, voice.router, reports.router, analytics.router):
    app.include_router(r)


@app.websocket("/ws/events")
async def websocket_events(websocket: WebSocket):
    await ws_manager.connect(websocket)
    try:
        await websocket.send_json({"event": "twin_update", "data": vision_manager.get_twin_snapshot()})
        while True:
            msg = await websocket.receive_text()
            if msg == "ping":
                await websocket.send_json({"event": "pong", "data": {}})
    except (WebSocketDisconnect, Exception):
        ws_manager.disconnect(websocket)
