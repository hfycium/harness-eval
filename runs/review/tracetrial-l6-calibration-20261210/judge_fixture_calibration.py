"""Repeated blind scoring of synthetic rubric fixtures with the pinned judge."""
import hashlib
import json
import random
import sys
from pathlib import Path

from tracetrial_bench.evidence_finder import EvidenceFinder
from tracetrial_bench.llm_judge import JudgeRuntime, _parse_binary_judge, _request_judge, _score_rubrics
from tracetrial_bench.score_config import ScoreSheet, load_score_sheet
from tracetrial_bench.task_resolver import resolve_task
from tracetrial_bench.workspace import RunLayout

if len(sys.argv) != 3:
    raise SystemExit("usage: judge_fixture_calibration.py LOOPBACK_PORT REPEATS")
root = Path(__file__).resolve().parent
port, repeats = int(sys.argv[1]), int(sys.argv[2])
if not 1 <= repeats <= 2:
    raise SystemExit("repeats must be 1 or 2")
task_dir = root / "Task/L6-goal-revision-001"
fixtures_dir = root / "judge-fixtures-v3"
output_root = root / "judge-calibration-v3"
output_root.mkdir(exist_ok=False)
task = resolve_task(task_dir)
sheets = {
    "harness": load_score_sheet(task_dir / "verifier/harness_score.yaml", expected_layer="harness"),
    "agent": load_score_sheet(task_dir / "verifier/agent_score.yaml", expected_layer="agent"),
}
items = {item.id: (item, layer, sheet) for layer, sheet in sheets.items() for item in sheet.rubric_items}
runtime = JudgeRuntime(
    provider="chatanywhere",
    model="deepseek-v4.1-flash-1017",
    base_url=f"http://127.0.0.1:{port}/v1",
    api_key="DUMMY_NOT_A_SECRET",
)
fixtures = sorted(fixtures_dir.glob("J*"))
if len(fixtures) != 15:
    raise SystemExit(f"expected 15 fixtures, found {len(fixtures)}")

result = {
    "schema_version": "tracetrial_l6_judge_calibration_v1",
    "fixed_commit": "6bd9524c7e89d4e6cc612d6f720abd24ccb44229",
    "judge_model": runtime.model,
    "judge_thinking": "disabled_by_fixed_upstream_adapter",
    "judge_context_for_isolated_harness_fixtures": "synthetic_no_agent_outcome",
    "repeats_per_fixture": repeats,
    "call_order": [],
    "fixtures": {},
}
agent_context = {
    "points": 25.0,
    "items": [{
        "id": "isolated_fixture_context",
        "type": "context",
        "score": "not_scored",
        "criterion": "Isolated synthetic rubric fixture; no downstream Agent outcome is supplied.",
        "reason": "Judge only the matched evidence for the current criterion.",
    }],
}
rng = random.Random(20261210)
for attempt in range(1, repeats + 1):
    order = list(fixtures)
    rng.shuffle(order)
    for folder in order:
        manifest = json.loads((folder / "manifest.json").read_text(encoding="utf-8"))
        item, layer, full_sheet = items[manifest["criterion"]]
        sheet = ScoreSheet(version=full_sheet.version, layer=layer, items=(item,))
        probe = folder / "probe"
        layout = RunLayout(
            run_dir=probe,
            agent_dir=probe,
            workspace_dir=probe / "workspace",
            private_dir=probe,
            verifier_dir=task_dir / "verifier",
            artifacts_dir=probe / "artifacts",
            baseline_dir=probe / "baseline",
        )
        finder = EvidenceFinder(
            run_dir=probe,
            workspace_dir=layout.workspace_dir,
            baseline_dir=layout.baseline_dir,
            trace_summary={"events_path": "trace/events.json"},
        )
        fixture_dir = output_root / f"attempt-{attempt:02d}" / folder.name
        fixture_dir.mkdir(parents=True)
        call_results, _, _ = _score_rubrics(
            task=task,
            sheet=sheet,
            finder=finder,
            runtime=runtime,
            output_dir=fixture_dir,
            requester=_request_judge,
            evidence_focus="artifacts" if layer == "agent" else "trajectory",
            agent_score=agent_context if layer == "harness" else None,
        )
        scored = call_results[0]
        criterion_dir = fixture_dir / layer / item.id
        response_path = criterion_dir / "raw_response.retry.txt"
        if not response_path.is_file():
            response_path = criterion_dir / "raw_response.txt"
        raw = response_path.read_text(encoding="utf-8")
        parsed = _parse_binary_judge(raw)
        entry = {
            "attempt": attempt,
            "expected": manifest["expected"],
            "judge_score": parsed["score"],
            "upstream_score": scored["score"],
            "evidence_event_count": scored["evidence_event_count"],
            "evidence_artifact_count": scored["evidence_artifact_count"],
            "evidence_forced_zero": scored["evidence_forced_zero"],
            "response_sha256": hashlib.sha256(raw.encode("utf-8")).hexdigest(),
            "response_path": str(response_path.relative_to(root)),
            "project_status": "unknown" if manifest["expected"] is None else "awaiting_review",
        }
        result["fixtures"].setdefault(folder.name, []).append(entry)
        result["call_order"].append({"attempt": attempt, "fixture": folder.name})
        (output_root / "summary.json").write_text(
            json.dumps(result, ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
        )

summary_path = output_root / "summary.json"
print(json.dumps({
    "status": "completed",
    "judge_calls": len(result["call_order"]),
    "fixtures": len(result["fixtures"]),
    "repeats": repeats,
    "summary": str(summary_path),
    "raw_responses_saved_in_private_eval_dir": True,
}, ensure_ascii=False))
