"""Aggregate exactly three official SpreadsheetBench instance scores for one task."""

from __future__ import annotations

import argparse
import json
from pathlib import Path
import sys


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--scores", required=True, nargs=3, type=Path,
                        help="Three single-instance score-raw.json paths from the official comparator wrapper")
    parser.add_argument("--task-id", required=True)
    parser.add_argument("--output", required=True, type=Path)
    options = parser.parse_args()

    records = [json.loads(path.read_text(encoding="utf-8")) for path in options.scores]
    records.sort(key=lambda record: record.get("test_case_index", -1))
    indices = [record.get("test_case_index") for record in records]
    if indices != [1, 2, 3]:
        parser.error(f"expected distinct test_case_index 1, 2, 3; got {indices}")
    if any(record.get("dataset_task_id") != options.task_id for record in records):
        parser.error("all score records must belong to --task-id")
    harnesses = {record.get("harness_id") for record in records}
    run_ids = [record.get("run_id") for record in records]
    if len(harnesses) != 1 or None in harnesses or "" in harnesses:
        parser.error("all instances must belong to the same identified Harness")
    if any(not isinstance(run_id, str) or not run_id for run_id in run_ids) or len(set(run_ids)) != 3:
        parser.error("all instances must have distinct archived run IDs")
    if any(record.get("scope") != "single_test_case_result" for record in records):
        parser.error("all inputs must be generated-task single_test_case_result records")
    if any(record.get("status") not in {"passed", "failed"} for record in records):
        parser.error("blocked or unknown per-instance result prevents task score aggregation")
    revisions = {record.get("evaluator", {}).get("revision") for record in records}
    hashes = {record.get("evaluator", {}).get("sha256") for record in records}
    if len(revisions) != 1 or None in revisions or len(hashes) != 1 or None in hashes:
        parser.error("all instances must use the same pinned evaluator revision and file hash")

    results = [int(record["status"] == "passed") for record in records]
    result = {
        "record_version": "1.0",
        "dataset": "SpreadsheetBench/sample_data_200",
        "dataset_task_id": options.task_id,
        "scope": "official_task_level_three_instance_aggregation",
        "evaluator": {"revision": next(iter(revisions)), "sha256": next(iter(hashes))},
        "test_case_results": results,
        "soft_restriction": sum(results) / 3,
        "hard_restriction": int(all(results)),
        "instance_score_refs": [str(path) for path in options.scores],
        "status": "scored",
        "ranking_note": "One task result; not a stable product ranking.",
    }
    options.output.parent.mkdir(parents=True, exist_ok=True)
    options.output.write_text(json.dumps(result, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(json.dumps(result, ensure_ascii=False, indent=2))
    return 0


if __name__ == "__main__":
    try:
        raise SystemExit(main())
    except (OSError, ValueError, KeyError, json.JSONDecodeError) as error:
        print(f"error: {error}", file=sys.stderr)
        raise SystemExit(2)
