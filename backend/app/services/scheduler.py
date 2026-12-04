"""APScheduler background jobs for automated daily PDF compliance reports and streak updates."""
from __future__ import annotations
import logging
from app.database import SessionLocal
from app.models import Team
from app.services.pdf_service import generate_daily_pdf

logger = logging.getLogger("siteguard.scheduler")


class SiteScheduler:
    def __init__(self) -> None:
        self._scheduler = None

    def start(self) -> None:
        try:
            from apscheduler.schedulers.background import BackgroundScheduler  # type: ignore
            self._scheduler = BackgroundScheduler(timezone="Asia/Kolkata")
            self._scheduler.add_job(self._daily_report_job, "cron", hour=18, minute=30, id="daily_pdf_report", replace_existing=True)
            self._scheduler.add_job(self._streak_update_job, "cron", hour=0, minute=5, id="daily_streak_update", replace_existing=True)
            self._scheduler.start()
            logger.info("APScheduler started (daily PDF report @ 18:30 IST)")
        except Exception as exc:
            logger.warning("APScheduler unavailable (%s); continuing without scheduled jobs", exc)

    def stop(self) -> None:
        if self._scheduler:
            try:
                self._scheduler.shutdown(wait=False)
            except Exception:
                pass

    def _daily_report_job(self) -> None:
        db = SessionLocal()
        try:
            generate_daily_pdf(db)
        except Exception as exc:
            logger.error("Scheduled daily report failed: %s", exc)
        finally:
            db.close()

    def _streak_update_job(self) -> None:
        db = SessionLocal()
        try:
            for team in db.query(Team).all():
                if team.safety_score >= 90.0:
                    team.streak_days += 1
            db.commit()
        except Exception as exc:
            logger.error("Streak update job failed: %s", exc)
        finally:
            db.close()


site_scheduler = SiteScheduler()
