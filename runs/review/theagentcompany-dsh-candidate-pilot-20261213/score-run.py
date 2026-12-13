from __future__ import annotations

import argparse
import hashlib
import importlib.util
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[3]
BATCH = Path(__file__).resolve().parent
ALLOWLIST = json.loads((BATCH / "dsh-pilot-allowlist-v1.json").read_text(encoding="utf-8"))


def sha256(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest()


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--task", required=True)
    parser.add_argument("--run-dir", required=True)
    args = parser.parse_args()

    entry = next((x for x in ALLOWLIST["execution_matrix"] if x["task_id"] == args.task), None)
    if entry is None:
        raise SystemExit("task is not in the frozen allowlist")
    run_dir = Path(args.run_dir)
    if not run_dir.is_absolute():
        run_dir = ROOT / run_dir
    run = json.loads((run_dir / "run.json").read_text(encoding="utf-8"))
    trace = json.loads((run_dir / "trace.json").read_text(encoding="utf-8"))
    preflight_path = BATCH / "preflights" / run["isolation"]["preflight_ref"] / "run.json"
    preflight = json.loads(preflight_path.read_text(encoding="utf-8"))
    events = [json.loads(line) for line in (run_dir / "events.jsonl").read_text(encoding="utf-8").splitlines() if line.strip()]
    if run["run_id"] != run_dir.name or run["task"]["task_id"] != args.task:
        raise SystemExit("run_id/task mismatch")
    if run["execution"]["status"] != "completed" or run["task"]["case_sha256"] != entry["runner_case_sha256"]:
        raise SystemExit("run status or runner-case hash mismatch")
    if run["task"]["prompt_sha256"] != entry["prompt"]["sha256"]:
        raise SystemExit("prompt hash mismatch")
    actual_inputs = {x["path"]: x["sha256"] for x in run["task"]["inputs"]}
    expected_inputs = {x["path"]: x["sha256"] for x in entry["inputs"]}
    if actual_inputs != expected_inputs:
        raise SystemExit("input hash mismatch")
    if trace["isolation"].get("preflight_ref") != run["isolation"].get("preflight_ref"):
        raise SystemExit("isolation preflight reference mismatch")
    evaluator_visibility = trace["isolation"].get("evaluator_material_inside_container")
    if evaluator_visibility is not None and not evaluator_visibility.lower().startswith("none"):
        raise SystemExit("evaluation material exposure recorded")
    artifacts = []
    for artifact in run.get("artifacts", []):
        if artifact.get("collection_status") != "collected":
            raise SystemExit("artifact not collected")
        evidence = run_dir / artifact["evidence_path"]
        actual = sha256(evidence)
        if actual != artifact["sha256"]:
            raise SystemExit("artifact hash mismatch")
        artifacts.append({"path": artifact["path"], "sha256": actual, "size_bytes": evidence.stat().st_size})
    if not artifacts:
        raise SystemExit("no collected artifact")

    scorer = ROOT / entry["scorer_path"]
    answer = ROOT / "runs/review/admission-closure-20261212/eval-side" / args.task / "answer-manifest.json"
    if sha256(scorer) != entry["scorer_sha256"]:
        raise SystemExit("scorer hash mismatch")
    if sha256(answer) != entry["answer_manifest_sha256"]:
        raise SystemExit("answer manifest hash mismatch")
    sys.path.insert(0, str(scorer.parent))
    spec = importlib.util.spec_from_file_location("frozen_scorer", scorer)
    module = importlib.util.module_from_spec(spec)
    assert spec and spec.loader
    spec.loader.exec_module(module)
    output_dir = run_dir / "workspace" / "outputs"
    if args.task == "sde-create-sqlite-database":
        artifact_path = next((output_dir / a["path"].removeprefix("outputs/") for a in run.get("artifacts", []) if a["path"].endswith(".db")), None)
        if artifact_path is None:
            raise SystemExit("expected database artifact missing")
        raw = module.grade(artifact_path, answer)
    elif args.task == "ds-find-meeting-spreadsheet":
        raw = module.grade(output_dir, answer, run_dir / "workspace" / "inputs")
    elif args.task == "admin-ask-for-meeting-feedback":
        raw = module.grade(output_dir, answer)
    else:
        raise SystemExit("no local scoring adapter for task")
    record = {
        "record_version": "1.0.0",
        "status": "scored_local_candidate_pilot",
        "official_benchmark_score": None,
        "score_scope": entry["scoring_scope"],
        "allowlist_id": ALLOWLIST["allowlist_id"],
        "task_id": args.task,
        "case_id": run["task"]["case_id"],
        "run_id": run["run_id"],
        "model_condition": run["model_condition"],
        "run_timing": run.get("timing"),
        "preflight_api_request_succeeded": preflight.get("verification", {}).get("model_request_success"),
        "actual_task_api_request_status": "unknown_not_instrumented",
        "runner_verification_fields": run.get("verification"),
        "visible_event_count": len(events),
        "visible_tool_call_count": sum(1 for e in events if e.get("type") == "tool_call"),
        "product_model_identity": run["product"].get("model"),
        "integrity_status": "no_violation_observed",
        "integrity_scope": "restricted network, preflight and per-run mounts checked; DSH visible CLI/session evidence retained; no evaluator paths or answer files mounted; not a full product-internal audit",
        "runner_case_sha256": run["task"]["case_sha256"],
        "prompt_sha256": run["task"]["prompt_sha256"],
        "input_sha256": actual_inputs,
        "artifacts": artifacts,
        "scorer_revision": entry["scorer_revision"],
        "scorer_sha256": entry["scorer_sha256"],
        "calibration_sha256": entry["calibration_sha256"],
        "answer_manifest_sha256": entry["answer_manifest_sha256"],
        "raw_scorer_result": raw,
        "exceptions": raw.get("exceptions", []),
    }
    out = run_dir / "score-local-candidate.json"
    out.write_text(json.dumps(record, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(json.dumps({"output": str(out), "score": f"{raw['score']}/{raw['maximum']}", "scorer_sha256": entry["scorer_sha256"], "artifact_count": len(artifacts)}, ensure_ascii=False))


if __name__ == "__main__":
    main()
