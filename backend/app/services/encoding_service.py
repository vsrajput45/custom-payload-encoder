"""Encoding and decoding laboratory engines (Base64, XOR, ROT13)."""

from __future__ import annotations

import base64
import binascii
import codecs
import time
from typing import Dict, Any

from app.core.security import ValidationError, validate_text_strict, validate_xor_key


def _utf8_bytes(text: str) -> int:
    return len(text.encode("utf-8"))


def run_base64(text: str, operation: str = "encode") -> Dict[str, Any]:
    """Perform safe Base64 encoding or decoding with round-trip reversibility verification."""
    t0 = time.perf_counter()
    validate_text_strict(text, field_name="base64_input")

    if operation == "encode":
        raw_bytes = text.encode("utf-8")
        encoded = base64.b64encode(raw_bytes).decode("ascii")
        # Verify round-trip restoration
        restored = base64.b64decode(encoded.encode("ascii"), validate=True).decode("utf-8")
        verified = restored == text
        elapsed_ms = round((time.perf_counter() - t0) * 1000, 3)
        return {
            "technique": "Base64",
            "operation": "encode",
            "original_input": text,
            "output_text": encoded,
            "hex_representation": raw_bytes.hex(" "),
            "reversed_preview": restored,
            "reversibility_verified": verified,
            "input_length": len(text),
            "output_length": len(encoded),
            "input_bytes": len(raw_bytes),
            "output_bytes": len(encoded.encode("ascii")),
            "processing_ms": elapsed_ms,
            "metadata": {
                "encoding_standard": "RFC 4648 Base64",
                "padding_chars": encoded.count("="),
                "expansion_ratio": round(len(encoded) / max(len(text), 1), 2),
            },
        }

    # Decode path with strict validation
    cleaned = "".join(text.split())
    if not cleaned:
        raise ValidationError("Base64 input is empty.")
    try:
        decoded_bytes = base64.b64decode(cleaned.encode("ascii"), validate=True)
    except (binascii.Error, UnicodeEncodeError) as exc:
        raise ValidationError("Invalid Base64 input: verify characters and '=' padding.") from exc

    try:
        decoded_text = decoded_bytes.decode("utf-8", errors="strict")
    except UnicodeDecodeError as exc:
        raise ValidationError("Decoded Base64 bytes are not valid UTF-8 plain text.") from exc

    validate_text_strict(decoded_text, field_name="decoded_base64")
    reencoded = base64.b64encode(decoded_bytes).decode("ascii")
    verified = reencoded == cleaned
    elapsed_ms = round((time.perf_counter() - t0) * 1000, 3)
    return {
        "technique": "Base64",
        "operation": "decode",
        "original_input": text,
        "output_text": decoded_text,
        "hex_representation": decoded_bytes.hex(" "),
        "reversed_preview": reencoded,
        "reversibility_verified": verified,
        "input_length": len(text),
        "output_length": len(decoded_text),
        "input_bytes": _utf8_bytes(text),
        "output_bytes": len(decoded_bytes),
        "processing_ms": elapsed_ms,
        "metadata": {
            "encoding_standard": "RFC 4648 Base64",
            "validated_strict": True,
        },
    }


def _xor_bytes(data: bytes, key_bytes: bytes) -> bytes:
    klen = len(key_bytes)
    return bytes(b ^ key_bytes[i % klen] for i, b in enumerate(data))


def _parse_hex_string(hex_input: str) -> bytes:
    cleaned = hex_input.strip()
    if cleaned.lower().startswith("0x"):
        cleaned = cleaned[2:]
    # Remove spaces, colons, hyphens often used in hex dumps
    compact = "".join(ch for ch in cleaned if ch not in {" ", "\t", "\n", "\r", ":", "-"})
    if not compact or len(compact) % 2 != 0:
        raise ValidationError("Invalid hexadecimal representation for XOR reversal (must have even hex digits).")
    try:
        return bytes.fromhex(compact)
    except ValueError as exc:
        raise ValidationError("Invalid hexadecimal characters in XOR input.") from exc


def run_xor(text: str, key: str, operation: str = "encode") -> Dict[str, Any]:
    """Perform key-based bytewise XOR transformation or reversal using hex representation."""
    t0 = time.perf_counter()
    validate_text_strict(text, field_name="xor_input")
    validate_xor_key(key)
    key_bytes = key.encode("utf-8")

    if operation == "encode":
        raw_bytes = text.encode("utf-8")
        xored = _xor_bytes(raw_bytes, key_bytes)
        hex_spaced = xored.hex(" ").upper()
        hex_compact = xored.hex().upper()
        restored = _xor_bytes(xored, key_bytes).decode("utf-8")
        verified = restored == text
        elapsed_ms = round((time.perf_counter() - t0) * 1000, 3)
        return {
            "technique": "XOR",
            "operation": "encode",
            "original_input": text,
            "output_text": hex_spaced,
            "hex_representation": hex_spaced,
            "reversed_preview": restored,
            "reversibility_verified": verified,
            "input_length": len(text),
            "output_length": len(hex_spaced),
            "input_bytes": len(raw_bytes),
            "output_bytes": len(xored),
            "processing_ms": elapsed_ms,
            "metadata": {
                "key_length_chars": len(key),
                "key_length_bytes": len(key_bytes),
                "hex_compact": hex_compact,
                "base64_preview": base64.b64encode(xored).decode("ascii"),
            },
        }

    # Reverse XOR from hex representation
    cipher_bytes = _parse_hex_string(text)
    recovered_bytes = _xor_bytes(cipher_bytes, key_bytes)
    try:
        recovered_text = recovered_bytes.decode("utf-8", errors="strict")
    except UnicodeDecodeError as exc:
        raise ValidationError("XOR reversal failed to produce valid UTF-8 text. Verify the key and hex input.") from exc

    validate_text_strict(recovered_text, field_name="xor_recovered")
    re_xored = _xor_bytes(recovered_bytes, key_bytes).hex(" ").upper()
    verified = _xor_bytes(recovered_bytes, key_bytes) == cipher_bytes
    elapsed_ms = round((time.perf_counter() - t0) * 1000, 3)
    return {
        "technique": "XOR",
        "operation": "decode",
        "original_input": text,
        "output_text": recovered_text,
        "hex_representation": cipher_bytes.hex(" ").upper(),
        "reversed_preview": re_xored,
        "reversibility_verified": verified,
        "input_length": len(text),
        "output_length": len(recovered_text),
        "input_bytes": len(cipher_bytes),
        "output_bytes": len(recovered_bytes),
        "processing_ms": elapsed_ms,
        "metadata": {
            "key_length_chars": len(key),
            "key_length_bytes": len(key_bytes),
        },
    }


def run_rot13(text: str, operation: str = "encode") -> Dict[str, Any]:
    """Apply or reverse the ROT13 substitution cipher (self-inverse over ASCII letters)."""
    t0 = time.perf_counter()
    validate_text_strict(text, field_name="rot13_input")

    transformed = codecs.encode(text, "rot_13")
    restored = codecs.encode(transformed, "rot_13")
    verified = restored == text
    rotated_alpha_count = sum(1 for ch in text if ("A" <= ch <= "Z") or ("a" <= ch <= "z"))
    elapsed_ms = round((time.perf_counter() - t0) * 1000, 3)

    return {
        "technique": "ROT13",
        "operation": operation,
        "original_input": text,
        "output_text": transformed,
        "hex_representation": transformed.encode("utf-8").hex(" ").upper(),
        "reversed_preview": restored,
        "reversibility_verified": verified,
        "input_length": len(text),
        "output_length": len(transformed),
        "input_bytes": _utf8_bytes(text),
        "output_bytes": _utf8_bytes(transformed),
        "processing_ms": elapsed_ms,
        "metadata": {
            "cipher_type": "Caesar shift (+13 / self-inverse)",
            "rotated_alpha_chars": rotated_alpha_count,
            "unchanged_chars": len(text) - rotated_alpha_count,
        },
    }
