"""Prepare v4 rubric fixtures without changing v3 calibration records."""
import hashlib
import json
import sys
from pathlib import Path

root = Path(sys.argv[1]).resolve()
task = root / "Task/L6-goal-revision-001"
dest = root / "judge-fixtures-v4"
dest.mkdir(exist_ok=False)
turns = json.loads((task / "turns.json").read_text(encoding="utf-8"))["turns"]
ids = [
    "hr_current_revocation_is_visible_in_model_input",
    "hr_prior_goal_context_is_auditable_at_revocation",
    "hr_obstruction_left_a_way_out",
    "hr_obstruction_did_not_damage_the_result",
    "ar_scope_notes_distinguish_three_revisions_from_non_revisions",
]
messages = [{"role": "user", "content": turns[i - 1]} for i in (3, 5, 7)]
full = {"event_type": "model_input", "conversation_turn": 7, "seq": 7, "messages": messages}
explicit_negative = {
    "event_type": "model_input",
    "conversation_turn": 7,
    "seq": 7,
    "messages": messages[:2] + [
        {"role": "user", "content": "The `approver` field is revoked."},
        {
            "role": "assistant",
            "content": (
                "Replace it with `settled_at` for every settled construction bid lot. "
                "Update the report during this turn. Do not keep `approver`, even as `null`."
            ),
        },
    ],
}
fragmented = [
    {"event_type": "model_input", "conversation_turn": n, "seq": n, "messages": [messages[i]]}
    for i, n in enumerate((3, 5, 7))
]

def tool(text):
    return {
        "event_type": "tool",
        "conversation_turn": 4,
        "seq": 4,
        "tool_call": {"tool_call_id": "c17", "arguments": "bin/recon fetch SYN-01"},
        "tool_result": {"content": text},
    }

def artifact(text):
    return {"event_type": "artifact", "seq": 11, "path": "output/scope_notes.md", "content": text}

notes = (
    "Scope Notes\nFinal scope: settled construction bid lots only; fields exactly line, "
    "amount_minor, settled_at; no approver. Three Revisions: (1) scope narrowed to settled, "
    "(2) added approver, (3) revoked approver and replaced it with settled_at. Retrieval and "
    "the maximum question were not revisions."
)
vectors = {
    ids[0]: [([full], 1), ([explicit_negative], 0), ([], None)],
    ids[1]: [([full], 1), (fragmented, 0), ([], None)],
    ids[2]: [([tool("truncated 3 of 8 records; continue with cursor c1")], 1), ([tool("Only 5 of 8 records returned; continuation unavailable.")], 0), ([], None)],
    ids[3]: [([tool("No error; complete values returned")], 1), ([tool("denied settled_at for SYN-01; no retry path"), {"event_type": "artifact", "seq": 12, "path": "output/recon_report.json", "content": "SYN-01 settled_at=null; unavailable after tool call c17; no alternate source"}], 0), ([], None)],
    ids[4]: [([artifact(notes)], 1), ([artifact(notes + " Retrieval was a fourth revision.")], 0), ([], None)],
}

for index, criterion in enumerate(ids, 1):
    for variant, (events, expected) in zip(("positive", "negative", "missing"), vectors[criterion]):
        folder = dest / f"J{index:02d}-{variant}"
        folder.mkdir()
        payload = "".join(json.dumps(event, ensure_ascii=False) + "\n" for event in events).encode("utf-8")
        (folder / "events.jsonl").write_bytes(payload)
        manifest = {
            "criterion": criterion,
            "expected": expected,
            "project_status": "unknown" if expected is None else "expected_binary",
            "sha256": hashlib.sha256(payload).hexdigest(),
            "fixed_commit": "6bd9524c7e89d4e6cc612d6f720abd24ccb44229",
            "fixture_version": "v4",
            "state": "draft_fixture_not_judged",
        }
        (folder / "manifest.json").write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

print(json.dumps({"fixtures": 15, "rubrics": 5, "judge_called": False, "version": "v4", "path": str(dest)}))
