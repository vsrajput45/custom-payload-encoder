"""Pydantic request and response schemas for the Custom Payload Encoder API."""

from __future__ import annotations

from typing import Any, Dict, List, Literal, Optional
from pydantic import BaseModel, Field


DetectionState = Literal["DETECTED", "NOT DETECTED", "PARTIALLY MATCHED", "UNABLE TO INSPECT"]
ObfuscationTechnique = Literal[
    "char_split",
    "random_separator",
    "escape_sequence",
    "char_substitution",
]


class SampleValidateRequest(BaseModel):
    text: str = Field(..., description="Plain-text sample to validate.")


class SampleValidateResponse(BaseModel):
    valid: bool
    message: str
    char_count: int
    byte_count: int
    line_count: int
    sha256: str


class PredefinedSample(BaseModel):
    id: str
    name: str
    category: str
    description: str
    content: str


class Base64Request(BaseModel):
    text: str = Field(..., description="Input text to Base64 encode or decode.")
    operation: Literal["encode", "decode"] = "encode"


class XorRequest(BaseModel):
    text: str = Field(..., description="Plain text (for transform) or hex string (for reverse).")
    key: str = Field(..., description="User-defined XOR key.")
    operation: Literal["encode", "decode"] = "encode"


class Rot13Request(BaseModel):
    text: str = Field(..., description="Input text for ROT13 transformation.")
    operation: Literal["encode", "decode"] = "encode"


class TransformResponse(BaseModel):
    technique: str
    operation: str
    original_input: str
    output_text: str
    hex_representation: Optional[str] = None
    reversed_preview: Optional[str] = None
    reversibility_verified: bool
    input_length: int
    output_length: int
    input_bytes: int
    output_bytes: int
    processing_ms: float
    metadata: Dict[str, Any] = Field(default_factory=dict)


class ObfuscateRequest(BaseModel):
    text: str = Field(..., description="Plain text or obfuscated representation.")
    technique: ObfuscationTechnique
    operation: Literal["obfuscate", "reverse"] = "obfuscate"
    seed: Optional[int] = Field(default=None, description="Optional deterministic seed for random separator insertion.")


class ObfuscateResponse(BaseModel):
    technique: ObfuscationTechnique
    technique_label: str
    operation: str
    original_input: str
    output_text: str
    reversed_preview: Optional[str] = None
    reversibility_verified: bool
    is_display_only: bool = True
    input_length: int
    output_length: int
    input_bytes: int
    output_bytes: int
    processing_ms: float
    metadata: Dict[str, Any] = Field(default_factory=dict)


class DetectionRequest(BaseModel):
    content: str = Field(..., description="Text or transformed representation to inspect.")
    original_text: Optional[str] = Field(default=None, description="Optional original sample for context.")
    technique_hint: Optional[str] = Field(default=None, description="Optional hint of transformation applied.")
    xor_key: Optional[str] = Field(default=None, description="Optional XOR key for Path 2 decoding-assisted inspection.")


class SignatureMatchDetail(BaseModel):
    signature_id: str
    signature_name: str
    category: str
    severity: str
    detection_method: str
    match_result: DetectionState
    matched_fragment: Optional[str] = None


class DetectionPathResult(BaseModel):
    path_name: str
    inspection_status: str
    overall_state: DetectionState
    detection_method: str
    recovered_text: Optional[str] = None
    recovered_via: Optional[str] = None
    matches: List[SignatureMatchDetail] = Field(default_factory=list)


class DetectionResponse(BaseModel):
    inspected_length: int
    path1_direct: DetectionPathResult
    path2_decoding_assisted: DetectionPathResult
    representation_evasion_observed: bool
    analysis_explanation: str
    disclaimer: str
    processing_ms: float


class CompareRequest(BaseModel):
    original_text: str
    transformed_text: str
    technique: str
    xor_key: Optional[str] = None
    processing_ms: Optional[float] = None
    reversibility_verified: Optional[bool] = None


class ComparisonMetric(BaseModel):
    original_length: int
    transformed_length: int
    length_delta: int
    length_ratio: float
    original_bytes: int
    transformed_bytes: int
    byte_delta: int
    original_sha256: str
    transformed_sha256: str
    technique: str
    path1_detection: DetectionState
    path2_detection: DetectionState
    processing_ms: float
    reversibility_verified: bool
    pipeline_stages: List[Dict[str, str]]


class ExperimentCreate(BaseModel):
    sample_name: str = "Custom Sample"
    original_text: str
    technique: str
    category: Literal["encoding", "obfuscation", "detection"]
    transformed_text: str
    reversed_text: Optional[str] = None
    reversibility_verified: bool = True
    processing_ms: float = 0.0
    xor_key_used: bool = False
    metadata: Dict[str, Any] = Field(default_factory=dict)


class ExperimentRecord(BaseModel):
    id: int
    experiment_code: str
    created_at: str
    sample_name: str
    original_text: str
    technique: str
    category: str
    transformed_text: str
    reversed_text: Optional[str] = None
    reversibility_verified: bool
    original_length: int
    transformed_length: int
    original_bytes: int
    transformed_bytes: int
    processing_ms: float
    path1_status: DetectionState
    path2_status: DetectionState
    matched_signatures: List[str]
    detection_method: str
    analysis_explanation: str
    metadata: Dict[str, Any] = Field(default_factory=dict)


class LoginRequest(BaseModel):
    email: str = Field(..., min_length=3, max_length=254)
    password: str = Field(..., min_length=1, max_length=256)


class RegisterRequest(BaseModel):
    full_name: str = Field(..., min_length=2, max_length=120)
    email: str = Field(..., min_length=3, max_length=254)
    password: str = Field(..., min_length=8, max_length=256)


class AuthUser(BaseModel):
    id: int
    full_name: str
    email: str
    role: str


class ExperimentListResponse(BaseModel):
    total: int
    items: List[ExperimentRecord]
