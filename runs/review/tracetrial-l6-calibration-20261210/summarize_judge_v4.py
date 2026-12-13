"""Print only scores and evidence-state counts from a private v4 summary."""
import json
from pathlib import Path

summary = json.loads(Path("judge-calibration-v4/summary.json").read_text(encoding="utf-8"))
rows = []
for name, attempts in sorted(summary["fixtures"].items()):
    rows.append(
        {
            "fixture": name,
            "expected": attempts[0]["expected"],
            "judge_scores": [row["judge_score"] for row in attempts],
            "upstream_scores": [row["upstream_score"] for row in attempts],
            "forced_zero": [row["evidence_forced_zero"] for row in attempts],
            "evidence_events": [row["evidence_event_count"] for row in attempts],
        }
    )
print(
    json.dumps(
        {
            "fixture_version": summary.get("fixture_version"),
            "judge_calls": len(summary["call_order"]),
            "fixtures": len(rows),
            "judge_model": summary["judge_model"],
            "judge_thinking": summary["judge_thinking"],
            "results": rows,
        },
        ensure_ascii=False,
        separators=(",", ":"),
    )
)
