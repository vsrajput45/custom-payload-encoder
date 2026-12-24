"""SQLite persistence layer for laboratory experiments and history."""

from __future__ import annotations

import json
import sqlite3
import uuid
from contextlib import contextmanager
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Dict, Iterator, List, Optional

from app.core.config import DB_PATH
from app.services.auth_service import hash_password


DEMO_RESEARCHER_EMAIL = "researcher@lab.local"
DEMO_RESEARCHER_PASSWORD = "LabUser#2026"


def get_db_path() -> Path:
    return DB_PATH


@contextmanager
def get_connection(db_path: Optional[Path] = None) -> Iterator[sqlite3.Connection]:
    path = db_path or get_db_path()
    path.parent.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(str(path), check_same_thread=False)
    conn.row_factory = sqlite3.Row
    try:
        yield conn
        conn.commit()
    finally:
        conn.close()


def init_db(db_path: Optional[Path] = None) -> None:
    """Create the experiments table if it does not already exist."""
    with get_connection(db_path) as conn:
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS users (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                full_name TEXT NOT NULL,
                email TEXT NOT NULL UNIQUE,
                password_hash TEXT NOT NULL,
                role TEXT NOT NULL DEFAULT 'Researcher',
                created_at TEXT NOT NULL
            )
            """
        )
        # Seed default laboratory account if users table is empty
        existing_demo = conn.execute(
            "SELECT id FROM users WHERE email = ?", (DEMO_RESEARCHER_EMAIL,)
        ).fetchone()
        if not existing_demo:
            conn.execute(
                """
                INSERT INTO users (full_name, email, password_hash, role, created_at)
                VALUES (?, ?, ?, ?, ?)
                """,
                (
                    "Lab Researcher",
                    DEMO_RESEARCHER_EMAIL,
                    hash_password(DEMO_RESEARCHER_PASSWORD),
                    "Researcher",
                    datetime.now(timezone.utc).isoformat(),
                ),
            )
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS experiments (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                experiment_code TEXT NOT NULL UNIQUE,
                created_at TEXT NOT NULL,
                sample_name TEXT NOT NULL,
                original_text TEXT NOT NULL,
                technique TEXT NOT NULL,
                category TEXT NOT NULL,
                transformed_text TEXT NOT NULL,
                reversed_text TEXT,
                reversibility_verified INTEGER NOT NULL,
                original_length INTEGER NOT NULL,
                transformed_length INTEGER NOT NULL,
                original_bytes INTEGER NOT NULL,
                transformed_bytes INTEGER NOT NULL,
                processing_ms REAL NOT NULL,
                path1_status TEXT NOT NULL,
                path2_status TEXT NOT NULL,
                matched_signatures_json TEXT NOT NULL,
                detection_method TEXT NOT NULL,
                analysis_explanation TEXT NOT NULL,
                metadata_json TEXT NOT NULL
            )
            """
        )


def _row_to_dict(row: sqlite3.Row) -> Dict[str, Any]:
    return {
        "id": row["id"],
        "experiment_code": row["experiment_code"],
        "created_at": row["created_at"],
        "sample_name": row["sample_name"],
        "original_text": row["original_text"],
        "technique": row["technique"],
        "category": row["category"],
        "transformed_text": row["transformed_text"],
        "reversed_text": row["reversed_text"],
        "reversibility_verified": bool(row["reversibility_verified"]),
        "original_length": row["original_length"],
        "transformed_length": row["transformed_length"],
        "original_bytes": row["original_bytes"],
        "transformed_bytes": row["transformed_bytes"],
        "processing_ms": row["processing_ms"],
        "path1_status": row["path1_status"],
        "path2_status": row["path2_status"],
        "matched_signatures": json.loads(row["matched_signatures_json"]),
        "detection_method": row["detection_method"],
        "analysis_explanation": row["analysis_explanation"],
        "metadata": json.loads(row["metadata_json"]),
    }


def save_experiment(record: Dict[str, Any], db_path: Optional[Path] = None) -> Dict[str, Any]:
    """Insert a new experiment record into SQLite and return the stored dictionary."""
    init_db(db_path)
    exp_code = f"EXP-{datetime.now(timezone.utc).strftime('%Y%m%d')}-{uuid.uuid4().hex[:6].upper()}"
    created_at = datetime.now(timezone.utc).isoformat()

    with get_connection(db_path) as conn:
        cursor = conn.execute(
            """
            INSERT INTO experiments (
                experiment_code, created_at, sample_name, original_text,
                technique, category, transformed_text, reversed_text,
                reversibility_verified, original_length, transformed_length,
                original_bytes, transformed_bytes, processing_ms,
                path1_status, path2_status, matched_signatures_json,
                detection_method, analysis_explanation, metadata_json
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                exp_code,
                created_at,
                record["sample_name"],
                record["original_text"],
                record["technique"],
                record["category"],
                record["transformed_text"],
                record.get("reversed_text"),
                1 if record.get("reversibility_verified", True) else 0,
                record["original_length"],
                record["transformed_length"],
                record["original_bytes"],
                record["transformed_bytes"],
                record["processing_ms"],
                record["path1_status"],
                record["path2_status"],
                json.dumps(record.get("matched_signatures", [])),
                record["detection_method"],
                record["analysis_explanation"],
                json.dumps(record.get("metadata", {})),
            ),
        )
        new_id = cursor.lastrowid
        row = conn.execute("SELECT * FROM experiments WHERE id = ?", (new_id,)).fetchone()
        return _row_to_dict(row)


def list_experiments(
    search: Optional[str] = None,
    technique: Optional[str] = None,
    status: Optional[str] = None,
    sort_by: str = "created_at",
    sort_order: str = "desc",
    limit: int = 200,
    db_path: Optional[Path] = None,
) -> List[Dict[str, Any]]:
    """Query stored experiments with optional search, filtering, and sorting."""
    init_db(db_path)
    allowed_sort = {
        "created_at": "created_at",
        "technique": "technique",
        "original_length": "original_length",
        "transformed_length": "transformed_length",
        "processing_ms": "processing_ms",
        "path1_status": "path1_status",
        "id": "id",
    }
    col = allowed_sort.get(sort_by, "created_at")
    order = "ASC" if sort_order.lower() == "asc" else "DESC"

    clauses: List[str] = []
    params: List[Any] = []

    if search and search.strip():
        like = f"%{search.strip()}%"
        clauses.append(
            "(experiment_code LIKE ? OR sample_name LIKE ? OR technique LIKE ? OR original_text LIKE ? OR transformed_text LIKE ?)"
        )
        params.extend([like, like, like, like, like])

    if technique and technique.strip() and technique.lower() != "all":
        clauses.append("technique = ?")
        params.append(technique)

    if status and status.strip() and status.lower() != "all":
        clauses.append("path1_status = ?")
        params.append(status)

    where_sql = f"WHERE {' AND '.join(clauses)}" if clauses else ""
    sql = f"SELECT * FROM experiments {where_sql} ORDER BY {col} {order} LIMIT ?"
    params.append(max(1, min(limit, 1000)))

    with get_connection(db_path) as conn:
        rows = conn.execute(sql, params).fetchall()
        return [_row_to_dict(r) for r in rows]


def get_experiment(experiment_id: int, db_path: Optional[Path] = None) -> Optional[Dict[str, Any]]:
    """Retrieve a single experiment by primary key ID."""
    init_db(db_path)
    with get_connection(db_path) as conn:
        row = conn.execute("SELECT * FROM experiments WHERE id = ?", (experiment_id,)).fetchone()
        return _row_to_dict(row) if row else None


def delete_experiment(experiment_id: int, db_path: Optional[Path] = None) -> bool:
    """Delete a single experiment by ID. Returns True if a row was removed."""
    init_db(db_path)
    with get_connection(db_path) as conn:
        cur = conn.execute("DELETE FROM experiments WHERE id = ?", (experiment_id,))
        return cur.rowcount > 0


def clear_experiments(db_path: Optional[Path] = None) -> int:
    """Delete all experiments from the SQLite database. Returns deleted row count."""
    init_db(db_path)
    with get_connection(db_path) as conn:
        cur = conn.execute("DELETE FROM experiments")
        return cur.rowcount


def get_user_by_email(email: str, db_path: Optional[Path] = None) -> Optional[Dict[str, Any]]:
    """Retrieve a user record by normalized lowercase email."""
    init_db(db_path)
    normalized = email.strip().lower()
    with get_connection(db_path) as conn:
        row = conn.execute("SELECT * FROM users WHERE email = ?", (normalized,)).fetchone()
        return dict(row) if row else None


def create_user(
    full_name: str,
    email: str,
    password: str,
    role: str = "Researcher",
    db_path: Optional[Path] = None,
) -> Dict[str, Any]:
    """Create a new user account in SQLite and return public user fields."""
    init_db(db_path)
    normalized = email.strip().lower()
    created_at = datetime.now(timezone.utc).isoformat()
    pw_hash = hash_password(password)
    with get_connection(db_path) as conn:
        cur = conn.execute(
            """
            INSERT INTO users (full_name, email, password_hash, role, created_at)
            VALUES (?, ?, ?, ?, ?)
            """,
            (full_name.strip(), normalized, pw_hash, role, created_at),
        )
        row = conn.execute(
            "SELECT id, full_name, email, role, created_at FROM users WHERE id = ?",
            (cur.lastrowid,),
        ).fetchone()
        return dict(row)
