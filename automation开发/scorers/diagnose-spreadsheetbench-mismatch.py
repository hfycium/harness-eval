"""Explain a SpreadsheetBench single-instance failure cell by cell.

The pinned official comparator (evaluation/evaluation.py) returns only a boolean
plus an empty message: `compare_workbooks()` discards the per-range message that
`cell_level_compare()` produces. This script keeps the official decision, then
re-enumerates the mismatch using the official module's own `transform_value`,
`compare_cell_value` and `generate_cell_names` so the differences can be quoted
per sheet and cell.

It does not judge why the product produced that workbook. It only separates:
  * no artifact / wrong file shape (execution or collection problem), from
  * artifact present but values differ (answer problem),
  * and, when a target cell is empty in the product but holds a formula in the
    same file read with data_only=False, records "formula_without_cached_value"
    as an artifact-level observation.
"""
from __future__ import annotations

import argparse
import hashlib
import importlib.util
import json
from pathlib import Path

import openpyxl

MAX_LISTED = 40


def sha256(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as stream:
        for chunk in iter(lambda: stream.read(1024 * 1024), b""):
            digest.update(chunk)
    return digest.hexdigest()


def load_official(evaluator: Path):
    spec = importlib.util.spec_from_file_location("spreadsheetbench_official_evaluation", evaluator)
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


def split_positions(answer_position: str) -> list[tuple[str, str]]:
    pairs = []
    for item in answer_position.split(","):
        item = item.strip()
        if "!" in item:
            sheet, cell_range = item.split("!", 1)
            sheet = sheet.strip().lstrip("'").rstrip("'")
            cell_range = cell_range.strip().lstrip("'").rstrip("'")
        else:
            sheet, cell_range = None, item.strip().lstrip("'").rstrip("'")
        pairs.append((sheet, cell_range))
    return pairs


def friendly(value) -> str:
    if isinstance(value, str) and len(value) > 60:
        return value[:57] + "..."
    return repr(value)


def diagnose(module, case: dict, answer: Path, output: Path) -> dict:
    official_pass, official_detail = module.compare_workbooks(
        str(answer), str(output), case["instruction_type"], case["answer_position"])
    result = {
        "official_decision": {"passed": bool(official_pass), "detail": official_detail,
                              "note": "compare_workbooks() drops the per-range message; detail is normally empty"},
        "artifact_present": output.is_file(), "sections": [], "summary": {}}
    if not output.is_file():
        result["summary"] = {"verdict": "no_artifact", "mismatched_cells": None}
        return result

    try:
        wb_gt = openpyxl.load_workbook(filename=str(answer), data_only=True)
        wb_proc = openpyxl.load_workbook(filename=str(output), data_only=True)
        wb_proc_formula = openpyxl.load_workbook(filename=str(output), data_only=False)
    except Exception as exc:  # noqa: BLE001
        result["summary"] = {"verdict": "unreadable_artifact", "error": f"{type(exc).__name__}: {exc}"}
        return result

    result["sheets"] = {"answer": wb_gt.sheetnames, "product": wb_proc.sheetnames,
                        "missing_in_product": [s for s in wb_gt.sheetnames if s not in wb_proc.sheetnames],
                        "extra_in_product": [s for s in wb_proc.sheetnames if s not in wb_gt.sheetnames]}

    total_cells = 0
    mismatch_total = 0
    formula_gaps = 0
    for sheet_name, cell_range in split_positions(case["answer_position"]):
        target_sheet = sheet_name or wb_gt.sheetnames[0]
        section = {"sheet": target_sheet, "range": cell_range}
        if target_sheet not in wb_proc.sheetnames:
            section.update({"sheet_missing": True, "mismatches": [], "official_message": "worksheet not found"})
            # The official comparator scores a missing sheet as a failed range.
            section["official_range_pass"] = False
            result["sections"].append(section)
            mismatch_total += 1
            continue
        ws_gt, ws_proc = wb_gt[target_sheet], wb_proc[target_sheet]
        ws_proc_formula = wb_proc_formula[target_sheet] if target_sheet in wb_proc_formula.sheetnames else None
        # Official helper: first mismatch message for this range.
        range_pass, range_msg = module.cell_level_compare(wb_gt, wb_proc, target_sheet, cell_range)
        section.update({"official_range_pass": bool(range_pass), "official_message": range_msg})

        mismatches = []
        for cell_name in module.generate_cell_names(cell_range):
            total_cells += 1
            gt_cell, proc_cell = ws_gt[cell_name], ws_proc[cell_name]
            if module.compare_cell_value(gt_cell.value, proc_cell.value):
                continue
            entry = {"cell": cell_name,
                     "answer_value": friendly(gt_cell.value),
                     "product_value": friendly(proc_cell.value),
                     "answer_type": type(gt_cell.value).__name__,
                     "product_type": type(proc_cell.value).__name__}
            if proc_cell.value in (None, "") and ws_proc_formula is not None:
                raw = ws_proc_formula[cell_name].value
                if isinstance(raw, str) and raw.startswith("="):
                    entry["product_formula_without_cached_value"] = raw[:80]
                    formula_gaps += 1
            mismatches.append(entry)
        mismatch_total += len(mismatches)
        section["mismatch_count"] = len(mismatches)
        section["mismatches"] = mismatches[:MAX_LISTED]
        if len(mismatches) > MAX_LISTED:
            section["mismatches_truncated"] = len(mismatches) - MAX_LISTED
        result["sections"].append(section)

    result["summary"] = {
        "cells_checked": total_cells, "mismatched_cells": mismatch_total,
        "formula_without_cached_value": formula_gaps,
        "verdict": ("answer_values_differ" if mismatch_total else
                    ("official_failed_without_cell_difference" if not official_pass else "passed"))}
    return result


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--case", required=True, type=Path)
    parser.add_argument("--answer", required=True, type=Path)
    parser.add_argument("--output", required=True, type=Path, help="Product workbook recovered from the run")
    parser.add_argument("--input", type=Path, help="Run input workbook, for the unchanged-vs-input check")
    parser.add_argument("--evaluator", required=True, type=Path)
    parser.add_argument("--run-id")
    parser.add_argument("--out", required=True, type=Path)
    options = parser.parse_args()

    case = json.loads(options.case.read_text(encoding="utf-8"))
    module = load_official(options.evaluator)
    record = {"record_version": "0.1",
              "kind": "diagnostic_not_official_score",
              "case_id": case.get("case_id"), "dataset_task_id": case.get("dataset_task_id"),
              "test_case_index": case.get("test_case_index"), "run_id": options.run_id,
              "answer_position": case.get("answer_position"),
              "answer": {"sha256": sha256(options.answer)},
              "output": {"path": str(options.output), "sha256": sha256(options.output) if options.output.is_file() else None},
              "evaluator": {"sha256": sha256(options.evaluator),
                            "note": "official comparator module was imported and used for every comparison below"}}
    if options.input and options.input.is_file():
        record["input"] = {"sha256": sha256(options.input)}
        if options.output.is_file():
            record["output"]["sha256_equals_input"] = record["input"]["sha256"] == record["output"]["sha256"]

    record.update(diagnose(module, case, options.answer, options.output))
    options.out.parent.mkdir(parents=True, exist_ok=True)
    options.out.write_text(json.dumps(record, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    summary = dict(record["summary"]); summary.update({"case_id": record["case_id"], "tc": record["test_case_index"]})
    print(json.dumps(summary, ensure_ascii=False))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
