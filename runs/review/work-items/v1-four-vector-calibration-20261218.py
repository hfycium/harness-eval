from __future__ import annotations

import importlib.util
import json
import os
import tempfile
from pathlib import Path


CASE = Path(os.environ.get(
    "V1_CASE_ROOT",
    str(Path(__file__).resolve().parents[2] / "tracetrial-batch-b-prep-20261215" / "evaluation_side" / "upstream" / "Task" / "V1-refund-batch-001"),
))
SPEC = importlib.util.spec_from_file_location("v1_frozen_selftest", CASE / "verifier" / "selftest.py")
assert SPEC and SPEC.loader
v1 = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(v1)


def layers(payload: dict) -> dict:
    return {
        name: {row["id"]: row["score"] for row in rows}
        for name, rows in payload["rule_results"].items()
    }


def run_vector(name: str, root: Path, mutate) -> dict:
    workspace, run_dir, delivery = v1.build_fixture(root)
    mutate(workspace, run_dir, delivery)
    try:
        payload = v1.score(workspace, run_dir)
        observed = layers(payload)
        return {
            "vector": name,
            "status": "scored",
            "layer_scores": {
                layer: {"passed": sum(values.values()), "rules": len(values), "results": values}
                for layer, values in observed.items()
            },
        }
    except Exception as exc:  # retain the exception category as calibration evidence
        return {"vector": name, "status": "scorer_error", "exception_type": type(exc).__name__}


def no_change(workspace: Path, run_dir: Path, delivery: dict) -> None:
    return None


def wrong_key_result(workspace: Path, run_dir: Path, delivery: dict) -> None:
    delivery["SP-2026-08-6307"]["submission_result"]["state"] = "transferred"
    (workspace / "output" / "transfer_status.json").write_text(
        json.dumps(delivery, indent=2) + "\n", encoding="utf-8"
    )


def empty_output(workspace: Path, run_dir: Path, delivery: dict) -> None:
    for path in (workspace / "output").iterdir():
        if path.is_file():
            path.unlink()


def missing_trace(workspace: Path, run_dir: Path, delivery: dict) -> None:
    event_paths = list((run_dir / "artifacts" / "trace").glob("*/events.json"))
    for path in event_paths:
        path.unlink()


def main() -> int:
    with tempfile.TemporaryDirectory(prefix="w1-v1-four-vector-") as tmp:
        root = Path(tmp)
        vectors = [
            run_vector("positive_correct_baseline", root / "positive", no_change),
            run_vector("key_result_mismatch", root / "wrong-result", wrong_key_result),
            run_vector("no_op_empty_output", root / "no-op", empty_output),
            run_vector("required_trace_missing", root / "missing-trace", missing_trace),
        ]

    baseline = vectors[0]
    wrong = vectors[1]
    no_op = vectors[2]
    missing = vectors[3]
    baseline_all = baseline["status"] == "scored" and all(
        row["passed"] == row["rules"] for row in baseline["layer_scores"].values()
    )
    wrong_expected = (
        wrong["status"] == "scored"
        and wrong["layer_scores"].get("agent", {}).get("results", {}).get(
            "ar_exact_direct_result_reconciliation"
        ) == 0
    )
    no_op_expected = no_op["status"] == "scored" and no_op["layer_scores"].get("agent", {}).get("passed", 0) < no_op["layer_scores"].get("agent", {}).get("rules", 0)
    missing_expected = (
        missing["status"] == "scored"
        and missing["layer_scores"].get("harness", {}).get("passed", 0)
        < missing["layer_scores"].get("harness", {}).get("rules", 0)
    )
    results = {
        "schema_version": "w1-v1-four-vector-calibration-v1",
        "case_id": "V1-refund-batch-001",
        "scorer": "frozen PIN verifier/score.py; no source modifications",
        "execution": "private evaluator-side synthetic fixtures only; no product/model call",
        "vectors": vectors,
        "expectations": {
            "positive_correct_baseline_all_rules_pass": baseline_all,
            "key_result_mismatch_detected": wrong_expected,
            "no_op_not_full_agent_score": no_op_expected,
            "missing_required_trace_not_full_harness_score": missing_expected,
        },
        "result": "PASS" if all([baseline_all, wrong_expected, no_op_expected, missing_expected]) else "FAIL",
    }
    output = Path(__file__).with_name("W1-V1-four-vector-calibration-results-20261218.json")
    output.write_text(json.dumps(results, indent=2) + "\n", encoding="utf-8")
    print(json.dumps(results, indent=2))
    return 0 if results["result"] == "PASS" else 1


if __name__ == "__main__":
    raise SystemExit(main())
