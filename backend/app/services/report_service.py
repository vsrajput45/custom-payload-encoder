"""Automated PDF (ReportLab) and CSV (pandas) laboratory report generator."""

from __future__ import annotations

import io
from pathlib import Path
from typing import Any, Dict, List

import pandas as pd
from reportlab.graphics.charts.barcharts import VerticalBarChart
from reportlab.graphics.shapes import Drawing, String
from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import mm
from reportlab.platypus import (
    Paragraph,
    SimpleDocTemplate,
    Spacer,
    Table,
    TableStyle,
)

from app.core.config import APP_NAME, APP_SUBTITLE, REPORTS_DIR


def _truncate(text: str, limit: int = 420) -> str:
    if len(text) <= limit:
        return text
    return text[:limit] + f"\n... [truncated {len(text) - limit} chars]"


def _escape_xml(text: str) -> str:
    return (
        text.replace("&", "&amp;")
        .replace("<", "&lt;")
        .replace(">", "&gt;")
    )


def export_experiments_csv(records: List[Dict[str, Any]]) -> bytes:
    """Export experiment history records as UTF-8 CSV bytes using pandas."""
    if not records:
        df = pd.DataFrame(
            columns=[
                "id",
                "experiment_code",
                "created_at",
                "sample_name",
                "technique",
                "category",
                "original_length",
                "transformed_length",
                "original_bytes",
                "transformed_bytes",
                "processing_ms",
                "reversibility_verified",
                "path1_status",
                "path2_status",
                "detection_method",
                "matched_signatures",
                "original_text",
                "transformed_text",
            ]
        )
    else:
        rows = []
        for r in records:
            rows.append(
                {
                    "id": r["id"],
                    "experiment_code": r["experiment_code"],
                    "created_at": r["created_at"],
                    "sample_name": r["sample_name"],
                    "technique": r["technique"],
                    "category": r["category"],
                    "original_length": r["original_length"],
                    "transformed_length": r["transformed_length"],
                    "original_bytes": r["original_bytes"],
                    "transformed_bytes": r["transformed_bytes"],
                    "processing_ms": r["processing_ms"],
                    "reversibility_verified": r["reversibility_verified"],
                    "path1_status": r["path1_status"],
                    "path2_status": r["path2_status"],
                    "detection_method": r["detection_method"],
                    "matched_signatures": "; ".join(r.get("matched_signatures", [])),
                    "original_text": r["original_text"],
                    "transformed_text": r["transformed_text"],
                }
            )
        df = pd.DataFrame(rows)
    return df.to_csv(index=False).encode("utf-8")


def _build_comparison_chart(exp: Dict[str, Any]) -> Drawing:
    """Build a crisp ReportLab vector bar chart comparing original vs transformed size metrics."""
    drawing = Drawing(460, 165)
    drawing.add(
        String(
            12,
            150,
            "Size & Byte Expansion Comparison (Original vs. Transformed)",
            fontName="Helvetica-Bold",
            fontSize=10,
            fillColor=colors.HexColor("#101827"),
        )
    )

    chart = VerticalBarChart()
    chart.x = 45
    chart.y = 25
    chart.height = 110
    chart.width = 380
    chart.data = [
        [exp["original_length"], exp["original_bytes"]],
        [exp["transformed_length"], exp["transformed_bytes"]],
    ]
    chart.categoryAxis.categoryNames = ["Character Length", "UTF-8 Byte Size"]
    chart.categoryAxis.labels.fontName = "Helvetica"
    chart.categoryAxis.labels.fontSize = 9
    chart.valueAxis.valueMin = 0
    max_val = max(
        exp["original_length"],
        exp["transformed_length"],
        exp["original_bytes"],
        exp["transformed_bytes"],
        10,
    )
    chart.valueAxis.valueMax = int(max_val * 1.2) + 5
    chart.valueAxis.labels.fontSize = 8
    chart.bars[0].fillColor = colors.HexColor("#3978FF")
    chart.bars[1].fillColor = colors.HexColor("#00C8FF")
    chart.barLabelFormat = "%d"
    chart.barLabels.nudge = 6
    chart.barLabels.fontSize = 8

    drawing.add(chart)
    # Legend labels
    drawing.add(String(330, 138, "■ Original", fontName="Helvetica-Bold", fontSize=8, fillColor=colors.HexColor("#3978FF")))
    drawing.add(String(385, 138, "■ Transformed", fontName="Helvetica-Bold", fontSize=8, fillColor=colors.HexColor("#00C8FF")))
    return drawing


def generate_experiment_pdf(exp: Dict[str, Any], save_copy: bool = True) -> bytes:
    """Generate an enterprise-grade academic PDF report for an experiment using ReportLab."""
    buffer = io.BytesIO()
    doc = SimpleDocTemplate(
        buffer,
        pagesize=A4,
        leftMargin=18 * mm,
        rightMargin=18 * mm,
        topMargin=16 * mm,
        bottomMargin=16 * mm,
        title=f"{APP_NAME} - {exp['experiment_code']}",
    )

    styles = getSampleStyleSheet()
    title_style = ParagraphStyle(
        "LabTitle",
        parent=styles["Heading1"],
        fontSize=17,
        textColor=colors.HexColor("#080D18"),
        spaceAfter=2,
    )
    subtitle_style = ParagraphStyle(
        "LabSubtitle",
        parent=styles["Normal"],
        fontSize=9.5,
        textColor=colors.HexColor("#3978FF"),
        spaceAfter=10,
    )
    section_style = ParagraphStyle(
        "SectionHeader",
        parent=styles["Heading2"],
        fontSize=11.5,
        textColor=colors.HexColor("#101827"),
        spaceBefore=10,
        spaceAfter=5,
    )
    body_style = ParagraphStyle(
        "LabBody",
        parent=styles["Normal"],
        fontSize=9,
        leading=13,
        textColor=colors.HexColor("#1E293B"),
    )
    mono_style = ParagraphStyle(
        "LabMono",
        parent=styles["Code"],
        fontName="Courier",
        fontSize=8,
        leading=11,
        backColor=colors.HexColor("#F1F5F9"),
        textColor=colors.HexColor("#0F172A"),
        borderPadding=6,
    )

    story: List[Any] = []

    # Header
    story.append(Paragraph(f"{APP_NAME} — EXPERIMENT ANALYSIS REPORT", title_style))
    story.append(Paragraph(APP_SUBTITLE, subtitle_style))

    # Metadata summary table
    meta_rows = [
        ["Experiment ID", exp["experiment_code"], "Date & Time (UTC)", exp["created_at"]],
        ["Sample Name", exp["sample_name"], "Category", exp["category"].upper()],
        ["Technique", exp["technique"], "Processing Time", f"{exp['processing_ms']} ms"],
        [
            "Reversibility",
            "VERIFIED" if exp["reversibility_verified"] else "NOT VERIFIED",
            "Matched Signatures",
            ", ".join(exp.get("matched_signatures", [])) or "None",
        ],
    ]
    meta_table = Table(meta_rows, colWidths=[34 * mm, 53 * mm, 36 * mm, 51 * mm])
    meta_table.setStyle(
        TableStyle(
            [
                ("BACKGROUND", (0, 0), (0, -1), colors.HexColor("#E2E8F0")),
                ("BACKGROUND", (2, 0), (2, -1), colors.HexColor("#E2E8F0")),
                ("FONTNAME", (0, 0), (-1, -1), "Helvetica"),
                ("FONTNAME", (0, 0), (0, -1), "Helvetica-Bold"),
                ("FONTNAME", (2, 0), (2, -1), "Helvetica-Bold"),
                ("FONTSIZE", (0, 0), (-1, -1), 8),
                ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#CBD5E1")),
                ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
                ("PADDING", (0, 0), (-1, -1), 5),
            ]
        )
    )
    story.append(meta_table)
    story.append(Spacer(1, 8))

    # Samples
    story.append(Paragraph("1. Original Harmless Sample", section_style))
    story.append(Paragraph(_escape_xml(_truncate(exp["original_text"])).replace("\n", "<br/>"), mono_style))

    story.append(Paragraph("2. Transformed Representation", section_style))
    story.append(Paragraph(_escape_xml(_truncate(exp["transformed_text"])).replace("\n", "<br/>"), mono_style))

    # Comparison Table
    story.append(Paragraph("3. Quantitative Comparison & Detection Results", section_style))
    comp_rows = [
        ["Parameter", "Original Sample", "Transformed Output", "Delta / Status"],
        [
            "Character Length",
            str(exp["original_length"]),
            str(exp["transformed_length"]),
            f"{exp['transformed_length'] - exp['original_length']:+d} chars",
        ],
        [
            "UTF-8 Byte Count",
            str(exp["original_bytes"]),
            str(exp["transformed_bytes"]),
            f"{exp['transformed_bytes'] - exp['original_bytes']:+d} bytes",
        ],
        [
            "Path 1 (Direct Scan)",
            "Baseline",
            exp["path1_status"],
            exp["detection_method"],
        ],
        [
            "Path 2 (Decoding-Assisted)",
            "Normalized",
            exp["path2_status"],
            "Recovered & Inspected" if exp["path2_status"] == "DETECTED" else exp["path2_status"],
        ],
        [
            "Reversibility Check",
            "Round-Trip",
            "PASSED" if exp["reversibility_verified"] else "FAILED",
            f"{exp['processing_ms']} ms",
        ],
    ]
    comp_table = Table(comp_rows, colWidths=[42 * mm, 36 * mm, 44 * mm, 52 * mm])
    comp_table.setStyle(
        TableStyle(
            [
                ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#101827")),
                ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
                ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
                ("FONTNAME", (0, 1), (-1, -1), "Helvetica"),
                ("FONTSIZE", (0, 0), (-1, -1), 8.2),
                ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#CBD5E1")),
                ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, colors.HexColor("#F8FAFC")]),
                ("PADDING", (0, 0), (-1, -1), 5),
            ]
        )
    )
    story.append(comp_table)
    story.append(Spacer(1, 8))

    # Chart
    story.append(Paragraph("4. Visual Representation Metrics", section_style))
    story.append(_build_comparison_chart(exp))

    # Findings
    story.append(Paragraph("5. Analytical Findings", section_style))
    story.append(Paragraph(_escape_xml(exp["analysis_explanation"]), body_style))

    # Defensive Recommendations
    story.append(Paragraph("6. Defensive Recommendations", section_style))
    recs = [
        "• Never rely solely on exact static string matching; combine raw inspection with safe canonicalization and bounded decoding.",
        "• Implement multi-stage normalization (whitespace folding, case normalization, escape-sequence parsing) before signature evaluation.",
        "• Flag uninspected high-entropy or keyed transformations (e.g., unknown-key XOR) for deeper telemetry review rather than assuming benignity.",
        "• Maintain strict parser bounds and zero-execution guarantees during decoding-assisted inspection to prevent parser exploits.",
    ]
    for rec in recs:
        story.append(Paragraph(rec, body_style))
        story.append(Spacer(1, 2))

    story.append(Spacer(1, 8))
    disclaimer = Paragraph(
        "<i>Academic Notice: This report was generated in an isolated laboratory simulation using harmless text samples. "
        "Simulated signature results do not evaluate or bypass commercial antivirus, EDR, IPS, or firewall products.</i>",
        ParagraphStyle("Disclaimer", parent=body_style, fontSize=7.5, textColor=colors.HexColor("#64748B")),
    )
    story.append(disclaimer)

    doc.build(story)
    pdf_bytes = buffer.getvalue()

    if save_copy:
        REPORTS_DIR.mkdir(parents=True, exist_ok=True)
        out_path = Path(REPORTS_DIR) / f"{exp['experiment_code']}.pdf"
        out_path.write_bytes(pdf_bytes)

    return pdf_bytes
