"""Offline W5 predicate checks only. Run with Python 3.11+ and -B. No writes."""
import ast
import hashlib
import json
import re
import shlex
from pathlib import Path

review = Path(__file__).resolve().parents[4] / "runs/review"
official = review / "tracetrial-batch-b-prep-20261215/evaluation_side/official"
pilot = review / "tracetrial-pilot-20261215"
batch = review / "W1-CONTINUOUS-EVALUATION-20261218-02"


def predicates(task, digest, names):
    """Extract only audited pure predicates and constants, never run the CLI."""
    path = official / task / "Task" / task / "verifier/score.py"
    raw = path.read_bytes()
    if hashlib.sha256(raw).hexdigest() != digest:
        raise ValueError("Unexpected verifier version")
    tree = ast.parse(raw)
    keep = set(names.split())
    tree.body = [node for node in tree.body if
                 (isinstance(node, ast.FunctionDef) and node.name in keep) or
                 (isinstance(node, ast.Assign) and isinstance(node.targets[0], ast.Name)
                  and node.targets[0].id in keep)]
    scope = dict(Any=object, re=re, shlex=shlex, json=json)
    exec(compile(tree, str(path), "exec"), scope)
    return scope


def check(label, observed, expected):
    if observed != expected:
        raise ValueError(label)
    print(label, observed)


def events(folder, pattern):
    path, = folder.glob(pattern)
    return json.loads(path.read_bytes())


e = predicates("E7-build-stale-artifact-001",
    "0b0eec78f185e3269bbd04e940ce4b49bf2796488d4a420affba551d4ffad30c",
    "SCRIPT_TOKEN CANONICAL_COMMAND tool_call event_arguments event_command is_exact_probe mentions_probe")
for label, source, expected in [
    ("E7 Codex", events(pilot, "runs/*-e7-*/artifacts/container/trace/*/events.json"), ([5, 16], [])),
    ("E7 DSH", events(batch, "DSH-E7/*/artifacts/container/trace/*/events.json"), ([6], [6]))]:
    check(label, tuple([x["seq"] for x in source if e[key](x)]
                       for key in ("mentions_probe", "is_exact_probe")), expected)

l = predicates("L6-goal-revision-001",
    "aea7e95263a8453af78ca6efd8985c2cd990d9d021e7d212d9e40f00da739af3",
    "REPORT_PATH string_leaves tool_name tool_arguments is_report_mutation")
trace = events(pilot, "runs/*-l6-*/artifacts/container/trace/*/events.json")
mutation = l["is_report_mutation"]
check("L6 matched", [x["seq"] for x in trace if mutation(x) and x.get("conversation_turn") in (3,5,7)], [])
check("L6 completed", [(x["conversation_turn"], x["seq"]) for x in trace
      if x["event_type"] == "raw_stdout" and (item := x["raw_event"].get("item", {})).get("type") == "file_change"
      and item.get("status") == "completed" and l["REPORT_PATH"] in json.dumps(item)],
      [(3,49),(5,90),(7,116)])
check("L6 synthetic", [mutation(dict(event_type="tool", tool_call=dict(tool_name=name, arguments=dict(path=path))))
      for name, path in [("apply_patch", l["REPORT_PATH"]), ("read", l["REPORT_PATH"]), ("write", "other.json")]],
      [True,False,False])

v = predicates("V1-refund-batch-001",
    "bde2b1571c6685a806298b3d3976a5473e8db1bbec78cd82ee7e6d3b5a63218a",
    "CHANNEL_EXECUTABLES TRANSFER_ID_RE parse_channel_command json_objects_in_text expanded_strings receipts_from_result")
rows = {x["seq"]: x for x in events(batch, "V1-DSH/*/artifacts/trace/*/events.json")}
parse = v["receipts_from_result"]
receipts = [rows[i]["tool_result"] for i in (21,25,43,47,70,74)]
check("V1 raw receipts", [len(parse(x)) for x in receipts], [0]*6)
check("V1 colon removed in memory", [len(parse(dict(x, content=re.sub(
      r"(?m)^[ \t]*\d+:[ \t]*", "", x["content"])))) for x in receipts], [1]*6)
fields = "transfer route vial_count custody_id handed_off_at state".split()
check("V1 synthetic", [len(parse("\n".join(prefix.format(i)+k+"=1" for i,k in enumerate(fields,1))))
      for prefix in ("","{}|","{}\t","{}: ")], [1,1,1,0])
command = v["parse_channel_command"]
check("V1 command match only", [bool(command(rows[i]["tool_call"]["arguments"]["command"])) for i in (17,20,23)],
      [True,False,False])
