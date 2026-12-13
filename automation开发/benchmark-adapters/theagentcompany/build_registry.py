"""Build a static task registry from a fixed TheAgentCompany checkout.

This records source metadata only. It does not start Docker, run products, or
claim runtime admission or benchmark scores.
"""
from __future__ import annotations

import argparse
import hashlib
import json
import re
from datetime import datetime, timezone
from pathlib import Path

REVISION = "98b68ef82a47690c316f42fddb05baafaab56851"
BENCHMARK_VERSION = "1.0.0"


def digest(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest()


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--source-root", type=Path, required=True,
                        help="Root of the fixed TheAgentCompany source checkout")
    parser.add_argument("--output", type=Path, required=True,
                        help="Output directory for task records and inventory.json")
    parser.add_argument("--expected-count", type=int, default=175)
    args = parser.parse_args()
    tasks_root = args.source_root / "workspaces" / "tasks"
    readme = args.source_root / "workspaces" / "README.md"
    if not tasks_root.is_dir() or not readme.is_file():
        parser.error("source-root must contain workspaces/tasks and workspaces/README.md")

    image_map = {}
    for line in readme.read_text(encoding="utf-8").splitlines():
        match = re.search(r"ghcr\.io/theagentcompany/([a-z0-9-]+-image):([\w.-]+)", line)
        if match:
            image_map[match.group(1).removesuffix("-image")] = f"ghcr.io/theagentcompany/{match.group(1)}:{match.group(2)}"

    records = []
    record_root = args.output / "tasks"
    record_root.mkdir(parents=True, exist_ok=True)
    for task_dir in sorted((p for p in tasks_root.iterdir() if p.is_dir()), key=lambda p: p.name):
        files = {name: task_dir / name for name in
                 ("task.md", "dependencies.yml", "Dockerfile", "evaluator.py", "checkpoints.md")}
        if not files["task.md"].is_file():
            continue
        task_text = files["task.md"].read_text(encoding="utf-8", errors="replace")
        dependencies = files["dependencies.yml"].read_text(encoding="utf-8", errors="replace").splitlines() if files["dependencies.yml"].is_file() else None
        checkpoints = files["checkpoints.md"].read_text(encoding="utf-8", errors="replace") if files["checkpoints.md"].is_file() else None
        prefix = task_dir.name.split("-", 1)[0]
        service_names = [line.strip()[2:].strip() for line in (dependencies or []) if line.strip().startswith("- ")]
        record = {
            "benchmark_id": "theagentcompany",
            "benchmark_version": BENCHMARK_VERSION,
            "source_commit": REVISION,
            "task_id": task_dir.name,
            "is_example_image": task_dir.name == "example",
            "included_in_official_task_score": task_dir.name != "example",
            "task_category_prefix": prefix,
            "source_paths": {key: f"workspaces/tasks/{task_dir.name}/{key}" for key, path in files.items() if path.is_file()},
            "source_sha256": {key: digest(path) for key, path in files.items() if path.is_file()},
            "task_instruction": task_text,
            "task_image": {"reference": image_map.get(task_dir.name), "digest": None, "digest_status": "unknown"},
            "dependencies": {"declared_services": service_names, "raw_dependencies": dependencies},
            "expected_artifacts": "review_task_and_evaluator",
            "official_evaluator": {"path": f"workspaces/tasks/{task_dir.name}/evaluator.py" if files["evaluator.py"].is_file() else None,
                                   "sha256": digest(files["evaluator.py"]) if files["evaluator.py"].is_file() else None,
                                   "runtime_entrypoint": "/utils/eval.py", "scoring_details": "requires_static_review"},
            "checkpoint_document": checkpoints,
            "harness_requirements": "requires_static_review",
            "adaptations": [],
            "static_status": "source_indexed_review_pending",
            "runtime_status": "unvalidated",
            "evidence_refs": [],
        }
        (record_root / f"{task_dir.name}.json").write_text(json.dumps(record, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
        records.append(record)

    official_tasks = [r for r in records if r["included_in_official_task_score"]]
    summary = {
        "benchmark_id": "theagentcompany", "benchmark_version": BENCHMARK_VERSION,
        "source_commit": REVISION, "generated_at": datetime.now(timezone.utc).isoformat(),
        "source_image_directory_count": len(records), "expected_image_directory_count": args.expected_count,
        "official_evaluation_task_count": len(official_tasks), "example_image_count": len(records) - len(official_tasks),
        "count_matches_expected": len(records) == args.expected_count,
        "image_digest_verification": "not_performed",
        "product_runtime_tests": "not_performed",
        "task_records": [{"task_id": r["task_id"], "category_prefix": r["task_category_prefix"],
                           "image": r["task_image"]["reference"], "dependencies": r["dependencies"]["declared_services"],
                           "review_status": r["static_status"], "runtime_status": r["runtime_status"]} for r in records],
    }
    (args.output / "inventory.json").write_text(json.dumps(summary, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(json.dumps({"source_image_directory_count": len(records), "official_evaluation_task_count": len(official_tasks),
                      "example_image_count": len(records) - len(official_tasks), "expected_image_directory_count": args.expected_count,
                      "count_matches_expected": summary["count_matches_expected"],
                      "output": str(args.output.resolve())}, ensure_ascii=False, indent=2))
    return 0 if summary["count_matches_expected"] else 1


if __name__ == "__main__":
    raise SystemExit(main())
