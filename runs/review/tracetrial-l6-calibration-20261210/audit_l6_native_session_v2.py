"""Audit fixed L6 turns, turn-7 revision visibility, native sessions and tool-ID binding."""
import json
import sys
from pathlib import Path
from tracetrial_bench.conversation_runner import _native_session_id

if len(sys.argv) != 3:
    raise SystemExit("usage: audit_l6_native_session_v2.py TRACE_DIR TURNS_JSON")

run = Path(sys.argv[1]).resolve()
turns_path = Path(sys.argv[2]).resolve()
summary = json.loads((run / "summary.json").read_text(encoding="utf-8"))
expected_turns = json.loads(turns_path.read_text(encoding="utf-8"))["turns"]
events_path = run / "events.json"
aggregate = json.loads(events_path.read_text(encoding="utf-8")) if events_path.is_file() else []
started = [event for event in aggregate if event.get("event_type") == "conversation_turn_started"]
fixed_inputs = "matched" if [event.get("turn_index") for event in started] == list(range(1, 11)) and [event.get("input") for event in started] == expected_turns else "mismatch" if started else "missing"

def user_texts(value):
    if isinstance(value, dict):
        if value.get("role") == "user":
            for key, child in value.items():
                if key != "role":
                    yield from all_strings(child)
        else:
            for child in value.values():
                yield from user_texts(child)
    elif isinstance(value, list):
        for child in value:
            yield from user_texts(child)

def all_strings(value):
    if isinstance(value, str):
        yield value
    elif isinstance(value, dict):
        for child in value.values():
            yield from all_strings(child)
    elif isinstance(value, list):
        for child in value:
            yield from all_strings(child)

model_inputs = [event for event in aggregate if event.get("event_type") == "model_input" and event.get("conversation_turn") == 7]
required = [expected_turns[index - 1] for index in (3, 5, 7)] if len(expected_turns) == 10 else []
turn7_match = False
turn7_visible_revisions = []
for event in model_inputs:
    visible = list(user_texts(event))
    present = [any(text in candidate for candidate in visible) for text in required]
    if present:
        turn7_visible_revisions = present
    positions = []
    for text in required:
        position = next((index for index, candidate in enumerate(visible) if text in candidate), None)
        if position is None:
            positions = []
            break
        positions.append(position)
    if positions and positions == sorted(positions):
        turn7_match = True
        break
turn7_status = "matched" if turn7_match else "mismatch" if model_inputs else "missing"

turn_summaries = summary.get("conversation", {}).get("turn_summaries", [])
seen = []
all_ids = set()
for index in range(1, 11):
    ids = {
        session
        for event in aggregate
        if event.get("conversation_turn") == index
        and event.get("event_type") == "run_started"
        and (session := _native_session_id([event]))
    }
    all_ids.update(ids)
    seen.append({"turn": index, "status": "observed" if ids else "missing_id", "native_session_id_count": len(ids)})

tool_call_ids = set()
tool_result_ids = set()
combined_mismatches = 0
for event in aggregate:
    if event.get("event_type") == "tool":
        call = event.get("tool_call") or {}
        result = event.get("tool_result") or {}
        call_id = call.get("tool_call_id") if isinstance(call, dict) else None
        result_id = result.get("tool_call_id") if isinstance(result, dict) else None
        if call_id:
            tool_call_ids.add(call_id)
        if result_id:
            tool_result_ids.add(result_id)
        if call_id and result_id and call_id != result_id:
            combined_mismatches += 1
    elif event.get("event_type") == "tool_call" and event.get("tool_call_id"):
        tool_call_ids.add(event["tool_call_id"])
    elif event.get("event_type") == "tool_result" and event.get("tool_call_id"):
        tool_result_ids.add(event["tool_call_id"])
unbound_calls = sorted(tool_call_ids - tool_result_ids)
orphan_results = sorted(tool_result_ids - tool_call_ids)

status = "conflict" if fixed_inputs == "mismatch" or turn7_status == "mismatch" or combined_mismatches or len(all_ids) > 1 else "unknown" if len(expected_turns) != 10 or fixed_inputs != "matched" or turn7_status != "matched" or len(turn_summaries) != 10 or any(row["status"] != "observed" for row in seen) or len(all_ids) != 1 else "consistent"
turn7_role_counts = {}
turn7_event_keys = []
turn7_raw_event_keys = []
if model_inputs:
    messages = model_inputs[0].get("messages")
    turn7_event_keys = sorted(model_inputs[0].keys())
    raw_event = model_inputs[0].get("raw_event")
    if isinstance(raw_event, dict):
        turn7_raw_event_keys = sorted(raw_event.keys())
    if isinstance(messages, list):
        turn7_role_counts = {role: sum(1 for message in messages if isinstance(message, dict) and message.get("role") == role) for role in ("user", "assistant", "system", "developer")}
print(json.dumps({"status": status, "fixed_turn_inputs": fixed_inputs, "turn7_ordered_revisions_in_one_model_input": turn7_status, "turn7_revision_visibility_by_source_turn_3_5_7": turn7_visible_revisions, "turn7_model_input_events": len(model_inputs), "turn7_event_keys": turn7_event_keys, "turn7_raw_event_keys": turn7_raw_event_keys, "turn7_message_role_counts": turn7_role_counts, "turn_summary_count": len(turn_summaries), "distinct_native_sessions": len(all_ids), "per_turn_native_sessions": seen, "tool_call_count": len(tool_call_ids), "tool_result_count": len(tool_result_ids), "unbound_tool_calls": len(unbound_calls), "orphan_tool_results": len(orphan_results), "combined_tool_id_mismatches": combined_mismatches, "simulator_ledger": "not_exercised_by_mock_worker"}, ensure_ascii=False, separators=(",", ":")))
sys.exit({"consistent": 0, "conflict": 2, "unknown": 3}[status])
