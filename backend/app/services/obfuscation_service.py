"""Display-only, reversible string obfuscation engines for academic analysis."""

from __future__ import annotations

import itertools
import json
import random
import re
import time
from typing import Any, Dict, List, Optional

from app.core.security import ValidationError, validate_text_strict


# Non-executable display separator tokens for random separator insertion
_DISPLAY_SEPARATORS = ("·", "‧", "∘", "•")
_SEP_HEADER = "[DISPLAY-STREAM]::"

# Bijective reversible printable ASCII character substitution table (Caesar/affine-style over printable ASCII 33..126)
_PRINTABLE_ASCII = [chr(c) for c in range(33, 127)]  # 94 chars
# Shift by 47 (half of 94) makes it a clean self-inverse bijection over printable ASCII!
# Wait: 94 / 2 = 47, so shifting by 47 mod 94 is a true involution (f(f(x)) == x) with zero collisions!
_SUB_MAP = {ch: _PRINTABLE_ASCII[(idx + 47) % 94] for idx, ch in enumerate(_PRINTABLE_ASCII)}
_SUB_INV = {v: k for k, v in _SUB_MAP.items()}


def _utf8_bytes(text: str) -> int:
    return len(text.encode("utf-8"))


# ---------------------------------------------------------------------------
# 1. Character splitting and concatenation (Display-only token expression)
# ---------------------------------------------------------------------------
def obfuscate_char_split(text: str) -> str:
    """Represent text as concatenated JSON-escaped single-character tokens (display-only)."""
    tokens = [json.dumps(ch, ensure_ascii=False) for ch in text]
    return " + ".join(tokens)


def reverse_char_split(obfuscated: str) -> str:
    """Reverse concatenated single-character JSON tokens back to original text."""
    raw = obfuscated.strip()
    if not raw:
        raise ValidationError("Character split input is empty.")
    parts = [p.strip() for p in raw.split(" + ")]
    chars: List[str] = []
    for part in parts:
        if not (part.startswith('"') and part.endswith('"')):
            raise ValidationError("Malformed character split token; expected quoted character tokens joined by ' + '.")
        try:
            decoded = json.loads(part)
        except json.JSONDecodeError as exc:
            raise ValidationError("Malformed escape inside character split token.") from exc
        if not isinstance(decoded, str):
            raise ValidationError("Invalid character split token type.")
        chars.append(decoded)
    return "".join(chars)


# ---------------------------------------------------------------------------
# 2. Random separator insertion into display-only text
# ---------------------------------------------------------------------------
def _escape_for_separator_stream(ch: str) -> str:
    if ch == "\\":
        return "\\\\"
    if ch in _DISPLAY_SEPARATORS:
        idx = _DISPLAY_SEPARATORS.index(ch)
        return f"\\s{idx}"
    return ch


def obfuscate_random_separator(text: str, seed: Optional[int] = None) -> str:
    """Insert random non-executable display separators between escaped characters."""
    rng = random.Random(seed)
    escaped_chars = [_escape_for_separator_stream(ch) for ch in text]
    if len(escaped_chars) <= 1:
        body = "".join(escaped_chars)
    else:
        chunks = [escaped_chars[0]]
        for ch in escaped_chars[1:]:
            sep = rng.choice(_DISPLAY_SEPARATORS)
            chunks.append(sep)
            chunks.append(ch)
        body = "".join(chunks)
    return f"{_SEP_HEADER}{body}"


def reverse_random_separator(obfuscated: str) -> str:
    """Reconstruct original text from a non-executable random-separator display stream."""
    if not obfuscated.startswith(_SEP_HEADER):
        raise ValidationError("Input does not match the [DISPLAY-STREAM]:: separator format.")
    body = obfuscated[len(_SEP_HEADER):]
    out: List[str] = []
    i = 0
    n = len(body)
    while i < n:
        ch = body[i]
        if ch in _DISPLAY_SEPARATORS:
            i += 1
            continue
        if ch == "\\":
            if i + 1 >= n:
                raise ValidationError("Malformed trailing escape in display-separator stream.")
            nxt = body[i + 1]
            if nxt == "\\":
                out.append("\\")
                i += 2
                continue
            if nxt == "s" and i + 2 < n and body[i + 2].isdigit():
                idx = int(body[i + 2])
                if 0 <= idx < len(_DISPLAY_SEPARATORS):
                    out.append(_DISPLAY_SEPARATORS[idx])
                    i += 3
                    continue
            raise ValidationError("Invalid escape token in display-separator stream.")
        out.append(ch)
        i += 1
    return "".join(out)


# ---------------------------------------------------------------------------
# 3. Escape-sequence representation (\xHH / \uHHHH / \U00HHHHHH)
# ---------------------------------------------------------------------------
def obfuscate_escape_sequence(text: str) -> str:
    """Convert text to explicit hex/Unicode escape sequence representation."""
    parts: List[str] = []
    for ch in text:
        code = ord(ch)
        if code <= 0xFF:
            parts.append(f"\\x{code:02x}")
        elif code <= 0xFFFF:
            parts.append(f"\\u{code:04x}")
        else:
            parts.append(f"\\U{code:08x}")
    return "".join(parts)


_ESCAPE_TOKEN_RE = re.compile(r"\\x([0-9a-fA-F]{2})|\\u([0-9a-fA-F]{4})|\\U([0-9a-fA-F]{8})")


def reverse_escape_sequence(obfuscated: str) -> str:
    """Safely parse and validate \\xHH, \\uHHHH, \\U00HHHHHH sequences without eval."""
    if not obfuscated:
        raise ValidationError("Escape-sequence input is empty.")
    out: List[str] = []
    pos = 0
    n = len(obfuscated)
    while pos < n:
        if obfuscated[pos] == "\\":
            m = _ESCAPE_TOKEN_RE.match(obfuscated, pos)
            if not m:
                raise ValidationError(f"Malformed escape sequence near index {pos}.")
            hex_val = m.group(1) or m.group(2) or m.group(3)
            codepoint = int(hex_val, 16)
            if codepoint == 0 or codepoint > 0x10FFFF or (0xD800 <= codepoint <= 0xDFFF):
                raise ValidationError(f"Invalid or unsafe Unicode code point U+{codepoint:04X} in escape sequence.")
            out.append(chr(codepoint))
            pos = m.end()
        else:
            out.append(obfuscated[pos])
            pos += 1
    result = "".join(out)
    validate_text_strict(result, field_name="decoded_escape_sequence")
    return result


# ---------------------------------------------------------------------------
# 4. Reversible character substitution
# ---------------------------------------------------------------------------
def obfuscate_char_substitution(text: str) -> str:
    """Apply a bijective printable-ASCII character substitution mapping."""
    return "".join(_SUB_MAP.get(ch, ch) for ch in text)


def reverse_char_substitution(obfuscated: str) -> str:
    """Reverse the bijective character substitution mapping."""
    return "".join(_SUB_INV.get(ch, ch) for ch in obfuscated)


_TECHNIQUE_MAP = {
    "char_split": {
        "label": "Character Splitting & Concatenation",
        "forward": obfuscate_char_split,
        "reverse": reverse_char_split,
    },
    "random_separator": {
        "label": "Random Separator Insertion (Display-Only)",
        "forward": obfuscate_random_separator,
        "reverse": reverse_random_separator,
    },
    "escape_sequence": {
        "label": "Escape-Sequence Representation",
        "forward": obfuscate_escape_sequence,
        "reverse": reverse_escape_sequence,
    },
    "char_substitution": {
        "label": "Reversible Character Substitution",
        "forward": obfuscate_char_substitution,
        "reverse": reverse_char_substitution,
    },
}


def run_obfuscation(
    text: str,
    technique: str,
    operation: str = "obfuscate",
    seed: Optional[int] = None,
) -> Dict[str, Any]:
    """Run or reverse one of the 4 supported display-only obfuscation techniques."""
    if technique not in _TECHNIQUE_MAP:
        raise ValidationError(f"Unsupported obfuscation technique: {technique}")

    t0 = time.perf_counter()
    validate_text_strict(text, field_name="obfuscation_input")
    entry = _TECHNIQUE_MAP[technique]

    if operation == "obfuscate":
        if technique == "random_separator":
            output = entry["forward"](text, seed=seed)
        else:
            output = entry["forward"](text)
        restored = entry["reverse"](output)
        verified = restored == text
        meta: Dict[str, Any] = {
            "display_only": True,
            "non_executable": True,
        }
        if technique == "char_split":
            meta["token_count"] = len(text)
            meta["preview_tokens"] = list(itertools.islice((json.dumps(c) for c in text), 6))
        elif technique == "random_separator":
            meta["separator_alphabet"] = list(_DISPLAY_SEPARATORS)
            meta["seed_used"] = seed
        elif technique == "escape_sequence":
            meta["escape_format"] = "\\xHH / \\uHHHH"
        elif technique == "char_substitution":
            meta["mapping_type"] = "Bijective Printable ASCII Shift (+47 mod 94)"

        elapsed_ms = round((time.perf_counter() - t0) * 1000, 3)
        return {
            "technique": technique,
            "technique_label": entry["label"],
            "operation": "obfuscate",
            "original_input": text,
            "output_text": output,
            "reversed_preview": restored,
            "reversibility_verified": verified,
            "is_display_only": True,
            "input_length": len(text),
            "output_length": len(output),
            "input_bytes": _utf8_bytes(text),
            "output_bytes": _utf8_bytes(output),
            "processing_ms": elapsed_ms,
            "metadata": meta,
        }

    # Reverse operation
    restored = entry["reverse"](text)
    validate_text_strict(restored, field_name="obfuscation_reversed")
    if technique == "random_separator":
        # Since random_separator is randomized, verify by re-reversing a newly generated stream
        re_obf = entry["forward"](restored, seed=0)
        verified = entry["reverse"](re_obf) == restored
    else:
        re_obf = entry["forward"](restored)
        verified = re_obf == text or entry["reverse"](re_obf) == restored

    elapsed_ms = round((time.perf_counter() - t0) * 1000, 3)
    return {
        "technique": technique,
        "technique_label": entry["label"],
        "operation": "reverse",
        "original_input": text,
        "output_text": restored,
        "reversed_preview": re_obf,
        "reversibility_verified": verified,
        "is_display_only": True,
        "input_length": len(text),
        "output_length": len(restored),
        "input_bytes": _utf8_bytes(text),
        "output_bytes": _utf8_bytes(restored),
        "processing_ms": elapsed_ms,
        "metadata": {"display_only": True, "non_executable": True},
    }
