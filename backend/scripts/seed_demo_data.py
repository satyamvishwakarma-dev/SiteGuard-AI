"""Seed realistic Zero-PII demo data into siteguard.db (cameras, 3 teams, 30 alerts, 8 near-misses, nudges, hazards)."""
from __future__ import annotations
import sys
from datetime import datetime, timedelta, timezone
from pathlib import Path

BACKEND_DIR = Path(__file__).resolve().parent.parent
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from app.database import SessionLocal, init_db
from app.models import Alert, Camera, HazardReport, NearMiss, Nudge, Team, Worker


def seed_all(force: bool = False) -> dict:
    init_db()
    db = SessionLocal()
    try:
        if not force and db.query(Camera).count() > 0:
            return {"status": "already_seeded"}

        if force:
            for model in (Alert, NearMiss, HazardReport, Nudge, Worker, Team, Camera):
                db.query(model).delete()
            db.commit()

        now = datetime.now(timezone.utc)

        cameras = [
            Camera(code="cam-01", name="CAM-01 • Sector 1 North", zone="Sector 1", source="demo", is_active=True, night_mode=False, status="safe", fps=30.0),
            Camera(code="cam-02", name="CAM-02 • Scaffolding Tower B", zone="Scaffolding B", source="demo", is_active=True, night_mode=False, status="warning", fps=30.0),
            Camera(code="cam-03", name="CAM-03 • Sector 3 Pit", zone="Sector 3", source="demo", is_active=True, night_mode=True, status="danger", fps=24.0),
            Camera(code="cam-04", name="CAM-04 • Zone 04 Crane 3 Bay", zone="Zone 04 Crane 3", source="demo", is_active=True, night_mode=False, status="safe", fps=30.0),
        ]
        db.add_all(cameras)
        db.flush()

        teams = [
            Team(name="Zone 04 Structural Crew", zone="Zone 04 Crane 3", safety_score=96.4, streak_days=18, nudge_response_rate=100.0, worker_count=48),
            Team(name="Sector 1 & 2 Civil Squad", zone="Sector 1", safety_score=94.0, streak_days=14, nudge_response_rate=100.0, worker_count=52),
            Team(name="Sector 3 Excavation Team", zone="Sector 3", safety_score=91.6, streak_days=9, nudge_response_rate=96.5, worker_count=42),
        ]
        db.add_all(teams)
        db.flush()

        workers = [
            Worker(anon_tag="W-01", role="worker", team_id=teams[1].id, zone="Sector 1", pos_x=0.14, pos_y=0.22, ppe_compliant=True, status="safe"),
            Worker(anon_tag="W-02", role="worker", team_id=teams[1].id, zone="Sector 1", pos_x=0.22, pos_y=0.31, ppe_compliant=True, status="safe"),
            Worker(anon_tag="W-03", role="supervisor", team_id=teams[0].id, zone="Zone 04 Crane 3", pos_x=0.44, pos_y=0.20, ppe_compliant=True, status="safe"),
            Worker(anon_tag="W-04", role="worker", team_id=teams[0].id, zone="Area C", pos_x=0.77, pos_y=0.22, ppe_compliant=True, status="caution"),
            Worker(anon_tag="W-05", role="worker", team_id=teams[2].id, zone="Sector 3", pos_x=0.26, pos_y=0.69, ppe_compliant=True, status="safe"),
            Worker(anon_tag="W-06", role="supervisor", team_id=teams[2].id, zone="Material Bay", pos_x=0.68, pos_y=0.68, ppe_compliant=True, status="safe"),
        ]
        db.add_all(workers)

        alert_templates = [
            ("Work at height", "danger", "Worker at 15m height without harness", "Scaffolding Tower B", "BOCW Central Rules, 1998 • Rule 42 & Section 40", "Regional Voice PA Broadcasted", False),
            ("Man-down", "danger", "Man-Down detected in Sector 3 Pit", "Sector 3", "BOCW Central Rules, 1998 • Rule 41 & Rule 226", "Site Medic Notified Automatically", False),
            ("Near-miss", "warning", "Worker entered 3m blind-spot of Excavator EX-02", "Area C", "OSHA 29 CFR 1926.602 & IS 3696 (Part 2)", "Haptic Wristband Nudge Sent", False),
            ("PPE violation", "warning", "Missing safety helmet detected near concrete mixer", "Sector 2", "BOCW Act, 1996 • Section 40 / Rule 46", "Foreman Notified", True),
            ("Fire risk", "danger", "Pre-fire smoke plume detected near welding bay", "Sector 1", "BOCW Central Rules, 1998 • Rule 35", "Hot Work Paused & Fire Watch Alerted", True),
            ("Electrical hazard", "danger", "Electrical arc flash near temporary DB panel", "Area C", "BOCW Central Rules, 1998 • Rule 47 / OSHA 1926.403", "ELCB Isolated & Electrician Dispatched", True),
            ("Fatigue / Heat-stress", "warning", "Prolonged hunched posture detected (Heat Index 32°C)", "Zone 04 Crane 3", "BOCW Central Rules, 1998 • Rule 39 & Rule 243", "Hydration Nudge Dispatched", True),
            ("PPE violation", "warning", "High-visibility vest missing at Material Bay entry", "Material Bay", "OSHA 29 CFR 1926.100(a) / BOCW Rule 46", "Gate Supervisor Alerted", True),
            ("Near-miss", "warning", "Worker trajectory intersecting 15m Crane 3 swing arc", "Zone 04 Crane 3", "OSHA 29 CFR 1926.1424", "Hindi PA Step-Back Warning", True),
            ("Work at height", "warning", "Guardrail gap flagged on Scaffolding Deck Level 4", "Scaffolding Tower B", "OSHA 29 CFR 1926.501(b)(1)", "Carpentry Crew Assigned", True),
        ]
        alerts_to_add = []
        for i in range(30):
            tpl = alert_templates[i % len(alert_templates)]
            ack = tpl[6] if i < 3 else True
            alerts_to_add.append(Alert(
                camera_id=cameras[i % len(cameras)].id,
                worker_tag=f"W-{(i % 6) + 1:02d}",
                alert_type=tpl[0], severity=tpl[1], title=tpl[2], zone=tpl[3],
                detail=f"Fast Lane detection verified; Smart Lane attached {tpl[4]}.",
                legal_clause=tpl[4],
                legal_explanation=f"Statutory compliance check under {tpl[4]}.",
                recommended_action="Verify immediate mitigation and log supervisor sign-off.",
                action_taken=tpl[5], acknowledged=ack,
                created_at=now - timedelta(minutes=i * 17 + 3),
            ))
        db.add_all(alerts_to_add)

        near_misses = [
            NearMiss(camera_id=cameras[3].id, worker_tag="W-04", machinery_id="CRANE-03", zone="Zone 04 Crane 3", distance_m=11.2, ttc_seconds=3.8, risk_level="high", pos_x=0.55, pos_y=0.29, created_at=now - timedelta(minutes=12)),
            NearMiss(camera_id=cameras[3].id, worker_tag="W-02", machinery_id="EXCAV-02", zone="Area C", distance_m=2.6, ttc_seconds=3.2, risk_level="critical", pos_x=0.75, pos_y=0.33, created_at=now - timedelta(minutes=45)),
            NearMiss(camera_id=cameras[0].id, worker_tag="W-01", machinery_id="LOADER-04", zone="Material Bay", distance_m=4.1, ttc_seconds=4.5, risk_level="medium", pos_x=0.63, pos_y=0.73, created_at=now - timedelta(hours=1, minutes=20)),
            NearMiss(camera_id=cameras[3].id, worker_tag="W-04", machinery_id="CRANE-03", zone="Zone 04 Crane 3", distance_m=13.5, ttc_seconds=4.7, risk_level="medium", pos_x=0.49, pos_y=0.24, created_at=now - timedelta(hours=2)),
            NearMiss(camera_id=cameras[2].id, worker_tag="W-05", machinery_id="EXCAV-02", zone="Sector 3", distance_m=2.9, ttc_seconds=3.5, risk_level="high", pos_x=0.24, pos_y=0.71, created_at=now - timedelta(hours=3)),
            NearMiss(camera_id=cameras[0].id, worker_tag="W-06", machinery_id="LOADER-04", zone="Material Bay", distance_m=3.8, ttc_seconds=4.1, risk_level="medium", pos_x=0.65, pos_y=0.75, created_at=now - timedelta(hours=4)),
            NearMiss(camera_id=cameras[3].id, worker_tag="W-03", machinery_id="CRANE-03", zone="Zone 04 Crane 3", distance_m=14.1, ttc_seconds=4.9, risk_level="medium", pos_x=0.56, pos_y=0.31, created_at=now - timedelta(hours=5)),
            NearMiss(camera_id=cameras[1].id, worker_tag="W-02", machinery_id="EXCAV-02", zone="Area C", distance_m=2.4, ttc_seconds=3.1, risk_level="critical", pos_x=0.76, pos_y=0.36, created_at=now - timedelta(hours=6)),
        ]
        db.add_all(near_misses)

        nudges = [
            Nudge(team_id=teams[0].id, zone="Zone 04 Crane 3", category="praise", message="18 consecutive LTI-free days! 100% harness tie-off compliance on Tower B.", acknowledged=True, created_at=now - timedelta(hours=2)),
            Nudge(team_id=teams[1].id, zone="Sector 1", category="hydration", message="Ambient Heat Index 31°C — 10-minute shaded hydration break scheduled.", acknowledged=True, created_at=now - timedelta(hours=1)),
            Nudge(team_id=teams[2].id, zone="Sector 3", category="ppe", message="Great job maintaining 98.2% helmet & hi-vis compliance during morning shift.", acknowledged=True, created_at=now - timedelta(minutes=30)),
        ]
        db.add_all(nudges)

        hazards = [
            HazardReport(source="WhatsApp Field Bot", zone="AREA C", title="Uncapped rebar & unguarded trench", description="Uncapped rebar and unguarded trench near the north walkway.", reporter_tag="Anonymous (#719)", severity="warning", verified=False, status="", created_at=now - timedelta(minutes=22)),
            HazardReport(source="Telegram Safety Bot", zone="SECTOR 2", title="Hydraulic oil spill at Sector 2 Bay", description="Slip hazard reported near the concrete mixer loading lane. Maintenance team dispatched.", reporter_tag="Anonymous (#604)", severity="primary", verified=True, status="Cleanup In Progress", created_at=now - timedelta(minutes=48)),
            HazardReport(source="Telegram Safety Bot", zone="ZONE 04", title="Loose scaffold toe-board on Level 3", description="Toe-board clip loosened during material hoist; needs immediate re-securing.", reporter_tag="Anonymous (#512)", severity="warning", verified=False, status="", created_at=now - timedelta(hours=1, minutes=15)),
        ]
        db.add_all(hazards)

        db.commit()
        return {
            "status": "seeded", "cameras": len(cameras), "teams": len(teams),
            "workers": len(workers), "alerts": len(alerts_to_add),
            "near_misses": len(near_misses), "nudges": len(nudges), "hazards": len(hazards),
        }
    finally:
        db.close()


if __name__ == "__main__":
    print("SiteGuard AI Seed Result:", seed_all(force="--force" in sys.argv))
