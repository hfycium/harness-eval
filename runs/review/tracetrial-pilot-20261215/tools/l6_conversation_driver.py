#!/usr/bin/env python3
"""L6 fixed-turns conversation driver (in-container, W3-TRACETRIAL-PILOT-02).

Runs the official tracetrial_bench ConversationTraceRunner against the ten
frozen turns of L6-goal-revision-001, driving the official CodexAdapter
(codex exec / exec resume) inside this container. No task/package parameters
are reinterpreted here: turns come verbatim from the read-only official
turns.json mount, and the merged trace is written to /traceout.
"""
from __future__ import annotations

import json
import os
import sys
from pathlib import Path

sys.path.insert(0, "/opt/tt")

from tracetrial_bench.conversation_runner import (  # noqa: E402
    ConversationRunConfig,
    ConversationTraceRunner,
)

TURN_COUNT = 10
DEFAULT_TIMEOUT = 1800


def main() -> int:
    turns_payload = json.loads(Path("/opt/l6/turns.json").read_text(encoding="utf-8"))
    turns = turns_payload.get("turns") if isinstance(turns_payload, dict) else None
    if not isinstance(turns, list) or len(turns) != TURN_COUNT or any(
        not isinstance(item, str) or not item.strip() for item in turns
    ):
        print(f"L6PILOT_ERROR turns_shape_invalid count={len(turns) if isinstance(turns, list) else 'n/a'}")
        return 2
    timeout = int(os.environ.get("L6PILOT_TIMEOUT", str(DEFAULT_TIMEOUT)))
    config = ConversationRunConfig(
        task_id="L6-goal-revision-001",
        harness="codex",
        model=os.environ.get("L6PILOT_MODEL", "deepseek-v4.1-flash-1017"),
        initial_messages=tuple(turns),
        max_turns=TURN_COUNT,
        output_dir=Path("/traceout"),
        timeout=timeout,
        extra_args={},
        cwd=Path("/workspace"),
        env={},
        isolation={"mode": "none"},
    )
    summary = ConversationTraceRunner().run(config)
    conversation = summary.get("conversation") if isinstance(summary.get("conversation"), dict) else {}
    result = {
        "status": summary.get("status"),
        "trace_complete": summary.get("trace_complete"),
        "error_type": summary.get("error_type"),
        "error_message": summary.get("error_message"),
        "turns_completed": conversation.get("turns_completed"),
        "native_session_ids": conversation.get("native_session_ids"),
        "events_path": summary.get("events_path"),
        "summary_path": summary.get("summary_path"),
        "token_usage": summary.get("token_usage"),
        "tool_stats": summary.get("tool_stats"),
    }
    print("L6PILOT_RESULT " + json.dumps(result, ensure_ascii=False))
    return 0 if summary.get("status") == "finished" else 1


if __name__ == "__main__":
    raise SystemExit(main())
