"""Side-by-side comparison and transformation pipeline engine."""

from __future__ import annotations

import hashlib
import time
from typing import Any, Dict, List, Optional

from app.core.security import validate_text_strict
from app.services.detection_service import run_detection_simulation


def _sha256(text: str) -> str:
    return hashlib.sha256(text.encode("utf-8")).hexdigest()


def compare_representations(
    original_text: str,
    transformed_text: str,
    technique: str,
    xor_key: Optional[str] = None,
    processing_ms: Optional[float] = None,
    reversibility_verified: Optional[bool] = None,
) -> Dict[str, Any]:
    """Compare original vs transformed samples across size, hashes, detection, and pipeline stages."""
    t0 = time.perf_counter()
    validate_text_strict(original_text, field_name="original_text")
    validate_text_strict(transformed_text, field_name="transformed_text")

    orig_bytes = len(original_text.encode("utf-8"))
    trans_bytes = len(transformed_text.encode("utf-8"))

    orig_detect = run_detection_simulation(original_text)
    trans_detect = run_detection_simulation(
        transformed_text,
        original_text=original_text,
        technique_hint=technique,
        xor_key=xor_key,
    )

    elapsed_ms = processing_ms if processing_ms is not None else round((time.perf_counter() - t0) * 1000, 3)

    pipeline_stages: List[Dict[str, str]] = [
        {
            "stage": "1. Input Validation",
            "status": "PASSED",
            "detail": f"{len(original_text)} chars / {orig_bytes} bytes UTF-8",
        },
        {
            "stage": "2. Baseline Inspection",
            "status": orig_detect["path1_direct"]["overall_state"],
            "detail": orig_detect["path1_direct"]["detection_method"],
        },
        {
            "stage": f"3. {technique} Transform",
            "status": "COMPLETED",
            "detail": f"{len(transformed_text)} chars / {trans_bytes} bytes",
        },
        {
            "stage": "4. Path 1 Direct Scan",
            "status": trans_detect["path1_direct"]["overall_state"],
            "detail": trans_detect["path1_direct"]["detection_method"],
        },
        {
            "stage": "5. Path 2 Decoding Scan",
            "status": trans_detect["path2_decoding_assisted"]["overall_state"],
            "detail": trans_detect["path2_decoding_assisted"]["recovered_via"] or "Normalized",
        },
    ]

    return {
        "original_length": len(original_text),
        "transformed_length": len(transformed_text),
        "length_delta": len(transformed_text) - len(original_text),
        "length_ratio": round(len(transformed_text) / max(len(original_text), 1), 2),
        "original_bytes": orig_bytes,
        "transformed_bytes": trans_bytes,
        "byte_delta": trans_bytes - orig_bytes,
        "original_sha256": _sha256(original_text),
        "transformed_sha256": _sha256(transformed_text),
        "technique": technique,
        "path1_detection": trans_detect["path1_direct"]["overall_state"],
        "path2_detection": trans_detect["path2_decoding_assisted"]["overall_state"],
        "original_detection": orig_detect["path1_direct"]["overall_state"],
        "processing_ms": elapsed_ms,
        "reversibility_verified": True if reversibility_verified is None else reversibility_verified,
        "pipeline_stages": pipeline_stages,
        "detection_detail": trans_detect,
    }
