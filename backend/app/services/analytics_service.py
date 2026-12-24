"""Dynamic analytics engine powered by pandas over real SQLite experiment records."""

from __future__ import annotations

from pathlib import Path
from typing import Any, Dict, List, Optional

import pandas as pd

from app.database.db import list_experiments


def compute_analytics(db_path: Optional[Path] = None) -> Dict[str, Any]:
    """Compute all dashboard and analytics metrics strictly from stored SQLite records."""
    records = list_experiments(limit=1000, db_path=db_path)

    if not records:
        return {
            "summary": {
                "total_samples": 0,
                "total_transformations": 0,
                "detected_samples": 0,
                "undetected_samples": 0,
                "partial_samples": 0,
                "unable_samples": 0,
                "reversibility_success_rate": 0.0,
                "path1_detection_rate": 0.0,
                "path2_detection_rate": 0.0,
                "avg_processing_ms": 0.0,
            },
            "by_technique": [],
            "detection_method_comparison": [],
            "transformation_frequency": [],
            "length_comparison": [],
            "reversibility_breakdown": [],
            "recent_experiments": [],
            "activity_log": [],
        }

    df = pd.DataFrame(records)
    total = int(len(df))
    unique_samples = int(df["original_text"].nunique())

    detected_p1 = int((df["path1_status"] == "DETECTED").sum())
    undetected_p1 = int((df["path1_status"] == "NOT DETECTED").sum())
    partial_p1 = int((df["path1_status"] == "PARTIALLY MATCHED").sum())
    unable_p1 = int((df["path1_status"] == "UNABLE TO INSPECT").sum())

    detected_p2 = int((df["path2_status"] == "DETECTED").sum())
    rev_count = int(df["reversibility_verified"].sum())

    summary = {
        "total_samples": unique_samples,
        "total_transformations": total,
        "detected_samples": detected_p1,
        "undetected_samples": undetected_p1,
        "partial_samples": partial_p1,
        "unable_samples": unable_p1,
        "reversibility_success_rate": round((rev_count / total) * 100, 1),
        "path1_detection_rate": round((detected_p1 / total) * 100, 1),
        "path2_detection_rate": round((detected_p2 / total) * 100, 1),
        "avg_processing_ms": round(float(df["processing_ms"].mean()), 3),
    }

    # 1. Detection results by technique
    by_technique: List[Dict[str, Any]] = []
    for tech, grp in df.groupby("technique", sort=True):
        by_technique.append(
            {
                "technique": str(tech),
                "total": int(len(grp)),
                "detected": int((grp["path1_status"] == "DETECTED").sum()),
                "not_detected": int((grp["path1_status"] == "NOT DETECTED").sum()),
                "partially_matched": int((grp["path1_status"] == "PARTIALLY MATCHED").sum()),
                "unable": int((grp["path1_status"] == "UNABLE TO INSPECT").sum()),
                "path2_detected": int((grp["path2_status"] == "DETECTED").sum()),
                "avg_ms": round(float(grp["processing_ms"].mean()), 3),
                "reversibility_pct": round(float(grp["reversibility_verified"].mean()) * 100, 1),
            }
        )

    # 2. Detection method comparison (Path 1 Direct vs Path 2 Decoding-Assisted)
    detection_method_comparison = [
        {
            "method": "Path 1: Direct Matching",
            "detected": detected_p1,
            "partial": partial_p1,
            "not_detected": undetected_p1,
            "unable": unable_p1,
        },
        {
            "method": "Path 2: Decoding-Assisted",
            "detected": detected_p2,
            "partial": int((df["path2_status"] == "PARTIALLY MATCHED").sum()),
            "not_detected": int((df["path2_status"] == "NOT DETECTED").sum()),
            "unable": int((df["path2_status"] == "UNABLE TO INSPECT").sum()),
        },
    ]

    # 3. Transformation frequency
    freq_counts = df["technique"].value_counts()
    transformation_frequency = [
        {"technique": str(k), "count": int(v), "share_pct": round((int(v) / total) * 100, 1)}
        for k, v in freq_counts.items()
    ]

    # 4. Original vs transformed length (last 15 records chronologically)
    chrono = df.sort_values("id", ascending=True).tail(15)
    length_comparison = [
        {
            "experiment_code": str(row["experiment_code"]),
            "technique": str(row["technique"]),
            "original_length": int(row["original_length"]),
            "transformed_length": int(row["transformed_length"]),
            "original_bytes": int(row["original_bytes"]),
            "transformed_bytes": int(row["transformed_bytes"]),
            "processing_ms": float(row["processing_ms"]),
        }
        for _, row in chrono.iterrows()
    ]

    # 5. Reversibility breakdown
    reversibility_breakdown = [
        {"status": "Verified Reversible", "count": rev_count},
        {"status": "Not Verified", "count": total - rev_count},
    ]

    # 6. Recent experiments & activity log
    recent_experiments = records[:8]
    activity_log = [
        {
            "id": r["id"],
            "experiment_code": r["experiment_code"],
            "timestamp": r["created_at"],
            "action": f"{r['technique']} on '{r['sample_name']}'",
            "path1_status": r["path1_status"],
            "path2_status": r["path2_status"],
            "processing_ms": r["processing_ms"],
        }
        for r in records[:12]
    ]

    return {
        "summary": summary,
        "by_technique": by_technique,
        "detection_method_comparison": detection_method_comparison,
        "transformation_frequency": transformation_frequency,
        "length_comparison": length_comparison,
        "reversibility_breakdown": reversibility_breakdown,
        "recent_experiments": recent_experiments,
        "activity_log": activity_log,
    }
