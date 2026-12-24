# System Architecture & Processing Flowchart

## 1. High-Level System Architecture

```mermaid
flowchart LR
    UI["React + TypeScript SPA<br/>(Vite · Tailwind · Framer Motion · Recharts)"]
    API["FastAPI REST Layer<br/>(/api/* · Pydantic Validation)"]
    SEC["Text-Only Security Guard<br/>(Magic Header & Binary Rejection)"]

    subgraph Services["Modular Python Services"]
        ENC["Encoding Engine<br/>(Base64 · XOR Hex · ROT13)"]
        OBF["Obfuscation Engine<br/>(Split · Separator · Escape · Sub)"]
        DET["Two-Path Detection Simulator<br/>(Path 1 Raw · Path 2 Decoded)"]
        CMP["Comparison & Pipeline Engine"]
        ANA["Pandas Analytics Engine"]
        REP["ReportLab PDF & CSV Exporter"]
    end

    DB[("SQLite Database<br/>(lab_experiments.db)")]

    UI <-->|"REST JSON / File Upload"| API
    API --> SEC
    SEC --> ENC
    SEC --> OBF
    SEC --> DET
    SEC --> CMP
    ENC --> DB
    OBF --> DB
    DET --> DB
    DB --> ANA
    DB --> REP
    ANA -->|"Live Aggregated Metrics"| UI
    REP -->|"PDF / CSV Download"| UI
```

## 2. Two-Path Detection & Experiment Flowchart

```mermaid
flowchart TD
    A["Harmless Plain-Text Sample Input"] --> B{"Text-Only & Size<br/>Security Validation"}
    B -- "Invalid / Binary Header" --> B1["Reject Input (HTTP 400 / UNABLE TO INSPECT)"]
    B -- "Valid UTF-8 Text" --> C["Select Encoding or Obfuscation Technique"]
    C --> D["Generate Transformed Representation"]
    D --> E["Verify Round-Trip Reversibility"]
    E --> F["Path 1: Direct Static Inspection<br/>(Exact · Case-Insensitive · Whitespace · Fragment)"]
    D --> G["Path 2: Bounded Normalization & Safe Decoding<br/>(Base64 · ROT13 · Escapes · Split · XOR w/ Key)"]
    G --> H["Re-run Signature Evaluation on Recovered Text"]
    F --> I["Compare Path 1 vs Path 2 Detection States"]
    H --> I
    I --> J["Persist Experiment Record in SQLite"]
    J --> K["Recalculate Pandas Analytics & Generate PDF/CSV Reports"]
```
