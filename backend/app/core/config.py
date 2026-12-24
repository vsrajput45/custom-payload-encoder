"""Application configuration, constants, harmless lab samples, and academic signatures."""

import os
from pathlib import Path

APP_NAME = "CUSTOM PAYLOAD ENCODER"
APP_SUBTITLE = "Cybersecurity Research & Obfuscation Analysis Laboratory"
APP_VERSION = "1.0.0"

BASE_DIR = Path(__file__).resolve().parents[2]  # custom-payload-encoder/
BACKEND_DIR = BASE_DIR / "backend"
IS_VERCEL = bool(os.environ.get("VERCEL"))
DB_PATH = Path("/tmp/lab_experiments.db") if IS_VERCEL else (BACKEND_DIR / "lab_experiments.db")
REPORTS_DIR = Path("/tmp/reports") if IS_VERCEL else (BASE_DIR / "reports")

# Input & safety limits
MAX_TEXT_LENGTH = 50_000
MAX_FILE_SIZE_BYTES = 100 * 1024  # 100 KB
MAX_XOR_KEY_LENGTH = 256
ALLOWED_FILE_EXTENSIONS = {".txt"}

# Predefined harmless academic text samples
PREDEFINED_SAMPLES = [
    {
        "id": "lab_marker_basic",
        "name": "Standard Lab Marker",
        "category": "Signature Baseline",
        "description": "Contains the primary harmless academic test marker used to baseline exact signature detection.",
        "content": "LAB_TEST_MARKER: Authorized academic telemetry verification string [SESSION-001].",
    },
    {
        "id": "beacon_telemetry",
        "name": "Simulated Telemetry Header",
        "category": "Network Telemetry",
        "description": "Harmless structured telemetry message containing a monitored research identifier.",
        "content": "HEADER=RESEARCH_BEACON_SAMPLE; ENV=ISOLATED_SANDBOX; STATUS=OK; MODE=SIMULATION",
    },
    {
        "id": "eicar_sim_token",
        "name": "Academic Simulation Token",
        "category": "Detection Study",
        "description": "Non-executable academic placeholder mimicking how static strings appear in signature rules.",
        "content": "EICAR_HARMLESS_SIM_TOKEN :: Academic-Only String Representation Study (Non-Executable)",
    },
    {
        "id": "config_placeholder",
        "name": "Mock Config Placeholder",
        "category": "Configuration Audit",
        "description": "Simulated non-secret configuration string for testing normalization and case sensitivity.",
        "content": "service_name = telemetry_collector\ncheck_token = ACAD_PATTERN_ALPHA\nplaceholder_key = CONFIG_SECRET_PLACEHOLDER",
    },
    {
        "id": "multi_marker_doc",
        "name": "Multi-Marker Research Note",
        "category": "Comparative Analysis",
        "description": "Multi-line harmless note combining multiple test markers for partial and full match studies.",
        "content": "Experiment Log Entry\nMarker A: LAB_TEST_MARKER\nMarker B: TELEMETRY_LAB_STRING\nNote: Safe plain text for encoding and obfuscation trials.",
    },
]

# Predefined harmless test signatures for the Detection Simulator
TEST_SIGNATURES = [
    {
        "id": "SIG-001",
        "name": "LAB_TEST_MARKER",
        "pattern": "LAB_TEST_MARKER",
        "severity": "MEDIUM",
        "category": "Academic Baseline",
        "description": "Primary harmless laboratory marker for demonstrating static string matching.",
    },
    {
        "id": "SIG-002",
        "name": "EICAR_HARMLESS_SIM_TOKEN",
        "pattern": "EICAR_HARMLESS_SIM_TOKEN",
        "severity": "HIGH",
        "category": "Simulation Identifier",
        "description": "Non-executable academic test identifier modeled for signature lab experiments.",
    },
    {
        "id": "SIG-003",
        "name": "RESEARCH_BEACON_SAMPLE",
        "pattern": "RESEARCH_BEACON_SAMPLE",
        "severity": "MEDIUM",
        "category": "Telemetry Pattern",
        "description": "Simulated telemetry beacon keyword used in controlled inspection labs.",
    },
    {
        "id": "SIG-004",
        "name": "ACAD_PATTERN_ALPHA",
        "pattern": "ACAD_PATTERN_ALPHA",
        "severity": "LOW",
        "category": "Pattern Study",
        "description": "Harmless alphabetic pattern for case-insensitivity and whitespace normalization tests.",
    },
    {
        "id": "SIG-005",
        "name": "CONFIG_SECRET_PLACEHOLDER",
        "pattern": "CONFIG_SECRET_PLACEHOLDER",
        "severity": "HIGH",
        "category": "Credential Hygiene Sim",
        "description": "Harmless mock credential placeholder for static policy scanning simulations.",
    },
    {
        "id": "SIG-006",
        "name": "TELEMETRY_LAB_STRING",
        "pattern": "TELEMETRY_LAB_STRING",
        "severity": "LOW",
        "category": "Logging Rule",
        "description": "Benign telemetry string used to test multi-signature matching and decoding inspection.",
    },
    {
        "id": "SIG-007",
        "name": "SQL_LAB_DEMO_SELECT",
        "pattern": "SQL_LAB_DEMO_SELECT",
        "severity": "MEDIUM",
        "category": "Input Inspection Sim",
        "description": "Harmless academic query marker demonstrating normalization-aware inspection.",
    },
    {
        "id": "SIG-008",
        "name": "SCRIPT_TAG_TEST_MARKER",
        "pattern": "SCRIPT_TAG_TEST_MARKER",
        "severity": "HIGH",
        "category": "Markup Inspection Sim",
        "description": "Harmless text marker representing sanitized markup signature checks.",
    },
]
