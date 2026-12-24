"""FastAPI REST endpoints for the Custom Payload Encoder & Obfuscation Framework."""

from __future__ import annotations

import hashlib
import os
import re
from typing import Optional

from fastapi import APIRouter, Depends, File, HTTPException, Query, Response as FastAPIResponse, UploadFile
from fastapi.responses import Response

from app.core.config import APP_NAME, APP_SUBTITLE, APP_VERSION, PREDEFINED_SAMPLES, TEST_SIGNATURES
from app.core.security import ValidationError, validate_text_input, validate_text_strict, validate_uploaded_txt
from app.database.db import (
    clear_experiments,
    create_user,
    delete_experiment,
    get_experiment,
    get_user_by_email,
    list_experiments,
    save_experiment,
)
from app.models.schemas import (
    Base64Request,
    CompareRequest,
    DetectionRequest,
    ExperimentCreate,
    LoginRequest,
    ObfuscateRequest,
    RegisterRequest,
    Rot13Request,
    SampleValidateRequest,
    XorRequest,
)
from app.services.analytics_service import compute_analytics
from app.services.auth_service import (
    SESSION_COOKIE_NAME,
    SESSION_TTL_SECONDS,
    create_session_token,
    get_optional_user,
    require_authenticated_user,
    verify_password,
)
from app.services.comparison_service import compare_representations
from app.services.detection_service import run_detection_simulation
from app.services.encoding_service import run_base64, run_rot13, run_xor
from app.services.obfuscation_service import run_obfuscation
from app.services.report_service import export_experiments_csv, generate_experiment_pdf

router = APIRouter(prefix="/api")


_EMAIL_RE = re.compile(r"^[^\s@]+@[^\s@]+\.[^\s@]+$")


def _set_auth_cookie(response: FastAPIResponse, token: str) -> None:
    response.set_cookie(
        key=SESSION_COOKIE_NAME,
        value=token,
        httponly=True,
        samesite="lax",
        secure=bool(os.environ.get("VERCEL")),
        max_age=SESSION_TTL_SECONDS,
        path="/",
    )


@router.get("/health")
def health_check():
    return {
        "status": "online",
        "app": APP_NAME,
        "subtitle": APP_SUBTITLE,
        "version": APP_VERSION,
    }


@router.get("/auth/me")
def auth_me(user: Optional[dict] = Depends(get_optional_user)):
    if not user:
        return {"authenticated": False, "user": None}
    return {"authenticated": True, "user": user}


@router.post("/auth/login")
def auth_login(payload: LoginRequest, response: FastAPIResponse):
    email = payload.email.strip().lower()
    if not _EMAIL_RE.match(email):
        raise HTTPException(status_code=400, detail="Please enter a valid email address.")
    user = get_user_by_email(email)
    if not user or not verify_password(payload.password, user["password_hash"]):
        raise HTTPException(status_code=401, detail="Invalid email or password.")

    token = create_session_token(user)
    _set_auth_cookie(response, token)
    return {
        "authenticated": True,
        "user": {
            "id": user["id"],
            "full_name": user["full_name"],
            "email": user["email"],
            "role": user["role"],
        },
    }


@router.post("/auth/register")
def auth_register(payload: RegisterRequest, response: FastAPIResponse):
    email = payload.email.strip().lower()
    full_name = payload.full_name.strip()
    if len(full_name) < 2:
        raise HTTPException(status_code=400, detail="Full name must be at least 2 characters.")
    if not _EMAIL_RE.match(email):
        raise HTTPException(status_code=400, detail="Please enter a valid email address.")
    if len(payload.password) < 8:
        raise HTTPException(status_code=400, detail="Password must be at least 8 characters.")
    if get_user_by_email(email):
        raise HTTPException(status_code=409, detail="An account with this email already exists.")

    user = create_user(full_name=full_name, email=email, password=payload.password)
    token = create_session_token(user)
    _set_auth_cookie(response, token)
    return {
        "authenticated": True,
        "user": {
            "id": user["id"],
            "full_name": user["full_name"],
            "email": user["email"],
            "role": user["role"],
        },
    }


@router.post("/auth/logout")
def auth_logout(response: FastAPIResponse):
    response.delete_cookie(key=SESSION_COOKIE_NAME, path="/")
    return {"authenticated": False, "user": None}


@router.get("/samples")
def get_predefined_samples(_: dict = Depends(require_authenticated_user)):
    return {"samples": PREDEFINED_SAMPLES}


@router.get("/signatures")
def get_test_signatures(_: dict = Depends(require_authenticated_user)):
    return {"signatures": TEST_SIGNATURES}


@router.post("/samples/validate")
def validate_sample(
    payload: SampleValidateRequest,
    _: dict = Depends(require_authenticated_user),
):
    valid, message = validate_text_input(payload.text, field_name="sample")
    raw_bytes = payload.text.encode("utf-8", errors="replace") if payload.text is not None else b""
    return {
        "valid": valid,
        "message": message,
        "char_count": len(payload.text or ""),
        "byte_count": len(raw_bytes),
        "line_count": len((payload.text or "").splitlines()) if payload.text else 0,
        "sha256": hashlib.sha256(raw_bytes).hexdigest(),
    }


@router.post("/samples/upload")
async def upload_txt_sample(
    file: UploadFile = File(...),
    _: dict = Depends(require_authenticated_user),
):
    try:
        raw_bytes = await file.read()
        content = validate_uploaded_txt(file.filename or "", raw_bytes)
        return {
            "valid": True,
            "filename": file.filename,
            "content": content,
            "char_count": len(content),
            "byte_count": len(content.encode("utf-8")),
            "line_count": len(content.splitlines()),
            "sha256": hashlib.sha256(content.encode("utf-8")).hexdigest(),
        }
    except ValidationError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc


@router.post("/encode/base64")
def encode_base64(payload: Base64Request, _: dict = Depends(require_authenticated_user)):
    try:
        return run_base64(payload.text, operation=payload.operation)
    except ValidationError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc


@router.post("/encode/xor")
def encode_xor(payload: XorRequest, _: dict = Depends(require_authenticated_user)):
    try:
        return run_xor(payload.text, payload.key, operation=payload.operation)
    except ValidationError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc


@router.post("/encode/rot13")
def encode_rot13(payload: Rot13Request, _: dict = Depends(require_authenticated_user)):
    try:
        return run_rot13(payload.text, operation=payload.operation)
    except ValidationError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc


@router.post("/obfuscate")
def obfuscate_text(payload: ObfuscateRequest, _: dict = Depends(require_authenticated_user)):
    try:
        return run_obfuscation(
            payload.text,
            technique=payload.technique,
            operation=payload.operation,
            seed=payload.seed,
        )
    except ValidationError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc


@router.post("/detect")
def simulate_detection(payload: DetectionRequest, _: dict = Depends(require_authenticated_user)):
    return run_detection_simulation(
        content=payload.content,
        original_text=payload.original_text,
        technique_hint=payload.technique_hint,
        xor_key=payload.xor_key,
    )


@router.post("/compare")
def compare_samples(payload: CompareRequest, _: dict = Depends(require_authenticated_user)):
    try:
        return compare_representations(
            original_text=payload.original_text,
            transformed_text=payload.transformed_text,
            technique=payload.technique,
            xor_key=payload.xor_key,
            processing_ms=payload.processing_ms,
            reversibility_verified=payload.reversibility_verified,
        )
    except ValidationError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc


@router.post("/experiments")
def create_experiment(payload: ExperimentCreate, _: dict = Depends(require_authenticated_user)):
    try:
        validate_text_strict(payload.original_text, field_name="original_text")
        validate_text_strict(payload.transformed_text, field_name="transformed_text")
    except ValidationError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc

    xor_key = payload.metadata.get("xor_key") if isinstance(payload.metadata, dict) else None
    det = run_detection_simulation(
        content=payload.transformed_text,
        original_text=payload.original_text,
        technique_hint=payload.technique,
        xor_key=xor_key,
    )
    matched_sigs = [
        m["signature_name"]
        for m in det["path2_decoding_assisted"]["matches"]
        if m["match_result"] in {"DETECTED", "PARTIALLY MATCHED"}
    ]
    if not matched_sigs:
        matched_sigs = [
            m["signature_name"]
            for m in det["path1_direct"]["matches"]
            if m["match_result"] in {"DETECTED", "PARTIALLY MATCHED"}
        ]

    # Do not persist secret XOR keys inside stored metadata
    safe_meta = {k: v for k, v in (payload.metadata or {}).items() if k != "xor_key"}
    if payload.xor_key_used:
        safe_meta["xor_key_supplied"] = True

    stored = save_experiment(
        {
            "sample_name": payload.sample_name or "Custom Sample",
            "original_text": payload.original_text,
            "technique": payload.technique,
            "category": payload.category,
            "transformed_text": payload.transformed_text,
            "reversed_text": payload.reversed_text,
            "reversibility_verified": payload.reversibility_verified,
            "original_length": len(payload.original_text),
            "transformed_length": len(payload.transformed_text),
            "original_bytes": len(payload.original_text.encode("utf-8")),
            "transformed_bytes": len(payload.transformed_text.encode("utf-8")),
            "processing_ms": payload.processing_ms,
            "path1_status": det["path1_direct"]["overall_state"],
            "path2_status": det["path2_decoding_assisted"]["overall_state"],
            "matched_signatures": matched_sigs,
            "detection_method": det["path1_direct"]["detection_method"],
            "analysis_explanation": det["analysis_explanation"],
            "metadata": safe_meta,
        }
    )
    return stored


@router.get("/experiments")
def get_experiments(
    search: Optional[str] = Query(default=None),
    technique: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    sort_order: str = Query(default="desc"),
    limit: int = Query(default=200),
    _: dict = Depends(require_authenticated_user),
):
    items = list_experiments(
        search=search,
        technique=technique,
        status=status,
        sort_by=sort_by,
        sort_order=sort_order,
        limit=limit,
    )
    return {"total": len(items), "items": items}


@router.get("/experiments/{experiment_id}")
def get_single_experiment(experiment_id: int, _: dict = Depends(require_authenticated_user)):
    exp = get_experiment(experiment_id)
    if not exp:
        raise HTTPException(status_code=404, detail="Experiment not found.")
    return exp


@router.delete("/experiments/{experiment_id}")
def remove_experiment(experiment_id: int, _: dict = Depends(require_authenticated_user)):
    deleted = delete_experiment(experiment_id)
    if not deleted:
        raise HTTPException(status_code=404, detail="Experiment not found.")
    return {"deleted": True, "id": experiment_id}


@router.delete("/experiments")
def remove_all_experiments(_: dict = Depends(require_authenticated_user)):
    count = clear_experiments()
    return {"cleared": True, "deleted_count": count}


@router.get("/analytics")
def get_analytics(_: dict = Depends(require_authenticated_user)):
    return compute_analytics()


@router.get("/reports/csv")
def download_csv_report(
    search: Optional[str] = Query(default=None),
    technique: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    _: dict = Depends(require_authenticated_user),
):
    records = list_experiments(search=search, technique=technique, status=status, limit=1000)
    csv_bytes = export_experiments_csv(records)
    return Response(
        content=csv_bytes,
        media_type="text/csv; charset=utf-8",
        headers={"Content-Disposition": 'attachment; filename="payload_lab_experiments.csv"'},
    )


@router.get("/reports/pdf/{experiment_id}")
def download_pdf_report(experiment_id: int, _: dict = Depends(require_authenticated_user)):
    exp = get_experiment(experiment_id)
    if not exp:
        raise HTTPException(status_code=404, detail="Experiment not found.")
    pdf_bytes = generate_experiment_pdf(exp, save_copy=True)
    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={
            "Content-Disposition": f'attachment; filename="{exp["experiment_code"]}_report.pdf"'
        },
    )
