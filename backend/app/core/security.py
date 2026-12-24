"""Security and input validation utilities for text-only academic samples."""

from __future__ import annotations

import re
from typing import Tuple

from app.core.config import ALLOWED_FILE_EXTENSIONS, MAX_FILE_SIZE_BYTES, MAX_TEXT_LENGTH, MAX_XOR_KEY_LENGTH


class ValidationError(ValueError):
    """Raised when user input violates text-only or safety constraints."""


# Binary magic headers (hex/byte prefixes) that must never be accepted
_BINARY_MAGIC_PREFIXES = (
    b"MZ",          # PE / DOS executable
    b"\x7fELF",     # ELF binary
    b"\xca\xfe\xba\xbe",  # Mach-O / Java class
    b"\xfe\xed\xfa\xce",  # Mach-O
    b"\xfe\xed\xfa\xcf",  # Mach-O 64
    b"\xcf\xfa\xed\xfe",  # Mach-O LE 64
    b"PK\x03\x04",  # ZIP / JAR / APK
    b"\x1f\x8b\x08",  # GZIP
    b"%PDF-",       # PDF
    b"\x89PNG",     # PNG
)

# Disallow shellcode-style raw byte blob patterns when submitted as pure hex shellcode dumps
_CONTROL_CHAR_RE = re.compile(r"[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]")


def validate_text_input(text: str, *, allow_empty: bool = False, field_name: str = "text") -> Tuple[bool, str]:
    """Validate that input is safe, bounded UTF-8 text without binary/executable artifacts.

    Returns (is_valid, message). Raises nothing unless caller prefers validate_text_strict.
    """
    if text is None:
        return False, f"Input '{field_name}' cannot be null."
    if not isinstance(text, str):
        return False, f"Input '{field_name}' must be a UTF-8 string."
    if not allow_empty and len(text.strip()) == 0:
        return False, f"Input '{field_name}' cannot be empty or whitespace-only."
    if len(text) > MAX_TEXT_LENGTH:
        return False, f"Input exceeds maximum allowed length of {MAX_TEXT_LENGTH:,} characters."

    raw_bytes = text.encode("utf-8", errors="strict")
    if len(raw_bytes) > MAX_FILE_SIZE_BYTES:
        return False, f"Input exceeds maximum allowed byte size of {MAX_FILE_SIZE_BYTES:,} bytes."

    if "\x00" in text:
        return False, "Null bytes detected. Binary or executable content is not permitted."

    if _CONTROL_CHAR_RE.search(text):
        return False, "Unsupported control characters detected. Only standard printable text, tabs, and newlines are allowed."

    for magic in _BINARY_MAGIC_PREFIXES:
        if raw_bytes.startswith(magic):
            return False, "Binary file signature detected. Only harmless plain-text academic samples are permitted."

    return True, "Valid harmless plain-text sample."


def validate_text_strict(text: str, *, allow_empty: bool = False, field_name: str = "text") -> str:
    """Validate text and raise ValidationError if invalid."""
    ok, msg = validate_text_input(text, allow_empty=allow_empty, field_name=field_name)
    if not ok:
        raise ValidationError(msg)
    return text


def validate_xor_key(key: str) -> str:
    """Validate user-defined XOR key."""
    if not isinstance(key, str) or len(key) == 0:
        raise ValidationError("XOR key cannot be empty.")
    if len(key) > MAX_XOR_KEY_LENGTH:
        raise ValidationError(f"XOR key cannot exceed {MAX_XOR_KEY_LENGTH} characters.")
    if "\x00" in key or _CONTROL_CHAR_RE.search(key):
        raise ValidationError("XOR key contains unsupported control or null characters.")
    return key


def validate_uploaded_txt(filename: str, content_bytes: bytes) -> str:
    """Validate an uploaded .txt file for extension, size, UTF-8 decoding, and text-only rules."""
    if not filename:
        raise ValidationError("Uploaded file must have a valid filename.")
    lower = filename.lower()
    if not any(lower.endswith(ext) for ext in ALLOWED_FILE_EXTENSIONS):
        raise ValidationError("Only .txt plain-text files are supported. Executables and scripts are rejected.")
    if len(content_bytes) == 0:
        raise ValidationError("Uploaded file is empty.")
    if len(content_bytes) > MAX_FILE_SIZE_BYTES:
        raise ValidationError(f"Uploaded file exceeds maximum size of {MAX_FILE_SIZE_BYTES // 1024} KB.")

    for magic in _BINARY_MAGIC_PREFIXES:
        if content_bytes.startswith(magic):
            raise ValidationError("Binary file header detected inside .txt upload. Upload rejected.")

    if b"\x00" in content_bytes:
        raise ValidationError("Null bytes detected in uploaded file. Binary files are not supported.")

    try:
        decoded = content_bytes.decode("utf-8", errors="strict")
    except UnicodeDecodeError as exc:
        raise ValidationError("File is not valid UTF-8 plain text.") from exc

    return validate_text_strict(decoded, field_name="uploaded_file")
