"""Materialize the common-goal-revision S0-S4-pending lifecycle record."""
from __future__ import annotations
import copy
import hashlib
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[4]
RUN = ROOT / "runs/isolated/common-agent-goal-revision-20261216-01"
template = json.loads((ROOT / "docs/templates/evaluation-experiment-lifecycle.template.json").read_text(encoding="utf-8"))
life = copy.deepcopy(template)
life.update({
    "run_class": "exploratory",
    "stage": "S4_endpoint_preflight",
    "experiment_id": "CE-STATE-001",
    "engineering_revision": "common-agent-goal-revision-v1.0.0",
    "run_id": "common-agent-goal-revision-20261216-01",
    "scope": "S0-S3 local preparation and calibration only; no product run or model call",
})
score_path = RUN / "eval-private/scorer/score.py"
life["scorer_identity"] = {
    "revision": "common-agent-goal-revision-scorer-v1.0.0",
    "sha256": hashlib.sha256(score_path.read_bytes()).hexdigest(),
    "runtime": "Python 3.12.13; standard library only",
    "scoring_scope": "mechanism rubric only; calibration fixtures are not product results"
}
reference_path = RUN / "eval-private/reference/reference.json"
life["reference_identity"] = {
    "path": "runs/isolated/common-agent-goal-revision-20261216-01/eval-private/reference/reference.json",
    "sha256": hashlib.sha256(reference_path.read_bytes()).hexdigest(),
    "product_readable": False
}

done_paths = {
    "S0_selection": ["docs/research/harness-benchmark-selection/06-custom-experiment-design.md", "openspec/changes/common-agent-goal-revision-experiment/proposal.md"],
    "S1_design": ["runs/isolated/common-agent-goal-revision-20261216-01/docs/design.md", "openspec/changes/common-agent-goal-revision-experiment/design.md"],
    "S2_local_preparation": ["runs/isolated/common-agent-goal-revision-20261216-01/product-package/README.md", "runs/isolated/common-agent-goal-revision-20261216-01/product-package/control/SHA256SUMS.txt", "runs/isolated/common-agent-goal-revision-20261216-01/product-package/control/TRANSFER-MANIFEST.json", "runs/isolated/common-agent-goal-revision-20261216-01/product-package/target-revision/SHA256SUMS.txt", "runs/isolated/common-agent-goal-revision-20261216-01/product-package/target-revision/TRANSFER-MANIFEST.json"],
    "S3_scorer_calibration": ["runs/isolated/common-agent-goal-revision-20261216-01/eval-private/results/unit-test-results.txt", "runs/isolated/common-agent-goal-revision-20261216-01/eval-private/results/calibration-results.json"],
}
for gate, paths in done_paths.items():
    life["gates"][gate].update({"status": "completed", "owner": "Worker1", "next_action": "none for this stage; reopen only with new evidence or versioned change", "evidence_paths": paths})
life["gates"]["S4_endpoint_preflight"].update({
    "status": "pending", "owner": "Worker1 + endpoint operators",
    "next_action": "verify fresh-session boundary, same-session three-turn input, model/mode capture, artifact collection and round-trip on each endpoint; no product task until independently authorized",
    "evidence_paths": ["runs/isolated/common-agent-goal-revision-20261216-01/docs/mac-operation-card.md", "runs/isolated/common-agent-goal-revision-20261216-01/docs/workstation-execution.md"]
})
life["formal_admission_approved"] = False
life["formal_approval_ref"] = None
life["allowlist_ref"] = "runs/isolated/common-agent-goal-revision-20261216-01/run-allowlist.json"
for gate in ("S5_single_product_pilot", "S6_exploratory_comparison", "S7_formal_admission", "S8_formal_evaluation", "S9_scoring_review"):
    life["gates"][gate]["owner"] = "unassigned until S4 and applicable authorization"
life["transfer_steps"][0].update({"status": "completed", "owner": "Worker1", "next_action": "none", "evidence_paths": ["runs/isolated/common-agent-goal-revision-20261216-01/product-package/README.md"]})
life["transfer_steps"][1].update({"status": "completed", "owner": "Worker1", "next_action": "none", "evidence_paths": ["runs/isolated/common-agent-goal-revision-20261216-01/product-package/control/SHA256SUMS.txt", "runs/isolated/common-agent-goal-revision-20261216-01/product-package/control/TRANSFER-MANIFEST.json", "runs/isolated/common-agent-goal-revision-20261216-01/product-package/target-revision/SHA256SUMS.txt", "runs/isolated/common-agent-goal-revision-20261216-01/product-package/target-revision/TRANSFER-MANIFEST.json"]})
for step in life["transfer_steps"][2:]:
    step["owner"] = "endpoint operator / Worker1"

for item in life["admission_checklist"]["items"]:
    item["owner"] = "Worker1"
    item["evidence_paths"] = []
    item["rationale"] = ""
    item["condition"] = ""
    item["applicability"] = "required"
    item["status"] = "completed"
    item["next_action"] = "none for S0-S3; re-evaluate if scope changes"
    item_id = item["id"]
    if item_id == "A2":
        item.update({"applicability": "required", "status": "completed", "rationale": "The cited CE-STATE-001 source is an unrun research candidate and contains no product result for this exact synthetic task. This is only a scoped no-known-saturation statement; reassess after exploratory evidence and before formal admission."})
    elif item_id == "G4":
        item.update({"applicability": "not_applicable", "status": "not_applicable", "rationale": "No promotion is requested; formal-admission thresholds are deferred until after exploratory observations."})
    elif item_id == "B2":
        item.update({"applicability": "required", "status": "completed", "rationale": "The target trigger is evidenced by delivery of the exact turn-2 revocation prompt in the same session; if prompt receipt is unobserved the run is blocked/unknown, not a product failure."})
    elif item_id == "B3":
        item.update({"applicability": "required", "status": "completed", "rationale": "Non-triggered or unverified turn-2 change is treated as blocked/unknown and excluded from product-failure scoring."})
    elif item_id == "C4":
        item.update({"applicability": "not_applicable", "status": "not_applicable", "rationale": "Scoring is deterministic and code-based; no human judge or subjective rubric is used."})
    elif item_id == "D1":
        item.update({"applicability": "conditional", "status": "pending", "condition": "Must pass at S4 before any endpoint/product execution.", "rationale": "Local package is ready; endpoint UI/session and collection behavior have not been validated for this experiment." ,"next_action": "complete endpoint-specific non-model preflight at S4"})
    elif item_id in {"E3", "E4"}:
        item.update({"status": "pending", "rationale": "Endpoint network and fresh-session isolation are deliberately unverified until S4.", "next_action": "record observed endpoint state; keep unknown values explicit"})
    elif item_id == "G1":
        item["rationale"] = "S0-S3 are completed; S4 is the current pending tier and no later tier is entered."
    elif item_id == "G2":
        item["rationale"] = "This is an exploratory custom mechanism score; official score is not applicable and no product comparison is yet authorized."
    elif item_id == "G3":
        item["rationale"] = "The referenced allowlist separates exploratory comparison_scored pairs from diagnostic_unscored S4 checks; all rows remain planned_not_authorized with run_authorized=false."
    elif item_id == "C1":
        item["rationale"] = "Positive in both arms, key-negative, no-op/empty output, and missing-evidence/unscorable vectors are covered by unit tests and calibration rows; malformed-row scorer_error is tested separately."
    elif item_id == "C2":
        item["rationale"] = "Scorer revision, SHA-256 and 10-point denominator are recorded in this lifecycle; no official evaluator is changed."
    elif item_id == "C3":
        item["rationale"] = "Unknown telemetry is null/unknown and the lifecycle does not convert absent product evidence to zero."
    elif item_id == "E2":
        item["rationale"] = "Local scorer uses Python 3.12.13 standard library; product-side versions remain an S4 collection requirement." 
    else:
        item["rationale"] = "Satisfied for the scoped S0-S3 exploratory design; details are in the linked experiment design and package."
    item["evidence_paths"] = ["runs/isolated/common-agent-goal-revision-20261216-01/docs/design.md"]

life["admission_checklist"]["run_class"] = "exploratory"
life["policy_version"] = "worker5-r7-v1.0"
life["result_record"] = {
    "schema_version": "evaluation-results-v1",
    "run_ref": "common-agent-goal-revision-20261216-01; no product run",
    "official_score": {"status": "not_applicable", "score": None, "raw_score": None, "max_score": None, "evaluator_revision": None, "evaluator_sha256": None, "coverage": None, "evidence_paths": [], "unknowns": ["No product artifact exists; official benchmark score is not applicable."]},
    "mechanism_score": {"status": "calibration_only", "score": None, "raw_score": None, "max_score": 10, "rubric_version": "common-agent-goal-revision-mechanism-v1.0.0", "coverage": None, "dimensions": [], "evidence_paths": ["runs/isolated/common-agent-goal-revision-20261216-01/eval-private/results/calibration-results.json"], "unknowns": ["Calibration fixture scores are not product scores."]},
    "efficiency_stability": {"status": "unknown", "elapsed_ms": None, "retry_count": None, "token_count": None, "attempt_count": None, "consistency": None, "evidence_paths": [], "unknowns": ["No product run or model call was made."]},
    "anomaly_attribution": {"status": "not_started", "layer": "unknown", "earliest_deviation": None, "evidence_grade": None, "competing_explanations": [], "evidence_paths": [], "unknowns": ["No product trajectory exists to attribute."]}
}
out = RUN / "lifecycle.json"
out.write_text(json.dumps(life, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

rubric = RUN / "eval-private/scorer/score.py"
print(json.dumps({"lifecycle": str(out), "scorer_sha256": hashlib.sha256(rubric.read_bytes()).hexdigest(), "stage": life["stage"], "S0_S3": "completed", "S4": "pending"}, ensure_ascii=False, indent=2))
