"""PDF report generation using ReportLab."""

import io
from datetime import datetime
from decimal import Decimal

from reportlab.lib import colors
from reportlab.lib.pagesizes import letter
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import inch
from reportlab.platypus import (
    Paragraph,
    SimpleDocTemplate,
    Spacer,
    Table,
    TableStyle,
)

import structlog

logger = structlog.get_logger(__name__)


def generate_report_pdf(lead, result_json: dict) -> io.BytesIO:
    """Generate a formatted PDF renovation report."""
    buffer = io.BytesIO()
    doc = SimpleDocTemplate(
        buffer,
        pagesize=letter,
        rightMargin=0.75 * inch,
        leftMargin=0.75 * inch,
        topMargin=0.75 * inch,
        bottomMargin=0.75 * inch,
    )

    styles = getSampleStyleSheet()
    title_style = ParagraphStyle(
        "ReportTitle",
        parent=styles["Heading1"],
        fontSize=22,
        spaceAfter=20,
        textColor=colors.HexColor("#1a365d"),
    )
    heading_style = ParagraphStyle(
        "SectionHeading",
        parent=styles["Heading2"],
        fontSize=14,
        spaceBefore=16,
        spaceAfter=8,
        textColor=colors.HexColor("#2d3748"),
    )
    body_style = styles["Normal"]
    body_style.fontSize = 10
    body_style.leading = 14

    elements = []

    # ── Title ────────────────────────────────────────────────────────────
    elements.append(Paragraph("RenovAI — Renovation Report", title_style))
    elements.append(Spacer(1, 4))

    # Meta info
    summary = result_json.get("summary", {})
    meta_lines = [
        f"<b>Project Type:</b> {summary.get('project_type', lead.project_type).replace('_', ' ').title()}",
        f"<b>Style:</b> {summary.get('style', lead.style).title()}",
        f"<b>City:</b> {lead.city or 'Not specified'}",
        f"<b>Date:</b> {datetime.utcnow().strftime('%B %d, %Y')}",
    ]
    for line in meta_lines:
        elements.append(Paragraph(line, body_style))
    elements.append(Spacer(1, 16))

    # ── Renovation Plan ──────────────────────────────────────────────────
    plan_items = result_json.get("renovation_plan", [])
    if plan_items:
        elements.append(Paragraph("Renovation Plan", heading_style))
        for item in plan_items:
            elements.append(Paragraph(f"<b>{item.get('title', '')}</b>", body_style))
            elements.append(Paragraph(item.get("details", ""), body_style))
            elements.append(Spacer(1, 6))

    # ── Scope of Work ────────────────────────────────────────────────────
    scope_items = result_json.get("scope_items", [])
    if scope_items:
        elements.append(Paragraph("Scope of Work", heading_style))
        for item in scope_items:
            priority = item.get("priority", "should").upper()
            elements.append(
                Paragraph(f"<b>[{priority}]</b> {item.get('title', '')} — {item.get('details', '')}", body_style)
            )
            elements.append(Spacer(1, 4))

    # ── Materials ────────────────────────────────────────────────────────
    materials = result_json.get("materials", [])
    if materials:
        elements.append(Paragraph("Materials", heading_style))
        mat_data = [["Material", "Qty", "Notes"]]
        for m in materials:
            mat_data.append([m.get("name", ""), m.get("qty", ""), m.get("notes", "")])
        mat_table = Table(mat_data, colWidths=[2.5 * inch, 1 * inch, 3 * inch])
        mat_table.setStyle(
            TableStyle(
                [
                    ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#edf2f7")),
                    ("TEXTCOLOR", (0, 0), (-1, 0), colors.HexColor("#2d3748")),
                    ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
                    ("FONTSIZE", (0, 0), (-1, -1), 9),
                    ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#e2e8f0")),
                    ("VALIGN", (0, 0), (-1, -1), "TOP"),
                    ("LEFTPADDING", (0, 0), (-1, -1), 6),
                    ("RIGHTPADDING", (0, 0), (-1, -1), 6),
                    ("TOPPADDING", (0, 0), (-1, -1), 4),
                    ("BOTTOMPADDING", (0, 0), (-1, -1), 4),
                ]
            )
        )
        elements.append(mat_table)
        elements.append(Spacer(1, 12))

    # ── Estimate ─────────────────────────────────────────────────────────
    estimate = result_json.get("estimate", {})
    if estimate:
        elements.append(Paragraph("Cost Estimate", heading_style))
        est_data = [["Category", "Item", "Low ($)", "High ($)"]]
        for line in estimate.get("lines", []):
            est_data.append(
                [
                    line.get("category", "").title(),
                    line.get("name", ""),
                    f"${line.get('low', 0):,.0f}",
                    f"${line.get('high', 0):,.0f}",
                ]
            )
        # Total row
        est_data.append(
            [
                "",
                "TOTAL",
                f"${estimate.get('low', 0):,.0f}",
                f"${estimate.get('high', 0):,.0f}",
            ]
        )

        est_table = Table(est_data, colWidths=[1.3 * inch, 2.5 * inch, 1.3 * inch, 1.3 * inch])
        est_table.setStyle(
            TableStyle(
                [
                    ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#1a365d")),
                    ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
                    ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
                    ("FONTSIZE", (0, 0), (-1, -1), 9),
                    ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#e2e8f0")),
                    ("BACKGROUND", (0, -1), (-1, -1), colors.HexColor("#edf2f7")),
                    ("FONTNAME", (0, -1), (-1, -1), "Helvetica-Bold"),
                    ("ALIGN", (2, 0), (-1, -1), "RIGHT"),
                    ("LEFTPADDING", (0, 0), (-1, -1), 6),
                    ("RIGHTPADDING", (0, 0), (-1, -1), 6),
                    ("TOPPADDING", (0, 0), (-1, -1), 4),
                    ("BOTTOMPADDING", (0, 0), (-1, -1), 4),
                ]
            )
        )
        elements.append(est_table)
        elements.append(Spacer(1, 12))

    # ── Timeline ─────────────────────────────────────────────────────────
    timeline = result_json.get("timeline", [])
    if timeline:
        elements.append(Paragraph("Project Timeline", heading_style))
        for phase in timeline:
            elements.append(
                Paragraph(
                    f"<b>{phase.get('phase', '')}</b> — {phase.get('days', 0)} days: {phase.get('details', '')}",
                    body_style,
                )
            )
            elements.append(Spacer(1, 4))

    # ── Assumptions & Warnings ───────────────────────────────────────────
    assumptions = result_json.get("assumptions", [])
    if assumptions:
        elements.append(Paragraph("Assumptions", heading_style))
        for a in assumptions:
            elements.append(Paragraph(f"• {a}", body_style))

    warnings = result_json.get("warnings", [])
    if warnings:
        elements.append(Paragraph("Important Warnings", heading_style))
        for w in warnings:
            elements.append(Paragraph(f"⚠ {w}", body_style))

    # ── Disclaimer ───────────────────────────────────────────────────────
    elements.append(Spacer(1, 24))
    disclaimer_style = ParagraphStyle(
        "Disclaimer",
        parent=body_style,
        fontSize=8,
        textColor=colors.HexColor("#718096"),
        leading=10,
    )
    elements.append(
        Paragraph(
            "DISCLAIMER: This report provides estimated renovation costs based on AI analysis. "
            "Actual costs may vary. A professional site visit is recommended before proceeding. "
            "Structural, electrical, and plumbing work should be assessed by licensed professionals. "
            "This estimate does not constitute a binding quote or contract.",
            disclaimer_style,
        )
    )

    doc.build(elements)
    buffer.seek(0)
    return buffer
