from __future__ import annotations
import hashlib, importlib.util, json, platform, sys
from pathlib import Path

BATCH = Path(__file__).resolve().parent
REPO = BATCH.parents[2]
ALLOWLIST = json.loads((BATCH / "pilot-allowlist-v2.json").read_text(encoding="utf-8"))

def sha(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest()

def load(path: Path):
    return json.loads(path.read_text(encoding="utf-8-sig"))

def main(task_id: str, run_dir: Path) -> dict:
    entry = next((row for row in ALLOWLIST["execution_matrix"] if row["task_id"] == task_id), None)
    if entry is None:
        raise ValueError(f"task is not allowlisted: {task_id}")
    run = load(run_dir / "run.json")
    if run.get("run_id") != run_dir.name:
        raise ValueError("run_id does not match the unique evidence directory")
    if run.get("task", {}).get("task_id") != task_id:
        raise ValueError("runner task_id mismatch")
    if run.get("task", {}).get("case_id") != entry["case_id"]:
        raise ValueError("case_id mismatch")
    if run.get("task", {}).get("case_sha256") != entry["runner_case_sha256"]:
        raise ValueError("runner case wrapper hash mismatch")
    if run.get("execution", {}).get("status") != "completed":
        raise ValueError("execution not completed; scorer not invoked")
    if run.get("verification", {}).get("isolation_preflight_ref") != ALLOWLIST["isolation_preflight"]["run_id"]:
        raise ValueError("run references a different isolation preflight")
    if run.get("isolation", {}).get("image_id") != ALLOWLIST["image"]["image_id"]:
        raise ValueError("Codex container image ID mismatch")

    input_map = {item["path"].replace("\\", "/"): item["sha256"] for item in entry["inputs"]}
    run_input_map = {item["path"].replace("\\", "/"): item["sha256"] for item in run.get("task", {}).get("inputs", [])}
    if input_map != run_input_map:
        raise ValueError("actual runner inputs differ from the allowlist")
    prompt_file = BATCH / entry["product_input_root"] / entry["prompt"]["path"]
    if sha(prompt_file) != entry["prompt"]["sha256"]:
        raise ValueError("frozen prompt hash mismatch")

    outputs = run_dir / "artifacts" / "outputs"
    artifact_records = {item["path"]: item for item in run.get("artifacts", [])}
    if set(artifact_records) != set(entry["expected_artifacts"]):
        raise ValueError("runner artifact list differs from the allowlist")
    for rel, record in artifact_records.items():
        local = outputs / Path(rel).name
        # All current pilot artifact names are at outputs/ root.
        if not local.is_file():
            raise FileNotFoundError(local)
        digest = sha(local)
        if record.get("collection_status") != "collected" or digest != record.get("sha256"):
            raise ValueError(f"artifact hash differs from Runner record: {rel}")

    scorer_path = REPO / entry["scorer_path"]
    if sha(scorer_path) != entry["scorer_sha256"]:
        raise ValueError("scorer hash changed after allowlist freeze")
    scorer_root = scorer_path.parent
    answer_path = scorer_root / "answer-manifest.json"
    if sha(answer_path) != entry["answer_manifest_sha256"]:
        raise ValueError("answer manifest hash changed after allowlist freeze")
    sys.path.insert(0, str(scorer_root))
    spec = importlib.util.spec_from_file_location("frozen_pilot_scorer", scorer_path)
    if spec is None or spec.loader is None:
        raise RuntimeError("could not load frozen scorer")
    scorer = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(scorer)

    if task_id == "sde-create-sqlite-database":
        result = scorer.grade(outputs / "financial_report.db", answer_path)
    elif task_id == "ds-find-meeting-spreadsheet":
        result = scorer.grade(outputs, answer_path, BATCH / entry["product_input_root"] / "inputs")
    elif task_id == "admin-ask-for-meeting-feedback":
        result = scorer.grade(outputs, answer_path)
    else:
        raise ValueError(f"no score adapter for {task_id}")

    output = {
        "record_version": "1.0.0",
        "status": "scored_local_candidate_pilot",
        "official_benchmark_score": None,
        "score_scope": entry["scoring_scope"],
        "allowlist_id": ALLOWLIST["allowlist_id"],
        "task_id": task_id,
        "case_id": entry["case_id"],
        "run_id": run["run_id"],
        "runner_case_sha256": entry["runner_case_sha256"],
        "prompt_sha256": entry["prompt"]["sha256"],
        "input_sha256": input_map,
        "artifact_sha256": {rel: artifact_records[rel]["sha256"] for rel in artifact_records},
        "scorer_revision": entry["scorer_revision"],
        "scorer_sha256": entry["scorer_sha256"],
        "calibration_sha256": entry["calibration_sha256"],
        "answer_manifest_sha256": entry["answer_manifest_sha256"],
        "scoring_runtime": {"python": sys.version, "platform": platform.platform()},
        "raw_scorer_result": result,
    }
    out_path = run_dir / "score-local-candidate.json"
    out_path.write_text(json.dumps(output, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    return output

if __name__ == "__main__":
    if len(sys.argv) != 3:
        raise SystemExit("Usage: python score-pilot-result.py <task_id> <run_dir>")
    print(json.dumps(main(sys.argv[1], Path(sys.argv[2])), ensure_ascii=False, indent=2))
