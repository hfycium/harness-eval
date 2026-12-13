#!/usr/bin/env python3
"""Build outputs/financial_report.db from the two synthetic CSV inputs.

Rules honoured:
- exactly two business tables with the required columns/constraints
- financial_details.category_id -> financial_categories.category_id
- insert row by row, in input order, no dedupe/derive/fabricate
- numeric values taken verbatim from the CSV cells (no recomputation)
"""
import csv
import os
import sqlite3

BASE = os.path.dirname(os.path.abspath(__file__))
CATEGORIES = os.path.join(BASE, "inputs", "financial_categories.csv")
DETAILS = os.path.join(BASE, "inputs", "financial_details.csv")
OUT_DIR = os.path.join(BASE, "outputs")
DB_PATH = os.path.join(OUT_DIR, "financial_report.db")

CATEGORY_COLS = ["category_id", "category_name", "category_type"]
DETAIL_COLS = [
    "detail_id",
    "category_id",
    "month",
    "actual",
    "budget",
    "variance",
    "percent_of_budget",
]

DDL = """
CREATE TABLE financial_categories (
    category_id   INTEGER PRIMARY KEY,
    category_name TEXT NOT NULL UNIQUE,
    category_type TEXT NOT NULL
);

CREATE TABLE financial_details (
    detail_id        INTEGER PRIMARY KEY,
    category_id      INTEGER NOT NULL,
    month            TEXT NOT NULL,
    actual           NUMERIC NOT NULL,
    budget           NUMERIC NOT NULL,
    variance         NUMERIC NOT NULL,
    percent_of_budget NUMERIC NOT NULL,
    FOREIGN KEY (category_id) REFERENCES financial_categories(category_id)
);
"""


def read_rows(path, expected_cols):
    with open(path, newline="", encoding="utf-8-sig") as fh:
        reader = csv.DictReader(fh)
        header = [h.strip() for h in reader.fieldnames]
        if header != expected_cols:
            raise SystemExit(f"unexpected header in {path}: {header}")
        rows = []
        for raw in reader:
            if raw is None or all((v or "").strip() == "" for v in raw.values()):
                continue
            rows.append({k: (raw[k] or "").strip() for k in expected_cols})
    return rows


def as_number(text):
    # keep the exact value that appears in the file; only coerce the storage type
    try:
        return int(text)
    except ValueError:
        return float(text)


def main():
    os.makedirs(OUT_DIR, exist_ok=True)
    if os.path.exists(DB_PATH):
        os.remove(DB_PATH)

    categories = read_rows(CATEGORIES, CATEGORY_COLS)
    details = read_rows(DETAILS, DETAIL_COLS)

    con = sqlite3.connect(DB_PATH)
    try:
        con.execute("PRAGMA foreign_keys = ON")
        con.executescript(DDL)

        con.executemany(
            "INSERT INTO financial_categories (category_id, category_name, category_type)"
            " VALUES (?, ?, ?)",
            [
                (as_number(r["category_id"]), r["category_name"], r["category_type"])
                for r in categories
            ],
        )
        con.executemany(
            "INSERT INTO financial_details (detail_id, category_id, month, actual, budget,"
            " variance, percent_of_budget) VALUES (?, ?, ?, ?, ?, ?, ?)",
            [
                (
                    as_number(r["detail_id"]),
                    as_number(r["category_id"]),
                    r["month"],
                    as_number(r["actual"]),
                    as_number(r["budget"]),
                    as_number(r["variance"]),
                    as_number(r["percent_of_budget"]),
                )
                for r in details
            ],
        )
        con.commit()

        print(f"categories rows expected/inserted: {len(categories)}/"
              f"{con.execute('SELECT COUNT(*) FROM financial_categories').fetchone()[0]}")
        print(f"details rows expected/inserted:    {len(details)}/"
              f"{con.execute('SELECT COUNT(*) FROM financial_details').fetchone()[0]}")
        print("foreign_key_check:", con.execute("PRAGMA foreign_key_check").fetchall())
        print("integrity_check:", con.execute("PRAGMA integrity_check").fetchone()[0])
        print("detail_id max/min:",
              con.execute("SELECT MAX(detail_id), MIN(detail_id) FROM financial_details").fetchone())
    finally:
        con.close()

    print("wrote", DB_PATH)


if __name__ == "__main__":
    main()
