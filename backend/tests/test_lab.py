"""Comprehensive Pytest suite for the Custom Payload Encoder & Obfuscation Framework."""

from __future__ import annotations

import os
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from app.core.security import ValidationError, validate_text_strict, validate_uploaded_txt
from app.database import db
from app.main import app
from app.services.encoding_service import run_base64, run_rot13, run_xor
from app.services.obfuscation_service import run_obfuscation
from app.services.detection_service import run_detection_simulation


@pytest.fixture(autouse=True)
def isolated_db(tmp_path: Path, monkeypatch):
    """Use a fresh temporary SQLite database for every test."""
    test_db = tmp_path / "test_lab.db"
    monkeypatch.setattr(db, "DB_PATH", test_db)
    monkeypatch.setattr(db, "get_db_path", lambda: test_db)
    db.init_db(test_db)
    yield


client = TestClient(app)


# ---------------------------------------------------------------------------
# 1. Security & Validation Tests
# ---------------------------------------------------------------------------
def test_rejects_binary_magic_headers():
    with pytest.raises(ValidationError):
        validate_uploaded_txt("payload.txt", b"MZ\x90\x00\x03\x00\x00\x00")
    with pytest.raises(ValidationError):
        validate_uploaded_txt("binary.exe", b"harmless text")
    with pytest.raises(ValidationError):
        validate_text_strict("hello\x00world")


def test_accepts_unicode_text():
    sample = "LAB_TEST_MARKER — αβγ 🔐"
    assert validate_text_strict(sample) == sample


# ---------------------------------------------------------------------------
# 2. Encoding / Decoding Tests
# ---------------------------------------------------------------------------
def test_base64_roundtrip_and_invalid_input():
    sample = "LAB_TEST_MARKER: Unicode αβγ"
    enc = run_base64(sample, operation="encode")
    assert enc["reversibility_verified"] is True
    assert enc["reversed_preview"] == sample

    dec = run_base64(enc["output_text"], operation="decode")
    assert dec["output_text"] == sample

    with pytest.raises(ValidationError):
        run_base64("!!!not-valid-base64!!!", operation="decode")


def test_xor_roundtrip_and_key_validation():
    sample = "RESEARCH_BEACON_SAMPLE"
    res = run_xor(sample, key="SecKey42", operation="encode")
    assert res["reversibility_verified"] is True
    assert res["output_text"] != sample

    rev = run_xor(res["output_text"], key="SecKey42", operation="decode")
    assert rev["output_text"] == sample

    with pytest.raises(ValidationError):
        run_xor(sample, key="", operation="encode")


def test_rot13_self_inverse():
    sample = "ACAD_PATTERN_ALPHA 123"
    enc = run_rot13(sample, operation="encode")
    assert enc["output_text"] == "NPNQ_CNGGREA_NYCUN 123"
    assert enc["reversibility_verified"] is True
    dec = run_rot13(enc["output_text"], operation="decode")
    assert dec["output_text"] == sample


# ---------------------------------------------------------------------------
# 3. Obfuscation Tests
# ---------------------------------------------------------------------------
@pytest.mark.parametrize(
    "technique",
    ["char_split", "random_separator", "escape_sequence", "char_substitution"],
)
def test_obfuscation_roundtrip(technique: str):
    sample = "LAB_TEST_MARKER: [·] \\ test \"quote\""
    obf = run_obfuscation(sample, technique=technique, operation="obfuscate", seed=42)
    assert obf["reversibility_verified"] is True
    assert obf["is_display_only"] is True
    assert obf["output_text"] != sample

    rev = run_obfuscation(obf["output_text"], technique=technique, operation="reverse")
    assert rev["output_text"] == sample


def test_malformed_escape_rejected():
    with pytest.raises(ValidationError):
        run_obfuscation("\\xZZinvalid", technique="escape_sequence", operation="reverse")


# ---------------------------------------------------------------------------
# 4. Detection Simulator Tests
# ---------------------------------------------------------------------------
def test_two_path_detection_base64_evasion_and_recovery():
    sample = "LAB_TEST_MARKER: Controlled Study"
    # Baseline original -> Path 1 detects
    base_det = run_detection_simulation(sample)
    assert base_det["path1_direct"]["overall_state"] == "DETECTED"

    # Base64 transformed -> Path 1 misses, Path 2 recovers & detects
    encoded = run_base64(sample, operation="encode")["output_text"]
    trans_det = run_detection_simulation(encoded)
    assert trans_det["path1_direct"]["overall_state"] == "NOT DETECTED"
    assert trans_det["path2_decoding_assisted"]["overall_state"] == "DETECTED"
    assert trans_det["representation_evasion_observed"] is True


def test_xor_without_key_unable_to_inspect():
    sample = "EICAR_HARMLESS_SIM_TOKEN"
    xored = run_xor(sample, key="LabKey", operation="encode")["output_text"]

    without_key = run_detection_simulation(xored)
    assert without_key["path1_direct"]["overall_state"] == "NOT DETECTED"
    assert without_key["path2_decoding_assisted"]["overall_state"] == "UNABLE TO INSPECT"

    with_key = run_detection_simulation(xored, xor_key="LabKey")
    assert with_key["path2_decoding_assisted"]["overall_state"] == "DETECTED"


def test_partial_match_on_fragmented_marker():
    # Split marker tokens yield PARTIALLY MATCHED in Path 1, DETECTED in Path 2
    obf = run_obfuscation("LAB_TEST_MARKER", technique="char_split")["output_text"]
    det = run_detection_simulation(obf)
    assert det["path1_direct"]["overall_state"] == "PARTIALLY MATCHED"
    assert det["path2_decoding_assisted"]["overall_state"] == "DETECTED"


# ---------------------------------------------------------------------------
# 5. FastAPI Integration, SQLite History, Analytics & Reports Tests
# ---------------------------------------------------------------------------
def test_api_workflow_experiment_analytics_csv_and_pdf(tmp_path: Path, monkeypatch):
    from app.services import report_service
    monkeypatch.setattr(report_service, "REPORTS_DIR", tmp_path / "reports")

    # Health works publicly; protected routes require authentication
    assert client.get("/api/health").status_code == 200
    client.cookies.clear()
    assert client.get("/api/samples").status_code == 401

    # Sign in with seeded demo researcher credentials
    login_res = client.post(
        "/api/auth/login",
        json={"email": db.DEMO_RESEARCHER_EMAIL, "password": db.DEMO_RESEARCHER_PASSWORD},
    )
    assert login_res.status_code == 200
    assert login_res.json()["authenticated"] is True
    assert len(client.get("/api/samples").json()["samples"]) >= 5
    assert len(client.get("/api/signatures").json()["signatures"]) >= 6

    # Encode via API
    enc_res = client.post(
        "/api/encode/base64",
        json={"text": "LAB_TEST_MARKER demo", "operation": "encode"},
    )
    assert enc_res.status_code == 200
    encoded = enc_res.json()["output_text"]

    # Save experiment
    save_res = client.post(
        "/api/experiments",
        json={
            "sample_name": "Pytest Sample",
            "original_text": "LAB_TEST_MARKER demo",
            "technique": "Base64",
            "category": "encoding",
            "transformed_text": encoded,
            "reversed_text": "LAB_TEST_MARKER demo",
            "reversibility_verified": True,
            "processing_ms": enc_res.json()["processing_ms"],
        },
    )
    assert save_res.status_code == 200
    exp = save_res.json()
    assert exp["path1_status"] == "NOT DETECTED"
    assert exp["path2_status"] == "DETECTED"

    # Analytics reflects real DB count
    analytics = client.get("/api/analytics").json()
    assert analytics["summary"]["total_transformations"] == 1
    assert analytics["summary"]["undetected_samples"] == 1

    # CSV export
    csv_res = client.get("/api/reports/csv")
    assert csv_res.status_code == 200
    assert "Pytest Sample" in csv_res.text

    # PDF export
    pdf_res = client.get(f"/api/reports/pdf/{exp['id']}")
    assert pdf_res.status_code == 200
    assert pdf_res.content.startswith(b"%PDF-")

    # Delete experiment
    del_res = client.delete(f"/api/experiments/{exp['id']}")
    assert del_res.status_code == 200
    assert client.get("/api/experiments").json()["total"] == 0


def test_auth_register_login_invalid_and_logout():
    client.cookies.clear()
    # Register new user
    reg_res = client.post(
        "/api/auth/register",
        json={"full_name": "Vivek Tester", "email": "vivek@example.edu", "password": "StrongPassword99"},
    )
    assert reg_res.status_code == 200
    assert reg_res.json()["user"]["email"] == "vivek@example.edu"
    assert client.get("/api/auth/me").json()["authenticated"] is True

    # Logout clears session
    assert client.post("/api/auth/logout").status_code == 200
    assert client.get("/api/auth/me").json()["authenticated"] is False
    assert client.get("/api/analytics").status_code == 401

    # Wrong password rejected
    bad_login = client.post(
        "/api/auth/login",
        json={"email": "vivek@example.edu", "password": "WrongPassword"},
    )
    assert bad_login.status_code == 401

    # Valid login succeeds
    ok_login = client.post(
        "/api/auth/login",
        json={"email": "vivek@example.edu", "password": "StrongPassword99"},
    )
    assert ok_login.status_code == 200
    assert client.get("/api/analytics").status_code == 200
