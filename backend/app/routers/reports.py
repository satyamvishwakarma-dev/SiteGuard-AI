"""Daily Safety PDF Report generation & download endpoints (ReportLab)."""
from __future__ import annotations
from pathlib import Path
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session
from app.database import get_db
from app.models import DailyReport
from app.schemas import DailyReportOut
from app.services.pdf_service import generate_daily_pdf

router = APIRouter(prefix="/api/reports", tags=["Daily PDF Reports"])


@router.post("/generate", response_model=DailyReportOut)
def generate_report(
    site_name: Optional[str] = Query("Site Alpha-04 • Greater Noida"),
    db: Session = Depends(get_db),
):
    rec = generate_daily_pdf(db, site_name=site_name or "Site Alpha-04 • Greater Noida")
    return DailyReportOut(
        id=rec.id, site_name=rec.site_name, report_date=rec.report_date,
        total_alerts=rec.total_alerts, total_near_misses=rec.total_near_misses,
        team_safety_score=rec.team_safety_score,
        download_url=f"/api/reports/{rec.id}/download",
        created_at=rec.created_at,
    )


@router.get("/{report_id}/download")
def download_report(report_id: int, db: Session = Depends(get_db)):
    rec = db.query(DailyReport).filter(DailyReport.id == report_id).first()
    if not rec or not Path(rec.file_path).exists():
        raise HTTPException(status_code=404, detail="Report PDF not found")
    return FileResponse(path=rec.file_path, media_type="application/pdf", filename=Path(rec.file_path).name)
