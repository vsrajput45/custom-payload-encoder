# Testing & Verification Guide

## 1. Automated Backend Suite (`pytest`)

Located at `backend/tests/test_lab.py`, using an isolated temporary SQLite database per test case:

- **Input Security & Validation:** Verifies rejection of binary magic headers (`MZ`), non-`.txt` uploads, null bytes, empty XOR keys, invalid Base64 padding, and malformed escape sequences, while confirming full Unicode support.
- **Encoding Round-Trip Verification:** Validates exact round-trip recovery for Base64, keyed XOR hex representation, and ROT13.
- **Obfuscation Round-Trip Verification:** Parameterized tests across `char_split`, `random_separator`, `escape_sequence`, and `char_substitution` including quotes, backslashes, and separator characters.
- **Two-Path Detection Simulator:**
  - Confirms plain-text baseline hits Path 1 (`DETECTED`).
  - Confirms Base64 masks Path 1 (`NOT DETECTED`) while Path 2 recovers `DETECTED` (`representation_evasion_observed = True`).
  - Confirms keyed XOR without key returns `UNABLE TO INSPECT` in Path 2, and `DETECTED` when the user key is supplied.
  - Confirms character-split tokens trigger `PARTIALLY MATCHED` in Path 1 and `DETECTED` in Path 2.
- **FastAPI & Reporting Integration:** Tests `/api/health`, `/api/samples`, `/api/signatures`, `/api/encode/base64`, `/api/experiments`, `/api/analytics`, `/api/reports/csv`, `/api/reports/pdf/{id}`, and `DELETE /api/experiments/{id}`.

## 2. Automated Frontend Suite (`vitest` & TypeScript Build)

Located at `frontend/src/App.test.tsx`:

- Renders the full `App` shell, verifies `LAB ONLINE` state, tests navigation to the Encoding Laboratory, triggers Base64 encoding against mocked API responses, and verifies output rendering.
- `tsc -b && vite build` confirms strict TypeScript compilation and production bundle integrity.

## 3. Live End-to-End Browser Verification

Verify with the FastAPI backend running on `http://127.0.0.1:8000` and Vite frontend on `http://localhost:5173`:

1. Load Overview Dashboard and trigger **Run Guided Baseline Demo**.
2. Inspect Payload Input workspace, select a predefined sample, validate input.
3. Run Base64, XOR, and ROT13 transformations and confirm restoration verification.
4. Run all 4 obfuscation techniques and verify display-only reversal.
5. Run **Demonstrate Representation Shift** in Detection Simulation Lab.
6. Inspect Comparative Analysis pipeline and Analytics charts.
7. Filter experiment history in Reports & Exports and verify CSV + PDF downloads.
