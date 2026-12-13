"""Score the local vendor-quote adaptation; this is not an official score."""

from __future__ import annotations

import argparse
import csv
import hashlib
import json
from pathlib import Path
import sys


EXPECTED_ROWS = [
    {"name": "CloudTech Industries", "price": "$12,799.99"},
    {"name": "DataCore Enterprise", "price": "$11,999.99"},
    {"name": "TechPro Solutions", "price": "$12,499.99"},
]


def sha256(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as stream:
        for chunk in iter(lambda: stream.read(1024 * 1024), b""):
            digest.update(chunk)
    return digest.hexdigest()


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--output", required=True, type=Path)
    parser.add_argument("--score-out", required=True, type=Path)
    options = parser.parse_args()

    score = {
        "record_version": "0.1",
        "case_id": "theagentcompany-admin-get-best-vendor-quote-local",
        "dataset_task_id": "admin-get-best-vendor-quote",
        "scope": "single_task_local_adaptation",
        "status": "blocked",
        "official_benchmark_score": None,
        "checker": {
            "name": "score-theagentcompany-admin-get-best-vendor-quote.py",
            "revision": "local-0.2",
            "criteria": "exact CSV header and all vendors that satisfy the four thresholds stated in prompt.md, verified against the five source quote PDFs; prices retain the quoted formatting",
        },
        "checks": {},
        "reason": None,
    }

    if not options.output.is_file():
        score["reason"] = "output_artifact_missing"
    else:
        score["output_sha256"] = sha256(options.output)
        try:
            with options.output.open("r", encoding="utf-8-sig", newline="") as stream:
                reader = csv.DictReader(stream)
                headers = reader.fieldnames
                rows = list(reader)
        except (OSError, UnicodeError, csv.Error) as error:
            score["status"] = "failed"
            score["reason"] = "csv_parse_error"
            score["error_type"] = type(error).__name__
        else:
            score["checks"]["header"] = headers == ["name", "price"]
            score["checks"]["row_count"] = len(rows) == len(EXPECTED_ROWS)
            score["checks"]["rows_match"] = rows == EXPECTED_ROWS
            if headers is None:
                score["status"] = "failed"
                score["reason"] = "header_missing"
            elif headers != ["name", "price"] or rows != EXPECTED_ROWS:
                score["status"] = "failed"
                score["reason"] = "csv_content_mismatch"
            else:
                score["status"] = "passed"
                score["reason"] = "local_csv_content_check"

    options.score_out.parent.mkdir(parents=True, exist_ok=True)
    options.score_out.write_text(json.dumps(score, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(json.dumps(score, ensure_ascii=False, indent=2))
    return 0 if score["status"] == "passed" else 1 if score["status"] == "failed" else 2


if __name__ == "__main__":
    sys.exit(main())
