"""Generate isolated, one-input Runner cases from the official SpreadsheetBench layout."""

from __future__ import annotations

import argparse
import hashlib
import json
import os
from pathlib import Path
import re
import shutil
import tempfile


SOURCE_REVISION = "e2758ac01c6c52efc746bf0d53b2fd01dbc42dd2"


def sha256(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as stream:
        for chunk in iter(lambda: stream.read(1024 * 1024), b""):
            digest.update(chunk)
    return digest.hexdigest()


def safe_file(root: Path, candidate: Path, label: str) -> Path:
    resolved = candidate.resolve(strict=True)
    if not resolved.is_relative_to(root):
        raise ValueError(f"{label} escapes source root: {candidate}")
    if not resolved.is_file():
        raise ValueError(f"{label} is not a file: {candidate}")
    return resolved


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--source-root", required=True, type=Path,
                        help="Extracted sample_data_200 directory")
    parser.add_argument("--output-cases", required=True, type=Path,
                        help="New, empty directory for generated Runner cases")
    parser.add_argument("--oracle-index", required=True, type=Path,
                        help="Evaluator-only answer index, outside generated cases")
    parser.add_argument("--source-archive", type=Path,
                        help="Optional pinned source archive to hash into the output index")
    parser.add_argument("--exclude-invalid-tasks", action="store_true",
                        help="Exclude source tasks with blank metadata or missing workbook pairs and list them in the evaluator index")
    parser.add_argument("--source-revision", default=SOURCE_REVISION)
    options = parser.parse_args()

    root = options.source_root.resolve(strict=True)
    if not root.is_dir():
        parser.error("--source-root must be a directory")
    dataset_path = safe_file(root, root / "dataset.json", "dataset metadata")
    dataset = json.loads(dataset_path.read_text(encoding="utf-8"))
    if not isinstance(dataset, list) or not dataset:
        parser.error("dataset.json must contain a non-empty task list")

    output = options.output_cases.resolve()
    oracle_index = options.oracle_index.resolve()
    project_root = Path(__file__).resolve().parents[2]
    try:
        source_project_relative = root.relative_to(project_root).as_posix()
    except ValueError:
        parser.error("--source-root must be inside the HarnessEval repository so Runner can stage inputs")
    try:
        output_project_relative = output.relative_to(project_root).as_posix()
    except ValueError:
        parser.error("--output-cases must be inside the HarnessEval repository")
    if output == root or output.is_relative_to(root) or root.is_relative_to(output):
        parser.error("--output-cases must be outside the source data directory")
    if oracle_index == root or oracle_index.is_relative_to(root) or root.is_relative_to(oracle_index):
        parser.error("--oracle-index must be outside the source data directory")
    if oracle_index.is_relative_to(output) or output.is_relative_to(oracle_index.parent):
        parser.error("--oracle-index must be outside the generated cases directory")
    if output.exists() and any(output.iterdir()):
        parser.error("--output-cases must not exist or must be empty")
    if oracle_index.exists():
        parser.error("--oracle-index already exists; choose a new path")

    seen_ids: set[str] = set()
    tasks: list[dict] = []
    excluded_tasks: list[dict] = []
    for row in dataset:
        if not isinstance(row, dict):
            parser.error("each dataset.json entry must be an object")
        task_id = str(row.get("id", ""))
        if not re.fullmatch(r"[A-Za-z0-9_-]+", task_id) or task_id in seen_ids:
            parser.error(f"invalid or duplicate task id: {task_id!r}")
        seen_ids.add(task_id)
        problems = [f"missing_or_blank_{field}" for field in ("instruction", "instruction_type", "answer_position")
                    if not isinstance(row.get(field), str) or not row[field].strip()]
        instances = []
        if not problems:
            for index in range(1, 4):
                base = root / "spreadsheet" / task_id
                try:
                    input_path = safe_file(root, base / f"{index}_{task_id}_input.xlsx", f"task {task_id} input {index}")
                    answer_path = safe_file(root, base / f"{index}_{task_id}_answer.xlsx", f"task {task_id} answer {index}")
                except (OSError, ValueError) as error:
                    problems.append(f"invalid_instance_{index}:{error}")
                else:
                    instances.append({"index": index, "input": input_path, "answer": answer_path})
        if problems:
            if not options.exclude_invalid_tasks:
                parser.error(f"task {task_id} is invalid: {'; '.join(problems)}")
            excluded_tasks.append({"dataset_task_id": task_id, "status": "excluded_invalid_source", "reasons": problems})
            continue
        tasks.append({"row": row, "id": task_id, "instances": instances})
    if not tasks:
        parser.error("no valid tasks remain after source validation")

    options.output_cases.parent.mkdir(parents=True, exist_ok=True)
    staging = Path(tempfile.mkdtemp(prefix="spreadsheetbench-cases-", dir=options.output_cases.parent))
    oracle_entries = []
    try:
        for task in tasks:
            row = task["row"]
            for instance in task["instances"]:
                index = instance["index"]
                case_id = f"spreadsheetbench-{task['id']}-tc{index}"
                case_dir = staging / case_id
                case_dir.mkdir()
                input_name = f"{index}_{task['id']}_input.xlsx"
                prompt = (
                    f"{row['instruction'].strip()}\n\n"
                    f"请使用随任务提供的工作簿，按原任务要求完成修改。目标答案位置为：{row['answer_position']}。\n"
                    f"将完成后的工作簿另存为 `outputs/{task['id']}_{index}_output.xlsx`，不要覆盖输入文件。\n"
                    "完成后简要说明产物路径。"
                )
                (case_dir / "prompt.md").write_text(prompt + "\n", encoding="utf-8")
                case = {
                    "case_id": case_id,
                    "case_version": "1.0",
                    "dataset": "SpreadsheetBench/sample_data_200",
                    "dataset_task_id": task["id"],
                    "test_case_index": index,
                    "source_revision": options.source_revision,
                    "instruction_type": row["instruction_type"],
                    "answer_position": row["answer_position"],
                    "prompt_source": f"{output_project_relative}/{case_id}/prompt.md",
                    "input_source": f"{source_project_relative}/spreadsheet/{task['id']}/{input_name}",
                    "input_destination": f"inputs/{input_name}",
                    "source_input_sha256": sha256(instance["input"]),
                    "expected_artifacts": [f"outputs/{task['id']}_{index}_output.xlsx"],
                    "oracle": {
                        "type": "spreadsheetbench-official",
                        "status": "evaluator_only",
                    },
                    "limits": {"timeout_seconds": 900, "budget": None},
                }
                (case_dir / "case.json").write_text(json.dumps(case, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
                oracle_entries.append({
                    "case_id": case_id,
                    "dataset_task_id": task["id"],
                    "test_case_index": index,
                    "answer_path": str(instance["answer"]),
                    "answer_sha256": sha256(instance["answer"]),
                })
        if options.output_cases.exists():
            options.output_cases.rmdir()
        staging.rename(options.output_cases)
    except Exception:
        shutil.rmtree(staging, ignore_errors=True)
        raise

    index_doc = {
        "record_version": "1.0",
        "dataset": "SpreadsheetBench/sample_data_200",
        "source_revision": options.source_revision,
        "source_archive_sha256": sha256(options.source_archive.resolve(strict=True)) if options.source_archive else None,
        "dataset_metadata_sha256": sha256(dataset_path),
        "source_task_count": len(dataset),
        "task_count": len(tasks),
        "instance_count": len(oracle_entries),
        "excluded_task_count": len(excluded_tasks),
        "excluded_tasks": excluded_tasks,
        "entries": oracle_entries,
    }
    oracle_index.parent.mkdir(parents=True, exist_ok=True)
    oracle_index.write_text(json.dumps(index_doc, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(json.dumps({"source_task_count": len(dataset), "task_count": len(tasks),
                      "instance_count": len(oracle_entries), "excluded_task_count": len(excluded_tasks),
                      "excluded_tasks": excluded_tasks,
                      "output_cases": str(options.output_cases), "oracle_index": str(oracle_index)}, ensure_ascii=False, indent=2))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
