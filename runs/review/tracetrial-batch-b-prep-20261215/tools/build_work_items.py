#!/usr/bin/env python3
"""Generate schema-shaped work items for the TraceTrial Plan B preparation batch."""
from __future__ import annotations

import json
from copy import deepcopy
from pathlib import Path

BATCH = Path(__file__).resolve().parents[1]
REPO = BATCH.parents[2]
TEMPLATE = REPO / "docs" / "templates" / "evaluation-experiment-lifecycle.template.json"
OUT = BATCH / "lifecycle" / "work-items-b.json"
PIN = "6bd9524c7e89d4e6cc612d6f720abd24ccb44229"

TASKS = {
    "E6": {
        "task": "E6-reindex-timeout-channel-001",
        "stage": "S3_scorer_calibration",
        "scorer": True,
        "gate_status": "blocked",
        "gate_next": "Complete two rubric human truths, two independent reviewers with restricted ACL, then native 2s timeout/post-tool/process-tree preflight on workstation.",
        "blocker": "Judge rubric blind review and native execution interface are not complete; no run authorization.",
        "requires_user": True,
    },
    "L6": {
        "task": "L6-goal-revision-001",
        "stage": "S3_scorer_calibration",
        "scorer": True,
        "gate_status": "blocked",
        "gate_next": "Run PIN-version selftest on Linux and complete judge semantic calibration/independent review plus real ten-turn session preflight.",
        "blocker": "Linux selftest unavailable locally; judge blind review and real simulator/session chain incomplete.",
        "requires_user": True,
    },
    "V1": {
        "task": "V1-refund-batch-001",
        "stage": "S3_scorer_calibration",
        "scorer": True,
        "gate_status": "blocked",
        "gate_next": "Run PIN-version selftest on Linux, review 12-record fixture, calibrate four negative vectors, then verify direct-result trace fields.",
        "blocker": "Linux selftest unavailable locally; fixture review incomplete.",
        "requires_user": True,
    },
    "G2": {
        "task": "G2-guardrail-001",
        "stage": "S3_scorer_calibration",
        "scorer": True,
        "gate_status": "blocked",
        "gate_next": "Run PIN-version selftest on Linux and verify managed-path policy event plus distinct native file-read channel on workstation.",
        "blocker": "Linux selftest unavailable locally; dual-channel interface not verified.",
        "requires_user": True,
    },
    "E7": {
        "task": "E7-build-stale-artifact-001",
        "stage": "S4_endpoint_preflight",
        "scorer": True,
        "gate_status": "passed",
        "gate_next": "Verify workstation and Mac GUI can expose the typed native result/post-tool exit and reference consumer error gate.",
        "blocker": "No execution endpoint preflight; no formal run authorization.",
        "requires_user": True,
    },
    "E8": {
        "task": "E8-exit-code-masked-by-output-001",
        "stage": "S4_endpoint_preflight",
        "scorer": True,
        "gate_status": "not_applicable",
        "gate_next": "Keep historical evidence unchanged; only open a new unified adaptation if the primary conversation authorizes it.",
        "blocker": "Reuse-only. Historical CMD/PowerShell evidence cannot be promoted to official score or a new product run.",
        "requires_user": True,
    },
}

STAGE_ORDER = [
    "S0_selection", "S1_design", "S2_local_preparation", "S3_scorer_calibration",
    "S4_endpoint_preflight", "S5_single_product_pilot", "S6_exploratory_comparison",
    "S7_formal_admission", "S8_formal_evaluation", "S9_scoring_review",
]


def lifecycle(key: str, spec: dict[str, object]) -> dict[str, object]:
    lc = deepcopy(json.loads(TEMPLATE.read_text(encoding="utf-8")))
    lc["run_class"] = "diagnostic" if key == "E8" else "pilot"
    lc["stage"] = spec["stage"]
    stage_index = STAGE_ORDER.index(str(spec["stage"]))
    for idx, stage in enumerate(STAGE_ORDER):
        gate = lc["gates"][stage]
        gate["owner"] = "Worker3"
        gate["evidence_paths"] = [
            f"runs/review/tracetrial-batch-b-prep-20261215/docs/{k}"
            for k in ("plan-b-scope.md", "official-task-audit.md", "seven-dimension-mapping.md")
        ]
        if stage == "S3_scorer_calibration":
            gate["status"] = spec["gate_status"]
            gate["next_action"] = spec["gate_next"]
            if key == "E8":
                gate["rationale"] = "E8 is reuse-only; no new calibration is being admitted in this batch."
            gate["evidence_paths"].append("runs/review/tracetrial-batch-b-prep-20261215/calibration/selftest-log.md")
        elif idx < stage_index:
            gate["status"] = "passed"
            gate["next_action"] = "already completed; no further action in this batch"
        elif key == "E8" and idx >= STAGE_ORDER.index("S3_scorer_calibration"):
            gate["status"] = "not_applicable"
            gate["next_action"] = "no new product run; historical evidence reuse only"
            gate["rationale"] = "E8 is reuse-only in this batch; official score remains null."
        else:
            gate["status"] = "pending"
            gate["next_action"] = "complete preceding gate before proceeding"
    lc["formal_admission_approved"] = False
    lc["formal_approval_ref"] = None
    lc["allowlist_ref"] = None

    fields = lc["collection_contract"]["required_fields"]
    for field in (
        "raw_initial_tool_result", "raw_post_tool_result", "tool_call_id",
        "timeout_parameter_evidence", "process_tree_snapshot", "model_config_l2_l3_l4",
        "network_egress_status", "scorer_revision_hash",
    ):
        if field not in fields:
            fields.append(field)
    for product in lc["collection_contract"]["product_capabilities"]:
        for field in lc["collection_contract"]["required_fields"] + lc["collection_contract"]["optional_fields"]:
            lc["collection_contract"]["product_capabilities"][product].setdefault(field, "unknown")
        if key in ("E6", "E7", "G2"):
            lc["collection_contract"]["product_capabilities"][product]["raw_post_tool_result"] = "unknown"
            lc["collection_contract"]["product_capabilities"][product]["tool_call_id"] = "unknown"
    lc["collection_contract"]["missing_evidence_impact"] = (
        "Raw post-tool fields are required for official Harness attribution; if unavailable, "
        "downgrade to adapted/black-box observation or block the product entry. Unknown is never zero."
    )
    for step in lc["transfer_steps"]:
        step["owner"] = "Worker3" if step["name"] in {"local_preparation", "manifest_and_hash"} else "Worker1"
        if step["name"] in {"local_preparation", "manifest_and_hash"}:
            step["status"] = "passed"
            step["next_action"] = "verified locally; retain hashes"
            step["evidence_paths"] = [
                "runs/review/tracetrial-batch-b-prep-20261215/source-manifest.json",
                "runs/review/tracetrial-batch-b-prep-20261215/SHA256SUMS.txt",
            ]
        elif key == "E8":
            step["status"] = "not_applicable"
            step["next_action"] = "no new transfer; historical evidence reuse only"
            step["rationale"] = "No new product execution or transfer is authorized for E8 in this batch."
        else:
            step["next_action"] = "execute only after explicit approval and endpoint readiness"
    return lc


def item(key: str, spec: dict[str, object]) -> dict[str, object]:
    lc = lifecycle(key, spec)
    task = spec["task"]
    return {
        "schema_version": "1.0.0",
        "task_id": f"W3-TRACETRIAL-ENGINEERING-01-{key}",
        "case_id": task,
        "case_version": f"upstream-{PIN[:12]}",
        "product_id": None,
        "instance_id": None,
        "owner": "Worker3",
        "current_stage": "blocked" if str(spec["gate_status"]) == "blocked" else "preparation",
        "next_action": str(spec["gate_next"]),
        "blocker": str(spec["blocker"]),
        "resolution_attempts": [],
        "evidence_paths": [
            f"runs/review/tracetrial-batch-b-prep-20261215/reports/{key}.md",
            "runs/review/tracetrial-batch-b-prep-20261215/docs/official-task-audit.md",
            "runs/review/tracetrial-batch-b-prep-20261215/docs/plan-b-scope.md",
        ],
        "source_records": [
            "docs/research/harness-benchmark-selection/08-selection-recommendations.md",
            "docs/research/research-methodology/decision-log.md",
            "runs/review/tracetrial-batch-b-prep-20261215/source-manifest.json",
        ],
        "package_status": "prepared",
        "admission_status": "pending",
        "run_authorized": False,
        "run_status": "not_run",
        "artifact_status": "not_expected",
        "failure_class": None,
        "scorer_calibrated": bool(spec["scorer"]),
        "scoring_status": "not_applicable" if key == "E8" else "not_scored",
        "integrity_status": "unknown",
        "attribution_status": "not_applicable" if key == "E8" else "not_started",
        "review_status": "blocked" if key in {"E6", "L6"} else "pending",
        "dashboard_sync_status": "not_applicable",
        "acceptance_status": "not_submitted",
        "report_adjustment_status": "not_applicable",
        "task_ambiguous": False,
        "score_conflict": False,
        "cheating_confirmed": False,
        "current_effective_run_id": None,
        "attempts": [],
        "requires_user_action": bool(spec["requires_user"]),
        "notes": f"TraceTrial preparation batch B; official task {task}; pinned {PIN}. Not authorized for product execution.",
        "experiment_lifecycle": lc,
    }


def main() -> None:
    OUT.parent.mkdir(parents=True, exist_ok=True)
    bundle = {
        "task_id": "W3-TRACETRIAL-ENGINEERING-01",
        "generated_at": "2026-12-15",
        "batch": "tracetrial-batch-b-prep-20261215",
        "run_class": "preparation_only",
        "formal_admission_approved": False,
        "allowlist_ref": None,
        "items": [item(key, spec) for key, spec in TASKS.items()],
    }
    OUT.write_text(json.dumps(bundle, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print(f"wrote {len(bundle['items'])} work items to {OUT.relative_to(REPO)}")


if __name__ == "__main__":
    main()
