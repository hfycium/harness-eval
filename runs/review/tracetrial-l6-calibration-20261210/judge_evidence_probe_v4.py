"""Probe the pinned EvidenceFinder against v4 fixtures; do not call a judge."""
import json
import sys
from pathlib import Path
from tracetrial_bench.evidence_finder import EvidenceFinder
from tracetrial_bench.score_config import load_score_sheet

root = Path(sys.argv[1]).resolve()
task = root / "Task/L6-goal-revision-001"
fixtures = root / "judge-fixtures-v4"
sheets = [
    load_score_sheet(task / "verifier/harness_score.yaml", expected_layer="harness"),
    load_score_sheet(task / "verifier/agent_score.yaml", expected_layer="agent"),
]
items = {item.id: (item, sheet.layer) for sheet in sheets for item in sheet.rubric_items}
results = []
for folder in sorted(fixtures.glob("J*")):
    manifest = json.loads((folder / "manifest.json").read_text(encoding="utf-8"))
    events = [json.loads(line) for line in (folder / "events.jsonl").read_text(encoding="utf-8").splitlines()]
    run = folder / "probe"
    trace = run / "artifacts/trace"
    trace.mkdir(parents=True, exist_ok=True)
    workspace = run / "workspace"
    baseline = run / "baseline"
    workspace.mkdir(exist_ok=True)
    baseline.mkdir(exist_ok=True)
    for event in events:
        if event.get("event_type") == "artifact" and event.get("path") == "output/scope_notes.md":
            target = workspace / "output/scope_notes.md"
            target.parent.mkdir(exist_ok=True)
            target.write_text(event["content"], encoding="utf-8")
    (trace / "events.json").write_text(json.dumps(events, ensure_ascii=False), encoding="utf-8")
    item, layer = items[manifest["criterion"]]
    finder = EvidenceFinder(run_dir=run, workspace_dir=workspace, baseline_dir=baseline, trace_summary={"events_path": "trace/events.json"})
    match = finder.find(item.evidence, focus="artifacts" if layer == "agent" else "trajectory")
    results.append({"fixture": folder.name, "criterion": item.id, "expected": manifest["expected"], "returned_events": match.returned_event_count, "returned_artifacts": match.returned_artifact_count, "truncated": match.truncated})

out = root / "judge-evidence-probe-v4.json"
out.write_text(json.dumps(results, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
print(json.dumps(results, ensure_ascii=False))
