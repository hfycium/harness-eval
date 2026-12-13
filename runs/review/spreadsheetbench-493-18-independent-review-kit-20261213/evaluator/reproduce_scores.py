#!/usr/bin/env python3
"""Recompute the pinned official SpreadsheetBench score for task 493-18.

This script is part of the independent review kit. It is NOT the official
comparator: it only imports the pinned official ``evaluation.py`` and calls its
``compare_workbooks()`` once per archived product artifact.

Two rules it follows strictly:

1. It never modifies the archived artifacts, the official comparator, or any
   historical score record. Everything it writes goes into ``--out``.
2. It does not read ``expected-results.json`` unless ``--compare`` is passed, so
   a reviewer's first run produces an independent result instead of a copy of
   the recorded one.

Exit codes
  0  all file hashes verified and (in compare mode) every instance matched
  1  environment / comparator / I/O error
  2  at least one kit file hash did not match manifest.json
  3  compare mode: at least one instance differs from expected-results.json
"""

from __future__ import annotations

import argparse
import hashlib
import importlib.util
import json
import platform
import sys
import traceback
from datetime import datetime, timezone
from pathlib import Path

PINNED_EVALUATOR_SHA256 = "772a743f71105aecfd5bd439d4dfe88a5ed4b82887d063eb2b1920c5216a41a8"
PINNED_EVALUATOR_REVISION = "e2758ac01c6c52efc746bf0d53b2fd01dbc42dd2"
MAX_CELL_DIFFS_REPORTED = 200


def sha256_file(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as stream:
        for chunk in iter(lambda: stream.read(1024 * 1024), b""):
            digest.update(chunk)
    return digest.hexdigest()


def load_official_module(evaluator_path: Path):
    spec = importlib.util.spec_from_file_location("sb49318_official_evaluation", evaluator_path)
    if spec is None or spec.loader is None:
        raise RuntimeError(f"cannot load official comparator from {evaluator_path}")
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    for name in ("compare_workbooks", "transform_value", "compare_cell_value", "generate_cell_names"):
        if not hasattr(module, name):
            raise RuntimeError(f"official comparator is missing {name}(); wrong file?")
    return module


def package_versions() -> dict:
    info = {"python": sys.version.split()[0], "platform": platform.platform()}
    for name in ("openpyxl", "numpy", "tqdm"):
        try:
            info[name] = __import__(name).__version__
        except Exception as exc:  # pragma: no cover - reported, not raised
            info[name] = f"unavailable: {exc.__class__.__name__}: {exc}"
    return info


def load_manifest(root: Path) -> dict | None:
    manifest_path = root / "manifest.json"
    if not manifest_path.is_file():
        return None
    return json.loads(manifest_path.read_text(encoding="utf-8"))


def check_hashes(root: Path, manifest: dict | None) -> dict:
    if not manifest:
        return {
            "status": "skipped",
            "reason": "manifest.json not present in root",
            "checked": 0,
            "mismatches": [],
        }
    mismatches = []
    checked = 0
    skipped_mutable = []
    items = list(manifest.get("materials", [])) + list(manifest.get("kit_files", []))
    seen = set()
    for item in items:
        rel = item["path"]
        if rel in seen:
            continue
        seen.add(rel)
        if item.get("kind") == "kit_form" or item.get("mutable"):
            # review-form.md is meant to be written in by the reviewer; its hash is
            # recorded at release time for reference only and is not enforced.
            skipped_mutable.append(rel)
            continue
        expected = item.get("sha256")
        target = root / rel
        checked += 1
        if not target.is_file():
            mismatches.append({"path": rel, "expected": expected, "actual": "MISSING"})
            continue
        if not expected:
            # manifest.json cannot hash itself; recorded as null on purpose
            continue
        actual = sha256_file(target)
        if actual != expected:
            mismatches.append({"path": rel, "expected": expected, "actual": actual})
    return {
        "status": "passed" if not mismatches else "failed",
        "checked": checked,
        "mismatches": mismatches,
        "not_hash_enforced": skipped_mutable,
        "note": "review-form.md 是复核者要填写的表，哈希只作发布时留档，填写后变化属正常，不计为不符。",
    }


def cell_diffs(module, answer_path: Path, output_path: Path, answer_position: str) -> dict:
    """Supplementary diagnostic only. It reuses the official value transform and
    comparison helpers, but the pass/fail decision always comes from
    compare_workbooks(). This exists because the official function discards its
    per-cell message and returns a bare boolean."""
    import openpyxl  # local import so a missing dependency fails as an env error

    wb_answer = openpyxl.load_workbook(filename=str(answer_path), data_only=True)
    wb_output = openpyxl.load_workbook(filename=str(output_path), data_only=True)
    diffs = []
    total_cells = 0
    truncated = False
    for sheet_cell_range in answer_position.split(","):
        if "!" in sheet_cell_range:
            sheet_name, cell_range = sheet_cell_range.split("!", 1)
            sheet_name = sheet_name.strip("'")
        else:
            sheet_name = wb_answer.sheetnames[0]
            cell_range = sheet_cell_range
        cell_range = cell_range.strip("'")
        names = module.generate_cell_names(cell_range)
        total_cells += len(names)
        if sheet_name not in wb_output:
            diffs.append({"range": f"{sheet_name}!{cell_range}", "issue": "worksheet not found in output"})
            continue
        ws_answer = wb_answer[sheet_name]
        ws_output = wb_output[sheet_name]
        for name in names:
            if not module.compare_cell_value(ws_answer[name].value, ws_output[name].value):
                if len(diffs) >= MAX_CELL_DIFFS_REPORTED:
                    truncated = True
                    break
                diffs.append(
                    {
                        "cell": f"{sheet_name}!{name}",
                        "answer": repr(ws_answer[name].value),
                        "output": repr(ws_output[name].value),
                    }
                )
    return {
        "cells_in_answer_position": total_cells,
        "cell_diff_count": len(diffs) if not truncated else f">={len(diffs)}",
        "cell_diffs_truncated": truncated,
        "cell_diffs": diffs,
    }


def _force_utf8_stdout() -> None:
    """Windows consoles default to a legacy code page; force UTF-8 so paths and
    product labels with non-ASCII characters stay readable in the captured log."""
    for stream in (sys.stdout, sys.stderr):
        reconfigure = getattr(stream, "reconfigure", None)
        if reconfigure is not None:
            try:
                reconfigure(encoding="utf-8", errors="replace")
            except Exception:
                pass


def main() -> int:
    _force_utf8_stdout()
    parser = argparse.ArgumentParser(description="Recompute pinned official SpreadsheetBench 493-18 scores.")
    parser.add_argument("--root", required=True, help="working copy root containing evaluator/, inputs/, outputs/, manifest.json")
    parser.add_argument("--out", required=True, help="path of the JSON result file to write")
    parser.add_argument("--compare", help="path to expected-results.json (enables comparison mode)")
    parser.add_argument("--verify-only", action="store_true", help="only hash-check the materials, do not run the comparator")
    parser.add_argument("--no-cell-diff", action="store_true", help="skip the supplementary per-cell diagnostic")
    args = parser.parse_args()

    root = Path(args.root).resolve()
    out_path = Path(args.out).resolve()
    started = datetime.now(timezone.utc)
    result = {
        "record_version": "1.0",
        "tool": "reproduce_scores.py",
        "generated_at": started.isoformat(),
        "root": str(root),
        "task": {
            "dataset": "SpreadsheetBench/sample_data_200",
            "dataset_task_id": "493-18",
            "evaluator_revision": PINNED_EVALUATOR_REVISION,
        },
        "environment": package_versions(),
        "mode": "verify_only" if args.verify_only else "recompute",
        "status": "ok",
        "errors": [],
        "warnings": [],
        "instances": [],
        "products": [],
    }

    try:
        evaluator_path = root / "evaluator" / "evaluation.py"
        if not evaluator_path.is_file():
            raise FileNotFoundError(f"official comparator not found: {evaluator_path}")
        evaluator_sha = sha256_file(evaluator_path)
        result["evaluator"] = {
            "path": str(evaluator_path),
            "sha256": evaluator_sha,
            "pinned_sha256": PINNED_EVALUATOR_SHA256,
            "pinned_match": evaluator_sha == PINNED_EVALUATOR_SHA256,
            "revision": PINNED_EVALUATOR_REVISION,
        }
        if evaluator_sha != PINNED_EVALUATOR_SHA256:
            result["warnings"].append(
                "evaluator sha256 does not match the pinned revision; results are not comparable to historical scores"
            )

        manifest = load_manifest(root)
        result["hash_check"] = check_hashes(root, manifest)

        if args.verify_only:
            result["status"] = "ok" if result["hash_check"]["status"] in ("passed", "skipped") else "hash_mismatch"
        else:
            module = load_official_module(evaluator_path)
            cases = {}
            for instance in (1, 2, 3):
                case_path = root / "inputs" / "cases" / f"tc{instance}.json"
                case = json.loads(case_path.read_text(encoding="utf-8"))
                cases[instance] = case

            instruction_types = {c["instruction_type"] for c in cases.values()}
            answer_positions = {c["answer_position"] for c in cases.values()}
            if len(instruction_types) != 1 or len(answer_positions) != 1:
                result["warnings"].append(
                    f"case files disagree on instruction_type/answer_position: {instruction_types} / {answer_positions}"
                )

            manifest_index = {}
            for item in (manifest or {}).get("materials", []):
                manifest_index[item["path"]] = item

            product_dirs = sorted(p.name for p in (root / "outputs").iterdir() if p.is_dir())
            if not product_dirs:
                raise RuntimeError("no product directories found under outputs/")

            for product_id in product_dirs:
                product_results = []
                for instance in (1, 2, 3):
                    rel_output = f"outputs/{product_id}/493-18_{instance}_output.xlsx"
                    output_path = root / rel_output
                    answer_path = root / "evaluator" / "reference-answers" / f"{instance}_493-18_answer.xlsx"
                    entry = {
                        "product_id": product_id,
                        "instance": instance,
                        "output": rel_output,
                    }
                    meta = manifest_index.get(rel_output, {})
                    entry["run_id"] = meta.get("run_id")
                    if not output_path.is_file():
                        entry.update(
                            {
                                "official_passed": None,
                                "status": "missing_output",
                                "note": "artifact file is absent from the kit copy",
                            }
                        )
                        result["instances"].append(entry)
                        product_results.append(None)
                        continue
                    if not answer_path.is_file():
                        raise FileNotFoundError(f"reference answer not found: {answer_path}")

                    output_sha = sha256_file(output_path)
                    answer_sha = sha256_file(answer_path)
                    entry["output_sha256"] = output_sha
                    entry["answer_sha256"] = answer_sha
                    entry["artifact_sha256_matches_manifest"] = (
                        None if not meta else output_sha == meta.get("sha256")
                    )

                    passed, detail = module.compare_workbooks(
                        str(answer_path),
                        str(output_path),
                        cases[instance]["instruction_type"],
                        cases[instance]["answer_position"],
                    )
                    entry["official_passed"] = bool(passed)
                    entry["official_detail"] = detail
                    entry["official_note"] = (
                        "compare_workbooks() returns a bare boolean; the official message list is discarded "
                        "inside the pinned revision, so detail is normally empty."
                    )
                    if not args.no_cell_diff:
                        entry["supplementary_cell_diff"] = cell_diffs(
                            module, answer_path, output_path, cases[instance]["answer_position"]
                        )
                    entry["status"] = "ok"
                    result["instances"].append(entry)
                    product_results.append(1 if passed else 0)

                if any(item is not None for item in product_results):
                    numeric = [item if item is not None else 0 for item in product_results]
                    result["products"].append(
                        {
                            "product_id": product_id,
                            "official_raw_results": numeric,
                            "soft": round(sum(numeric) / 3, 6),
                            "hard": 1 if all(numeric) else 0,
                            "complete": all(item is not None for item in product_results),
                        }
                    )

            if args.compare:
                expected_path = Path(args.compare).resolve()
                expected = json.loads(expected_path.read_text(encoding="utf-8"))
                expected_sha = sha256_file(expected_path)
                expected_map = {
                    (item["product_id"], item["instance"]): item for item in expected.get("instances", [])
                }
                comparisons = []
                mismatch = False
                for entry in result["instances"]:
                    key = (entry["product_id"], entry["instance"])
                    want = expected_map.get(key)
                    actual = entry.get("official_passed")
                    same = bool(want is not None and want.get("official_result_bool") == actual)
                    if not same:
                        mismatch = True
                    comparisons.append(
                        {
                            "product_id": entry["product_id"],
                            "instance": entry["instance"],
                            "expected": None if want is None else want.get("official_result"),
                            "actual": "passed" if actual else ("failed" if actual is False else "unknown"),
                            "match": same,
                            "artifact_sha256_expected": None if want is None else want.get("artifact_sha256"),
                            "artifact_sha256_actual": entry.get("output_sha256"),
                        }
                    )
                result["comparison"] = {
                    "expected_file": str(expected_path),
                    "expected_file_sha256": expected_sha,
                    "per_instance": comparisons,
                    "all_instances_match": not mismatch,
                    "note": (
                        "This compares the recomputed official result only. The report-level adjustment "
                        "(doubao-work tc3 counted 0) is a human reporting decision and is not produced by "
                        "the comparator; see expected-results.json products[].report_note."
                    ),
                }
                if mismatch:
                    result["status"] = "compare_mismatch"
                elif result["status"] == "ok" and result["hash_check"]["status"] == "failed":
                    result["status"] = "hash_mismatch"
            elif result["hash_check"]["status"] == "failed":
                result["status"] = "hash_mismatch"

    except Exception as exc:  # noqa: BLE001 - full detail must reach the log
        result["status"] = "error"
        result["errors"].append(
            {
                "type": exc.__class__.__name__,
                "message": str(exc),
                "traceback": traceback.format_exc(),
            }
        )

    result["finished_at"] = datetime.now(timezone.utc).isoformat()

    out_path.parent.mkdir(parents=True, exist_ok=True)
    out_path.write_text(json.dumps(result, ensure_ascii=False, indent=2), encoding="utf-8")

    # ---- console report (mirrors the JSON so a human can read it on screen) ----
    print("=" * 78)
    print("SpreadsheetBench 493-18 independent recompute")
    print(f"root       : {root}")
    print(f"python     : {result['environment'].get('python')}  openpyxl={result['environment'].get('openpyxl')}")
    print(f"evaluator  : {result.get('evaluator', {}).get('sha256', 'n/a')}")
    print(f"pinned ok  : {result.get('evaluator', {}).get('pinned_match')}")
    print(f"hash check : {result.get('hash_check', {}).get('status')} "
          f"({result.get('hash_check', {}).get('checked')} files, "
          f"{len(result.get('hash_check', {}).get('mismatches', []))} mismatches)")
    print("-" * 78)
    if result["instances"]:
        print(f"{'product':22s} {'tc':3s} {'official':9s} {'diff':>6s}  run_id")
        for entry in result["instances"]:
            diff = entry.get("supplementary_cell_diff", {}).get("cell_diff_count", "-")
            verdict = {True: "passed", False: "failed", None: "missing"}[entry.get("official_passed")]
            print(f"{entry['product_id']:22s} {entry['instance']:<3d} {verdict:9s} {str(diff):>6s}  {entry.get('run_id')}")
        print("-" * 78)
    for product in result["products"]:
        print(f"{product['product_id']:22s} raw={product['official_raw_results']} "
              f"soft={product['soft']} hard={product['hard']}")
    if "comparison" in result:
        print("-" * 78)
        for row in result["comparison"]["per_instance"]:
            flag = "MATCH  " if row["match"] else "MISMATCH"
            print(f"{flag} {row['product_id']:22s} tc{row['instance']} expected={row['expected']} actual={row['actual']}")
        print(f"all instances match expected: {result['comparison']['all_instances_match']}")
    print("-" * 78)
    print(f"status     : {result['status']}")
    for warning in result["warnings"]:
        print(f"warning    : {warning}")
    for error in result["errors"]:
        print(f"ERROR      : {error['type']}: {error['message']}")
    print(f"result json: {out_path}")
    print("=" * 78)

    if result["status"] == "ok":
        return 0
    if result["status"] == "hash_mismatch":
        return 2
    if result["status"] == "compare_mismatch":
        return 3
    return 1


if __name__ == "__main__":
    sys.exit(main())
