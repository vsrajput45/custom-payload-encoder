"""Controlled two-path signature detection simulator for academic research."""

from __future__ import annotations

import base64
import binascii
import codecs
import re
import time
from typing import Any, Dict, List, Optional, Tuple

from app.core.config import TEST_SIGNATURES
from app.core.security import ValidationError, validate_text_strict
from app.services.encoding_service import run_xor
from app.services.obfuscation_service import (
    reverse_char_split,
    reverse_char_substitution,
    reverse_escape_sequence,
    reverse_random_separator,
)

_WHITESPACE_RE = re.compile(r"\s+")
_HEX_DUMP_RE = re.compile(r"^(?:[0-9a-fA-F]{2}[\s:-]*){4,}$")
_BASE64_CANDIDATE_RE = re.compile(r"^[A-Za-z0-9+/]+={0,2}$")


def _normalize_whitespace(text: str) -> str:
    return _WHITESPACE_RE.sub("", text)


def _find_partial_fragment(haystack: str, pattern: str) -> Optional[str]:
    """Detect partial signature fragments (>=55% contiguous substring or split-character adjacency)."""
    upper_hay = haystack.upper()
    upper_pat = pattern.upper()
    # Check contiguous window >= 55% of signature length (min 6 chars)
    min_len = max(6, int(len(upper_pat) * 0.55))
    if len(upper_pat) >= min_len:
        for start in range(0, len(upper_pat) - min_len + 1):
            sub = upper_pat[start : start + min_len]
            if sub in upper_hay:
                return sub

    # Check if signature characters appear in order separated by short non-word delimiters (e.g. "L" + "A" or L·A)
    escaped_chars = [re.escape(c) for c in upper_pat]
    frag_regex = r"[^\w]{0,8}".join(escaped_chars)
    m = re.search(frag_regex, upper_hay)
    if m and m.group(0) != upper_pat:
        snippet = m.group(0)
        return snippet[:48] + ("..." if len(snippet) > 48 else "")
    return None


def _inspect_text_against_signatures(text: str) -> Tuple[str, str, List[Dict[str, Any]]]:
    """Run exact, case-insensitive, whitespace-normalized, and partial matching against test signatures."""
    matches: List[Dict[str, Any]] = []
    any_detected = False
    any_partial = False
    highest_method = "exact + normalized"
    norm_text = _normalize_whitespace(text).upper()

    for sig in TEST_SIGNATURES:
        pattern = sig["pattern"]
        if pattern in text:
            state = "DETECTED"
            method = "exact_match"
            fragment = pattern
            any_detected = True
        elif pattern.lower() in text.lower():
            state = "DETECTED"
            method = "case_insensitive"
            fragment = pattern
            any_detected = True
        elif pattern.upper() in norm_text:
            state = "PARTIALLY MATCHED"
            method = "whitespace_normalized"
            fragment = pattern
            any_partial = True
        else:
            partial_frag = _find_partial_fragment(text, pattern)
            if partial_frag:
                state = "PARTIALLY MATCHED"
                method = "fragment_heuristic"
                fragment = partial_frag
                any_partial = True
            else:
                state = "NOT DETECTED"
                method = "none"
                fragment = None

        matches.append(
            {
                "signature_id": sig["id"],
                "signature_name": sig["name"],
                "category": sig["category"],
                "severity": sig["severity"],
                "detection_method": method,
                "match_result": state,
                "matched_fragment": fragment,
            }
        )

    if any_detected:
        # Pick the primary method observed among detected items
        methods = {m["detection_method"] for m in matches if m["match_result"] == "DETECTED"}
        highest_method = ", ".join(sorted(methods))
        overall = "DETECTED"
    elif any_partial:
        methods = {m["detection_method"] for m in matches if m["match_result"] == "PARTIALLY MATCHED"}
        highest_method = ", ".join(sorted(methods))
        overall = "PARTIALLY MATCHED"
    else:
        highest_method = "exact + case_insensitive + whitespace_normalized"
        overall = "NOT DETECTED"

    return overall, highest_method, matches


def _attempt_safe_decode(
    content: str,
    technique_hint: Optional[str] = None,
    xor_key: Optional[str] = None,
) -> Tuple[Optional[str], Optional[str], str]:
    """Path 2: Safely normalize and decode known text representations without executing content.

    Returns (recovered_text, recovered_via, status_note).
    """
    stripped = content.strip()

    # 1. If XOR key is explicitly provided and content looks like hex dump, try XOR reversal
    if xor_key and _HEX_DUMP_RE.match(stripped):
        try:
            res = run_xor(stripped, xor_key, operation="decode")
            return res["output_text"], "XOR Hex Reversal (User Key)", "Decoded XOR representation safely using supplied key."
        except ValidationError:
            pass

    # 2. Random separator display stream
    if stripped.startswith("[DISPLAY-STREAM]::"):
        try:
            recovered = reverse_random_separator(stripped)
            return recovered, "Display-Stream De-separation", "Recovered underlying plain text from display separator stream."
        except ValidationError:
            pass

    # 3. Character splitting & concatenation
    if " + " in stripped and stripped.startswith('"') and stripped.endswith('"'):
        try:
            recovered = reverse_char_split(stripped)
            return recovered, "Character-Split Reassembly", "Reassembled character-split tokens into plain text."
        except ValidationError:
            pass

    # 4. Escape-sequence representation
    if "\\x" in stripped or "\\u" in stripped or "\\U" in stripped:
        try:
            recovered = reverse_escape_sequence(stripped)
            if recovered != stripped:
                return recovered, "Escape-Sequence Decoding", "Safely parsed \\x/\\u escape sequences without evaluation."
        except ValidationError:
            pass

    # 5. Base64 decoding (when length % 4 == 0 and alphabet matches)
    compact = "".join(stripped.split())
    if len(compact) >= 8 and len(compact) % 4 == 0 and _BASE64_CANDIDATE_RE.match(compact):
        try:
            raw = base64.b64decode(compact.encode("ascii"), validate=True)
            decoded = raw.decode("utf-8", errors="strict")
            validate_text_strict(decoded, field_name="path2_base64")
            return decoded, "Base64 Decoding", "Recovered UTF-8 plain text from valid Base64 representation."
        except (binascii.Error, UnicodeDecodeError, ValidationError):
            pass

    # 6. Check if reversible character substitution yields a known signature
    sub_candidate = reverse_char_substitution(content)
    if sub_candidate != content:
        sub_state, _, _ = _inspect_text_against_signatures(sub_candidate)
        if sub_state in {"DETECTED", "PARTIALLY MATCHED"}:
            return sub_candidate, "Bijective Substitution Reversal", "Reversed printable-ASCII substitution mapping."

    # 7. Check if ROT13 decoding yields a known signature
    rot_candidate = codecs.encode(content, "rot_13")
    if rot_candidate != content:
        rot_state, _, _ = _inspect_text_against_signatures(rot_candidate)
        if rot_state in {"DETECTED", "PARTIALLY MATCHED"}:
            return rot_candidate, "ROT13 Normalization", "Applied ROT13 inverse cipher during inspection."

    # 8. Check if XOR hex without key (cannot inspect encrypted/keyed hex without key)
    if _HEX_DUMP_RE.match(stripped) and not xor_key:
        return None, None, "UNABLE_KEYED_XOR"

    # 9. If technique_hint was char_substitution or rot13 even with no signature match, still report decoded text
    if technique_hint == "char_substitution":
        return sub_candidate, "Bijective Substitution Reversal", "Reversed printable-ASCII substitution mapping."
    if technique_hint == "ROT13":
        return rot_candidate, "ROT13 Normalization", "Applied ROT13 inverse cipher during inspection."

    return content, "Direct Normalization", "No reversible encoding wrapper detected; inspected normalized text."


def run_detection_simulation(
    content: str,
    original_text: Optional[str] = None,
    technique_hint: Optional[str] = None,
    xor_key: Optional[str] = None,
) -> Dict[str, Any]:
    """Simulate two-path signature inspection to show representation changes vs decoding-assisted detection."""
    t0 = time.perf_counter()

    # Validate safely; if malformed/binary, report UNABLE TO INSPECT cleanly rather than crashing
    try:
        validate_text_strict(content, field_name="detection_content")
    except ValidationError as exc:
        elapsed_ms = round((time.perf_counter() - t0) * 1000, 3)
        unable_path = {
            "path_name": "Path 1: Direct Representation Inspection",
            "inspection_status": f"Inspection halted: {exc}",
            "overall_state": "UNABLE TO INSPECT",
            "detection_method": "input_validation_guard",
            "recovered_text": None,
            "recovered_via": None,
            "matches": [],
        }
        return {
            "inspected_length": len(content or ""),
            "path1_direct": unable_path,
            "path2_decoding_assisted": {
                **unable_path,
                "path_name": "Path 2: Decoding-Assisted Inspection",
            },
            "representation_evasion_observed": False,
            "analysis_explanation": f"Input rejected by safety guard: {exc}",
            "disclaimer": "Academic signature-matching simulator only. Does not represent real antivirus, EDR, or firewall bypass.",
            "processing_ms": elapsed_ms,
        }

    # PATH 1: Inspect representation as provided
    p1_state, p1_method, p1_matches = _inspect_text_against_signatures(content)
    path1_result = {
        "path_name": "Path 1: Direct Representation Inspection",
        "inspection_status": "Completed static pattern scan on raw submitted representation.",
        "overall_state": p1_state,
        "detection_method": p1_method,
        "recovered_text": None,
        "recovered_via": None,
        "matches": p1_matches,
    }

    # PATH 2: Normalization and safe decoding of known text encodings
    recovered_text, recovered_via, status_note = _attempt_safe_decode(
        content, technique_hint=technique_hint, xor_key=xor_key
    )

    if status_note == "UNABLE_KEYED_XOR" or recovered_text is None:
        path2_result = {
            "path_name": "Path 2: Normalization & Decoding-Assisted Inspection",
            "inspection_status": "Hexadecimal XOR representation requires the user-defined key for safe reversal.",
            "overall_state": "UNABLE TO INSPECT",
            "detection_method": "decoding_assisted (key_required)",
            "recovered_text": None,
            "recovered_via": "Hex XOR (Key Not Supplied)",
            "matches": [
                {
                    "signature_id": sig["id"],
                    "signature_name": sig["name"],
                    "category": sig["category"],
                    "severity": sig["severity"],
                    "detection_method": "key_required",
                    "match_result": "UNABLE TO INSPECT",
                    "matched_fragment": None,
                }
                for sig in TEST_SIGNATURES
            ],
        }
    else:
        p2_state, p2_method, p2_matches = _inspect_text_against_signatures(recovered_text)
        path2_result = {
            "path_name": "Path 2: Normalization & Decoding-Assisted Inspection",
            "inspection_status": status_note,
            "overall_state": p2_state,
            "detection_method": f"decoding_assisted ({p2_method})",
            "recovered_text": recovered_text,
            "recovered_via": recovered_via,
            "matches": p2_matches,
        }

    p2_state_val = path2_result["overall_state"]
    evasion_observed = (
        p1_state in {"NOT DETECTED", "PARTIALLY MATCHED"} and p2_state_val == "DETECTED"
    )

    # Craft clear, accurate academic explanation
    if evasion_observed:
        explanation = (
            f"Representation shift detected: Path 1 (direct string matching) reported '{p1_state}' "
            f"because the text representation changed ({recovered_via or 'encoding/obfuscation'}), "
            f"whereas Path 2 safely normalized/decoded the text via {recovered_via} and reported 'DETECTED'. "
            "This demonstrates why static signature engines must pair exact matching with safe decoding and normalization."
        )
    elif p1_state == "DETECTED":
        explanation = (
            "Harmless test signature(s) matched directly in Path 1 without requiring decoding. "
            "Static string patterns remain directly visible in the submitted representation."
        )
    elif p2_state_val == "UNABLE TO INSPECT":
        explanation = (
            "Path 1 did not match static signatures on the hexadecimal XOR output, and Path 2 marked the sample "
            "'UNABLE TO INSPECT' because keyed XOR transformation cannot be reversed without supplying the key."
        )
    else:
        explanation = (
            "Neither Path 1 nor Path 2 matched any predefined harmless laboratory signatures. "
            "The submitted text does not appear to contain any monitored academic test marker."
        )

    elapsed_ms = round((time.perf_counter() - t0) * 1000, 3)
    return {
        "inspected_length": len(content),
        "path1_direct": path1_result,
        "path2_decoding_assisted": path2_result,
        "representation_evasion_observed": evasion_observed,
        "analysis_explanation": explanation,
        "disclaimer": "Controlled academic simulation only. Results reflect predefined harmless text signatures, not real antivirus, EDR, IPS, or firewall behavior.",
        "processing_ms": elapsed_ms,
    }
