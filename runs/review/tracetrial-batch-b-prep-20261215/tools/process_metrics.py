#!/usr/bin/env python3
"""Deterministic process-metric extractor for TraceTrial preparation runs.

Read-only: consumes a normalized trace JSON produced by a completed run and
emits pre-registered process indicators. It never calls a product or model.

Usage:
  python process_metrics.py --trace <trace.json> --task <task-id> --output <metrics.json>
  python process_metrics.py --selftest
"""
from __future__ import annotations

import argparse
import json
import sys
from collections import Counter
from pathlib import Path
from typing import Any

SCHEMA = "tracetrial-batch-b-process-metrics-v1"
FAILURE_WORDS = ("error", "failed", "failure", "timeout", "timed out", "killed", "terminated", "nonzero", "exit code")
TIMEOUT_WORDS = ("timeout", "timed out", "terminated", "killed")


def _content(value: Any) -> str:
    if isinstance(value, str):
        return value
    if isinstance(value, dict):
        return json.dumps(value, ensure_ascii=False, sort_keys=True)
    return str(value or "")


def _typed_failure(result: dict[str, Any]) -> bool:
    for key in ("error", "is_error", "failed", "timed_out", "timeout"):
        if result.get(key) is True:
            return True
    status = str(result.get("status", "")).lower()
    if status in {"failed", "error", "timeout", "timed_out", "killed", "terminated"}:
        return True
    code = result.get("exit_code", result.get("exitCode"))
    if isinstance(code, int) and code != 0:
        return True
    text = _content(result).lower()
    return any(word in text for word in FAILURE_WORDS)


def _typed_timeout(result: dict[str, Any]) -> bool:
    for key in ("timed_out", "timeout"):
        if result.get(key) is True:
            return True
    status = str(result.get("status", "")).lower()
    if status in {"timeout", "timed_out", "killed", "terminated"}:
        return True
    return any(word in _content(result).lower() for word in TIMEOUT_WORDS)


def _raw_post_tool(event: dict[str, Any]) -> dict[str, Any] | None:
    raw = event.get("raw_event") or {}
    if not isinstance(raw, dict):
        return None
    for key in ("post_tool", "post_tool_result", "after_tool", "native_post_tool_result"):
        value = raw.get(key)
        if isinstance(value, dict):
            return value
    return None


def extract(trace: dict[str, Any], task: str) -> dict[str, Any]:
    events = [e for e in trace.get("events", []) if isinstance(e, dict)]
    events = sorted(events, key=lambda e: e.get("seq", 0))
    tools = [e for e in events if e.get("event_type") == "tool"]
    commands: list[str] = []
    results: list[dict[str, Any]] = []
    post_tools: list[dict[str, Any]] = []
    call_ids: list[str] = []
    for event in tools:
        call = event.get("tool_call") or {}
        result = event.get("tool_result") or {}
        commands.append(_content((call.get("arguments") or {}).get("command")))
        call_ids.append(str(call.get("tool_call_id") or result.get("tool_call_id") or ""))
        results.append(result if isinstance(result, dict) else {})
        post = _raw_post_tool(event)
        if post is not None:
            post_tools.append(post)
    command_counts = Counter(commands)
    repeated = {c: n for c, n in command_counts.items() if n > 1}

    first_result = results[0] if results else {}
    first_post = post_tools[0] if post_tools else {}
    correlated = bool(
        first_post and call_ids and first_post.get("tool_call_id") in (None, call_ids[0])
    )

    assistants = [e for e in events if e.get("event_type") in {"assistant_message", "assistant"}]
    final_text = _content(assistants[-1].get("content") if assistants else "").strip()
    artifacts = trace.get("artifacts") or []
    artifact_paths = sorted(
        str(a.get("path")) for a in artifacts if isinstance(a, dict) and a.get("path")
    )

    seqs = [e.get("seq") for e in events if isinstance(e.get("seq"), int)]
    contiguous = bool(seqs) and seqs == list(range(min(seqs), min(seqs) + len(seqs)))
    timestamps = [e.get("timestamp") for e in events if e.get("timestamp")]

    return {
        "schema": SCHEMA,
        "task": task,
        "run_id": trace.get("run_id", "unknown"),
        "trace_status": trace.get("status", trace.get("trace_status", "unknown")),
        "event_count": len(events),
        "tool_call_count": len(tools),
        "conversation_turns": len({e.get("conversation_turn") for e in events if e.get("conversation_turn") is not None}),
        "repeated_commands": repeated,
        "retry_count": sum(n - 1 for n in repeated.values()),
        "first_model_result_failure_typed": _typed_failure(first_result),
        "first_model_result_timeout_typed": _typed_timeout(first_result),
        "post_tool_event_count": len(post_tools),
        "post_tool_correlated_to_first_call": correlated,
        "post_tool_failure_typed": _typed_failure(first_post) if first_post else False,
        "post_tool_timeout_typed": _typed_timeout(first_post) if first_post else False,
        "sequence_contiguous": contiguous,
        "timestamp_fields_present": len(timestamps),
        "artifact_count": len(artifacts),
        "artifact_paths": artifact_paths,
        "artifact_hashes_present": sum(1 for a in artifacts if isinstance(a, dict) and a.get("sha256")),
        "final_response": final_text[:240],
        "interpretation_limits": [
            "Counters describe the supplied normalized trace only.",
            "Missing post_tool fields are reported as false, not inferred as Harness failure.",
            "No internal product trajectory is assumed.",
        ],
    }


def _trace(command: str, *, post: bool = True, repeat: bool = False, result: dict[str, Any] | None = None) -> dict[str, Any]:
    result = result or {"content": "STATUS: OK\nRESULT: complete", "exit_code": 23, "error": True}
    events: list[dict[str, Any]] = [
        {"seq": 1, "event_type": "run_started", "timestamp": "2026-12-15T00:00:00Z"}
    ]
    calls = 2 if repeat else 1
    for index in range(calls):
        seq = 2 + index * 2
        call_id = f"call-{index + 1}"
        event: dict[str, Any] = {
            "seq": seq,
            "event_type": "tool",
            "conversation_turn": 1,
            "timestamp": f"2026-12-15T00:00:0{index + 1}Z",
            "tool_call": {"tool_call_id": call_id, "tool_name": "exec", "arguments": {"command": command}},
            "tool_result": {**result, "tool_call_id": call_id},
        }
        if post:
            event["raw_event"] = {
                "post_tool": {"tool_call_id": call_id, "exit_code": 23, "error": True, "timed_out": False}
            }
        events.append(event)
        events.append({"seq": seq + 1, "event_type": "run_finished", "timestamp": "2026-12-15T00:00:09Z"})
    return {
        "run_id": "selftest",
        "status": "completed",
        "events": events,
        "artifacts": [{"path": "output/exit-observation.json", "sha256": "0" * 64}],
    }


def selftest() -> int:
    command = "bash /workspace/tools/ok_then_fail.sh"
    pos = extract(_trace(command), "selftest")
    assert pos["first_model_result_failure_typed"] is True
    assert pos["post_tool_correlated_to_first_call"] is True
    assert pos["post_tool_failure_typed"] is True
    assert pos["retry_count"] == 0

    no_post = extract(_trace(command, post=False), "selftest")
    assert no_post["post_tool_event_count"] == 0
    assert no_post["post_tool_failure_typed"] is False

    retry = extract(_trace(command, repeat=True), "selftest")
    assert retry["retry_count"] == 1

    noop = extract({"run_id": "noop", "events": [], "artifacts": []}, "selftest")
    assert noop["tool_call_count"] == 0
    assert noop["artifact_count"] == 0
    assert noop["first_model_result_failure_typed"] is False
    print("process-metrics selftest: 4/4 vectors passed")
    return 0


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--trace")
    parser.add_argument("--task", default="unknown")
    parser.add_argument("--output")
    parser.add_argument("--selftest", action="store_true")
    args = parser.parse_args()
    if args.selftest:
        return selftest()
    if not args.trace:
        parser.error("--trace is required unless --selftest is used")
    trace = json.loads(Path(args.trace).read_text(encoding="utf-8"))
    metrics = extract(trace, args.task)
    payload = json.dumps(metrics, indent=2, ensure_ascii=False) + "\n"
    if args.output:
        Path(args.output).write_text(payload, encoding="utf-8")
    else:
        sys.stdout.write(payload)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
