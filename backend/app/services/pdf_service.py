"""ReportLab Daily Safety & Statutory Compliance Audit PDF generator."""
from __future__ import annotations
from datetime import datetime, timezone
from typing import List
from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import mm
from reportlab.platypus import Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle
from sqlalchemy.orm import Session
from app.config import settings
from app.models import Alert, DailyReport, HazardReport, NearMiss, Team


def generate_daily_pdf(db: Session, site_name: str = "Site Alpha-04 • Greater Noida") -> DailyReport:
    now = datetime.now(timezone.utc)
    date_str = now.strftime("%Y-%m-%d")
    ts_slug = now.strftime("%Y%m%d_%H%M%S")
    out_path = settings.reports_dir / f"SiteGuard_Daily_Report_{ts_slug}.pdf"

    alerts: List[Alert] = db.query(Alert).order_by(Alert.created_at.desc()).limit(20).all()
    near_misses: List[NearMiss] = db.query(NearMiss).order_by(NearMiss.created_at.desc()).limit(10).all()
    teams: List[Team] = db.query(Team).order_by(Team.safety_score.desc()).all()
    hazards: List[HazardReport] = db.query(HazardReport).order_by(HazardReport.created_at.desc()).limit(8).all()
    avg_score = round(sum(t.safety_score for t in teams) / len(teams), 1) if teams else 94.0

    doc = SimpleDocTemplate(
        str(out_path),
        pagesize=A4,
        leftMargin=16 * mm,
        rightMargin=16 * mm,
        topMargin=16 * mm,
        bottomMargin=16 * mm,
        title=f"SiteGuard AI Daily Safety Report — {date_str}",
    )

    styles = getSampleStyleSheet()
    title_style = ParagraphStyle("SGTitle", parent=styles["Heading1"], fontSize=17, textColor=colors.HexColor("#0f172a"), spaceAfter=4)
    sub_style = ParagraphStyle("SGSub", parent=styles["Normal"], fontSize=9.5, textColor=colors.HexColor("#475569"), spaceAfter=12)
    h2_style = ParagraphStyle("SGH2", parent=styles["Heading2"], fontSize=12, textColor=colors.HexColor("#1e3a8a"), spaceBefore=12, spaceAfter=6)
    cell_style = ParagraphStyle("SGCell", parent=styles["Normal"], fontSize=8.5, leading=11)

    story = [
        Paragraph("SiteGuard AI — Daily Safety &amp; Statutory Audit Report", title_style),
        Paragraph(f"{site_name} &nbsp;|&nbsp; Date: {date_str} &nbsp;|&nbsp; Zero-PII Anonymous Telemetry &nbsp;|&nbsp; Team Shadow Apex", sub_style),
    ]

    kpi_table = Table(
        [
            ["Team Safety Score", "Total Alerts Logged", "Near-Miss Predictions", "Crowd Hazard Reports"],
            [f"{avg_score}%", str(len(alerts)), str(len(near_misses)), str(len(hazards))],
        ],
        colWidths=[44 * mm, 44 * mm, 44 * mm, 44 * mm],
    )
    kpi_table.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#1e293b")),
        ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
        ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
        ("FONTSIZE", (0, 0), (-1, 0), 9),
        ("BACKGROUND", (0, 1), (-1, 1), colors.HexColor("#f1f5f9")),
        ("FONTNAME", (0, 1), (-1, 1), "Helvetica-Bold"),
        ("FONTSIZE", (0, 1), (-1, 1), 13),
        ("ALIGN", (0, 0), (-1, -1), "CENTER"),
        ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
        ("BOX", (0, 0), (-1, -1), 0.75, colors.HexColor("#cbd5e1")),
        ("INNERGRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#cbd5e1")),
        ("TOPPADDING", (0, 0), (-1, -1), 7),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 7),
    ]))
    story.extend([kpi_table, Spacer(1, 8)])

    story.append(Paragraph("1. Anonymous Team Safety Leaderboard (Zero-PII)", h2_style))
    team_rows = [["Team", "Zone", "Safety Score", "LTI-Free Streak", "Nudge Rate"]]
    for t in teams:
        team_rows.append([t.name, t.zone, f"{t.safety_score:.1f}%", f"{t.streak_days} days", f"{t.nudge_response_rate:.0f}%"])
    t_table = Table(team_rows, colWidths=[50 * mm, 42 * mm, 28 * mm, 30 * mm, 26 * mm])
    t_table.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#2563eb")),
        ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
        ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
        ("FONTSIZE", (0, 0), (-1, -1), 8.5),
        ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, colors.HexColor("#f8fafc")]),
        ("GRID", (0, 0), (-1, -1), 0.4, colors.HexColor("#cbd5e1")),
        ("TOPPADDING", (0, 0), (-1, -1), 5),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 5),
    ]))
    story.append(t_table)

    story.append(Paragraph("2. Statutory RAG Alerts &amp; Interventions (BOCW Act 1996 / OSHA 1926)", h2_style))
    alert_rows = [["ID", "Zone", "Violation", "Statutory Clause", "Action Taken"]]
    for a in alerts[:12]:
        alert_rows.append([
            f"#{a.id}",
            Paragraph(a.zone, cell_style),
            Paragraph(a.title, cell_style),
            Paragraph(a.legal_clause or "BOCW Act 1996 • Sec 40", cell_style),
            Paragraph(a.action_taken or "Supervisor notified", cell_style),
        ])
    a_table = Table(alert_rows, colWidths=[14 * mm, 28 * mm, 52 * mm, 44 * mm, 38 * mm])
    a_table.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#0f172a")),
        ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
        ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
        ("FONTSIZE", (0, 0), (-1, 0), 8.5),
        ("VALIGN", (0, 0), (-1, -1), "TOP"),
        ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, colors.HexColor("#f8fafc")]),
        ("GRID", (0, 0), (-1, -1), 0.4, colors.HexColor("#cbd5e1")),
        ("TOPPADDING", (0, 0), (-1, -1), 4),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 4),
    ]))
    story.append(a_table)

    story.append(Paragraph("3. Predictive Near-Miss Trajectories (3–5s Collision Window)", h2_style))
    nm_rows = [["Worker Tag", "Machinery", "Zone", "Distance", "TTC", "Risk"]]
    for nm in near_misses[:8]:
        nm_rows.append([nm.worker_tag, nm.machinery_id, nm.zone, f"{nm.distance_m:.1f} m", f"{nm.ttc_seconds:.1f} s", nm.risk_level.upper()])
    nm_table = Table(nm_rows, colWidths=[26 * mm, 32 * mm, 44 * mm, 24 * mm, 22 * mm, 28 * mm])
    nm_table.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#b45309")),
        ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
        ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
        ("FONTSIZE", (0, 0), (-1, -1), 8.5),
        ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, colors.HexColor("#fffbeb")]),
        ("GRID", (0, 0), (-1, -1), 0.4, colors.HexColor("#fcd34d")),
        ("TOPPADDING", (0, 0), (-1, -1), 4),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 4),
    ]))
    story.append(nm_table)

    doc.build(story)

    record = DailyReport(
        site_name=site_name,
        report_date=date_str,
        file_path=str(out_path),
        total_alerts=len(alerts),
        total_near_misses=len(near_misses),
        team_safety_score=avg_score,
    )
    db.add(record)
    db.commit()
    db.refresh(record)
    return record
