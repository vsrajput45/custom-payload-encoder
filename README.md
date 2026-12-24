# CUSTOM PAYLOAD ENCODER & OBFUSCATION FRAMEWORK

**Cybersecurity Research & Obfuscation Analysis Laboratory**

An academic cybersecurity research platform demonstrating how harmless plain-text test samples are transformed using reversible encoding and display-only string obfuscation techniques, and how those representation changes affect simulated signature-based detection.

> **Academic Safety Boundary:** This platform operates strictly on harmless UTF-8 plain-text samples inside an isolated sandbox. It does **not** execute recovered content, generate shellcode or binaries, establish persistence, or bypass real-world antivirus, EDR, IPS, or firewall systems.

---

## Key Capabilities

1. **Overview Dashboard** — Live dynamically calculated laboratory KPIs, transformation distribution, Path 1 vs. Path 2 detection analytics, recent experiments, and audit activity stream.
2. **Payload Input Workspace** — Plain-text editor, `.txt` file upload with magic-header & binary rejection, predefined harmless academic samples, live character/byte/line counters, and SHA-256 validation.
3. **Encoding Laboratory** — Dedicated workspaces for **Base64** (RFC 4648 encode/decode), **XOR** (user-defined key + hexadecimal representation + reversal), and **ROT13** (+13 self-inverse cipher) with automated round-trip verification.
4. **String Obfuscation Laboratory** — Display-only, non-executable, 100% reversible transformations:
   - Character Splitting & Concatenation
   - Random Separator Insertion (`[DISPLAY-STREAM]::`)
   - Escape-Sequence Representation (`\xHH` / `\uHHHH`)
   - Reversible Character Substitution (bijective printable ASCII map)
5. **Two-Path Detection Simulator** —
   - **Path 1 (Direct Representation Inspection):** Exact, case-insensitive, whitespace-normalized, and fragment heuristic matching against predefined harmless test signatures.
   - **Path 2 (Normalization & Decoding-Assisted Inspection):** Bounded, zero-execution decoding of known text encodings before re-evaluating signatures—clearly highlighting when representation shifts mask static signatures.
6. **Comparative Analysis Workspace** — Side-by-side comparison of character count, UTF-8 byte delta, SHA-256 digests, detection outcomes, processing latency, and a visual 5-stage transformation pipeline.
7. **Analytics & Insights** — Interactive Recharts dashboards computed strictly via `pandas` over real SQLite experiment records (zero fabricated data).
8. **Reports & Exports** — Searchable, filterable, sortable SQLite experiment history with one-click **CSV** export and **ReportLab PDF** report generation (including comparison tables, vector charts, findings, and defensive recommendations).

---

## Project Structure

```text
custom-payload-encoder/
├── frontend/                  # React + Vite + TypeScript + Tailwind + Framer Motion + Recharts
│   ├── src/
│   │   ├── components/        # Reusable UI primitives (Sidebar, CodePanel, ConfirmDialog, CopyButton, ToastCenter)
│   │   ├── pages/             # 8 dedicated laboratory workspaces
│   │   ├── services/          # REST API client
│   │   ├── styles/            # Dark glassmorphism design system & accessibility styles
│   │   ├── types/             # TypeScript contracts
│   │   └── App.tsx            # Application shell & shared workspace state
│   ├── package.json
│   └── vite.config.ts
├── backend/                   # Python 3 + FastAPI + Pydantic + SQLite + Pandas + ReportLab
│   ├── app/
│   │   ├── api/               # REST routes (/api/*)
│   │   ├── core/              # Config, harmless samples/signatures, text-only security guards
│   │   ├── database/          # SQLite persistence layer
│   │   ├── models/            # Pydantic v2 request/response schemas
│   │   ├── services/          # Encoding, obfuscation, detection, comparison, analytics, PDF/CSV reports
│   │   └── main.py            # FastAPI entrypoint
│   ├── tests/                 # Pytest suite
│   └── requirements.txt
├── documentation/             # Architecture diagram, flowchart, methodology, and testing docs
├── reports/                   # Generated PDF & CSV artifacts
├── screenshots/               # Application verification screenshots
├── README.md
└── .gitignore
```

---

## Installation & Execution

### 1. Backend Setup (Python 3.10+)

```powershell
cd custom-payload-encoder\backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

FastAPI interactive API docs will be available at `http://127.0.0.1:8000/docs`.

### 2. Frontend Setup (Node.js 18+)

```powershell
cd custom-payload-encoder\frontend
npm install
npm run dev
```

Open `http://localhost:5173` in your browser. Vite proxies `/api/*` requests directly to `http://127.0.0.1:8000`.

### 3. Running Automated Tests

```powershell
# Backend unit & integration tests (Pytest)
cd custom-payload-encoder\backend
.\.venv\Scripts\python.exe -m pytest -v

# Frontend component tests (Vitest) & TypeScript build
cd custom-payload-encoder\frontend
npm test
npm run build
```
