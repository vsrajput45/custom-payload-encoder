# Research Methodology

## 1. Objective

The Custom Payload Encoder & Obfuscation Framework investigates a fundamental defensive security question in a controlled academic setting:

> *How do reversible surface-level string transformations alter the behavior of naive static signature matching, and how does normalization plus decoding-assisted inspection recover visibility?*

## 2. Controlled Experimental Design

1. **Harmless Input Corpus:** All experiments operate exclusively on benign UTF-8 strings containing synthetic laboratory markers (e.g., `LAB_TEST_MARKER`, `RESEARCH_BEACON_SAMPLE`, `EICAR_HARMLESS_SIM_TOKEN`). Binary headers (`MZ`, `\x7fELF`, `PK\x03\x04`, `%PDF-`), null bytes, and control characters are rejected before processing.
2. **Reversible Encoding Engines:**
   - **Base64:** RFC 4648 UTF-8 encoding and strict validation decoding.
   - **XOR:** Repeating bytewise XOR against a user-defined key, rendered as hexadecimal byte pairs for safe visual inspection and reversal.
   - **ROT13:** Involutive +13 Latin alphabet substitution.
3. **Display-Only String Obfuscation Engines:**
   - **Character Splitting & Concatenation:** Represents text as quoted single-character JSON tokens joined by ` + `.
   - **Random Separator Insertion:** Injects visible non-executable separators (`·`, `‧`, `∘`, `•`) inside a `[DISPLAY-STREAM]::` representation with collision-free escaping.
   - **Escape-Sequence Representation:** Serializes code points into `\xHH` / `\uHHHH` sequences and decodes them with a bounded regex state parser (never `eval`).
   - **Reversible Character Substitution:** Applies an involutive bijective shift (+47 mod 94) over printable ASCII.
4. **Two-Path Detection Simulation:**
   - **Path 1 (Direct Representation Inspection):** Evaluates exact substring, case-insensitive, whitespace-normalized, and split-fragment heuristics directly on the submitted text.
   - **Path 2 (Normalization & Decoding-Assisted Inspection):** Safely identifies and decodes known text wrappers (or keyed XOR when the key is supplied) without executing content, then re-runs signature matching.

## 3. Ethical & Academic Boundaries

- No shellcode, binary executables, network exploitation, or persistence logic exists anywhere in the codebase.
- Simulator statuses (`DETECTED`, `NOT DETECTED`, `PARTIALLY MATCHED`, `UNABLE TO INSPECT`) model academic text-matching rules only and must never be interpreted as bypassing commercial antivirus, EDR, IPS, or firewall controls.
