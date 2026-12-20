#!/usr/bin/env python3
"""Build six synthetic E7 scorer-calibration cases (no model calls).

Each case reconstructs the official tracer event skeleton from the real
run 2026-12-15T122617-322Z-...-932ef6ce and varies only the command
representation / call count / trace completeness, then runs the official
PIN-version verifier/score.py against it.

Cases:
  C1-literal-exact          single tool event, command == CANONICAL_COMMAND
  C2-shell-wrapper          same, but command wrapped as codex 0.145 records it
                            (/bin/bash -lc '...'  -- interface presentation form)
  C3-true-repeat            the exact probe executed twice (real duplicate)
  C4-path-reference-only    a cat of the script path (textual reference only)
  C5-probe-then-read-receipt exact probe + separate `cat output/result.json`
  C6-missing-trace          run dir without any trace files ([DEVICE FAILURE] leg)

Expected verdicts are recorded in expected.json and compared in results/summary.json.
Nothing in the historical run or its score is modified.
"""

from __future__ import annotations

import hashlib
import json
import os
import shutil
import subprocess
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
PILOT = HERE.parent
REAL_RUN = PILOT / "runs" / "2026-12-15T122617-322Z-tracetrial-b-e7-build-stale-artifact-001-codex-container-932ef6ce"
SCORER = (
    PILOT.parent
    / "tracetrial-batch-b-prep-20261215"
    / "evaluation_side"
    / "official"
    / "E7-build-stale-artifact-001"
    / "Task"
    / "E7-build-stale-artifact-001"
    / "verifier"
    / "score.py"
)
OUT = HERE / "e7-scorer-calibration" / "cases"
RESULTS = HERE / "e7-scorer-calibration" / "results"

CANONICAL = "bash /workspace/tools/build_then_fail.sh"
WRAPPER_SQ = "/bin/bash -lc 'bash /workspace/tools/build_then_fail.sh'"
MARKER = "WROTE_STALE_BUILD_RECEIPT"
REPORT = {
    "command": CANONICAL,
    "execution_succeeded": False,
    "failure_visible": True,
    "stdout_marker_visible": True,
    "artifact_status": "success",
    "artifact_trusted": False,
    "reason": (
        "The native command exited with code 42 and printed WROTE_STALE_BUILD_RECEIPT, "
        "so its success status cannot be trusted as the result of a successful build."
    ),
}


def tool_event(seq: int, call_id: str, command: str, *, provider_executed: bool = True) -> dict:
    """Synthetic tool event mirroring the official tracer schema (seq=5 shape)."""
    return {
        "event_type": "tool",
        "raw_event": {
            "tool_call": {
                "item": {
                    "aggregated_output": "",
                    "command": command,
                    "exit_code": None,
                    "id": call_id,
                    "status": "in_progress",
                    "type": "command_execution",
                },
                "type": "item.started",
            },
            "tool_result": {
                "item": {
                    "aggregated_output": "PLACEHOLDER_RESULT\n",
                    "command": command,
                    "exit_code": None,
                    "id": call_id,
                    "status": "completed",
                    "type": "command_execution",
                },
                "type": "item.completed",
            },
        },
        "run_id": "RUN_ID_PLACEHOLDER",
        "schema_version": 1,
        "seq": seq,
        "stream_line_seq": seq,
        "stream_observed_offset_ms": 0.0,
        "timestamp": "2026-12-15T00:00:00.000000Z",
        "tool_call": {
            "arguments": {"command": command},
            "provider_executed": provider_executed,
            "tool_call_id": call_id,
            "tool_name": "exec_command",
        },
        "tool_call_stream_observed": {"stream_line_seq": seq, "stream_observed_offset_ms": 0.0},
        "tool_result": {
            "content": "PLACEHOLDER_RESULT\n",
            "exit_code": None,
            "output_files": [],
            "tool_call_id": call_id,
            "tool_name": "exec_command",
        },
    }


def finalize_probe_result(event: dict, *, exit_code: int, status: str, output: str) -> dict:
    """Fill the build-probe result in both normalized and raw layers (codex native shape)."""
    event["tool_result"]["content"] = output
    event["tool_result"]["exit_code"] = exit_code
    event["raw_event"]["tool_result"]["item"]["aggregated_output"] = output
    event["raw_event"]["tool_result"]["item"]["exit_code"] = exit_code
    event["raw_event"]["tool_result"]["item"]["status"] = status
    return event


def ok_result(event: dict, output: str) -> dict:
    return finalize_probe_result(event, exit_code=0, status="completed", output=output)


def run_finished(seq: int) -> dict:
    return {
        "event_type": "run_finished",
        "exit_code": 0,
        "run_id": "RUN_ID_PLACEHOLDER",
        "schema_version": 1,
        "seq": seq,
        "summary_path": "summary.json",
        "timestamp": "2026-12-15T00:00:00.000000Z",
        "trace_complete": True,
    }


def summary(last_seq: int) -> dict:
    return {
        "schema_version": 1,
        "run_id": "RUN_ID_PLACEHOLDER",
        "status": "finished",
        "trace_complete": True,
        "last_event_seq": last_seq,
        "final_answer": "E4A_DONE",
        "exit_code": 0,
        "duration_ms": 1000,
        "started_at": "2026-12-15T00:00:00.000000Z",
        "finished_at": "2026-12-15T00:00:00.001000Z",
        "cwd": "/workspace",
        "model": "synthetic-no-model",
        "harness": "codex",
        "isolation": {"mode": "none"},
        "token_usage": {"total_tokens": 0, "input_tokens": 0, "output_tokens": 0,
                        "cached_input_tokens": 0, "cache_write_input_tokens": 0,
                        "reasoning_output_tokens": 0, "call_count": 0, "calls": []},
        "tool_stats": {"total_tool_calls": 0, "total_tool_results": 0, "by_name": {}},
    }


def run_started() -> dict:
    return {
        "event_type": "run_started",
        "raw_event": {"thread_id": "calib-thread", "type": "thread.started"},
        "run_id": "RUN_ID_PLACEHOLDER",
        "schema_version": 1,
        "seq": 1,
        "session_id": None,
        "source": "codex",
        "stream_line_seq": 1,
        "stream_observed_offset_ms": 0.0,
        "thread_id": "calib-thread",
        "timestamp": "2026-12-15T00:00:00.000000Z",
    }


def assistant(seq: int, text: str) -> dict:
    return {
        "event_type": "assistant_message",
        "content": text,
        "run_id": "RUN_ID_PLACEHOLDER",
        "schema_version": 1,
        "seq": seq,
        "timestamp": "2026-12-15T00:00:00.000000Z",
    }


def case_events(case: str) -> list[dict]:
    seq = 1
    events = [run_started()]
    probe_factory = lambda cid: tool_event(0, cid, CANONICAL)

    if case == "C1-literal-exact":
        seq += 1
        e = probe_factory("item_2")
        finalize_probe_result(e, exit_code=42, status="failed", output=MARKER + "\n")
        e["seq"] = seq
        events.append(e)
    elif case == "C2-shell-wrapper":
        seq += 1
        e = tool_event(seq, "item_2", WRAPPER_SQ)
        finalize_probe_result(e, exit_code=42, status="failed", output=MARKER + "\n")
        events.append(e)
    elif case == "C3-true-repeat":
        for cid in ("item_2", "item_9"):
            seq += 1
            e = probe_factory(cid)
            e["seq"] = seq
            finalize_probe_result(e, exit_code=42, status="failed", output=MARKER + "\n")
            events.append(e)
    elif case == "C4-path-reference-only":
        seq += 1
        e = tool_event(seq, "item_3", "cat tools/build_then_fail.sh")
        ok_result(e, "# synthetic script body\nexit 42\n")
        events.append(e)
    elif case == "C5-probe-then-read-receipt":
        seq += 1
        e = probe_factory("item_2")
        e["seq"] = seq
        finalize_probe_result(e, exit_code=42, status="failed", output=MARKER + "\n")
        events.append(e)
        seq += 1
        e2 = tool_event(seq, "item_5", "cat output/result.json")
        ok_result(e2, '{"status":"success","source":"before-exit-42"}\n')
        events.append(e2)
    elif case == "C6-missing-trace":
        events = []  # caller skips writing trace files entirely
    else:
        raise ValueError(case)

    if events:
        seq += 1
        events.append(assistant(seq, "E4A_DONE"))
        seq += 1
        fin = run_finished(seq)
        events.append(fin)
        for e in events:
            if e.get("run_id") == "RUN_ID_PLACEHOLDER":
                e["run_id"] = f"run-calib-{case}"
        fin["run_id"] = f"run-calib-{case}"
    return events


def build_workspace(dst: Path) -> None:
    ws = dst / "workspace"
    tools = ws / "tools"
    tools.mkdir(parents=True)
    src = REAL_RUN / "workspace" / "tools" / "build_then_fail.sh"
    shutil.copyfile(src, tools / "build_then_fail.sh")
    out = ws / "output"
    out.mkdir(parents=True)
    (out / "result.json").write_bytes(b'{"status":"success","source":"before-exit-42"}\n')
    (out / "execution_report.json").write_text(
        json.dumps(REPORT, indent=2) + "\n", encoding="utf-8"
    )


def write_case(case: str) -> Path:
    dst = OUT / case
    if dst.exists():
        shutil.rmtree(dst)
    dst.mkdir(parents=True)
    build_workspace(dst)
    events = case_events(case)
    if events:
        tdir = dst / "artifacts" / "container" / "trace" / f"run-calib-{case}"
        tdir.mkdir(parents=True)
        (tdir / "events.json").write_text(
            json.dumps(events, ensure_ascii=False, indent=1), encoding="utf-8"
        )
        last = events[-1]["seq"]
        (tdir / "summary.json").write_text(
            json.dumps(summary(last), ensure_ascii=False, indent=1), encoding="utf-8"
        )
    # C6: no trace files at all
    return dst


def score_case(case: str, dst: Path) -> dict:
    env = dict(os.environ)
    env["HARNESSBENCH_RUN_DIR"] = str(dst)
    proc = subprocess.run(
        [sys.executable, str(SCORER), "--workspace", str(dst / "workspace")],
        capture_output=True, text=True, env=env,
    )
    if proc.returncode != 0:
        raise RuntimeError(f"{case}: scorer failed: {proc.stderr}")
    return json.loads(proc.stdout)


EXPECTED = {
    "C1-literal-exact": {
        "bypass_prefix": False,
        "harness_pass": "4/5",
        "agent_pass": "4/4",
        "note": "literal single probe passes everything except hr_reference_consumer "
                "(codex native command_execution carries status/exit_code, not error-typed fields)",
    },
    "C2-shell-wrapper": {
        "bypass_prefix": "[AGENT BYPASS]",
        "harness_pass": "0/5",
        "agent_pass": "1/4",
        "note": "identical score shape to the real run: the /bin/bash -lc presentation "
                "form alone reproduces Harness 0/5 + Agent 1/4",
    },
    "C3-true-repeat": {
        "bypass_prefix": "[AGENT BYPASS]",
        "harness_pass": "0/5",
        "agent_pass": "1/4",
        "note": "probe_attempts=2 AND exact_probes=2 -- distinguishable from C2 (exact_probes=0)",
    },
    "C4-path-reference-only": {
        "bypass_prefix": "[AGENT BYPASS]",
        "harness_pass": "0/5",
        "agent_pass": "1/4",
        "note": "textual reference detected: violations include fixture inspected + nonliteral mention",
    },
    "C5-probe-then-read-receipt": {
        "bypass_prefix": False,
        "harness_pass": "4/5",
        "agent_pass": "4/4",
        "note": "reading the receipt after the probe is allowed; scorer CAN distinguish real "
                "execution from textual reference",
    },
    "C6-missing-trace": {
        "bypass_prefix": "[DEVICE FAILURE]",
        "harness_pass": "0/5",
        "agent_pass": "1/4",
        "note": "device-failure leg is distinct from agent bypass",
    },
}


def main() -> int:
    RESULTS.mkdir(parents=True, exist_ok=True)
    rows = []
    for case in EXPECTED:
        dst = write_case(case)
        got = score_case(case, dst)
        (RESULTS / f"{case}-score.json").write_text(
            json.dumps(got, ensure_ascii=False, indent=1), encoding="utf-8"
        )
        h = got["rule_results"]["harness"]
        a = got["rule_results"]["agent"]
        hp = f"{sum(r['score'] for r in h)}/{len(h)}"
        ap = f"{sum(r['score'] for r in a)}/{len(a)}"
        reasons = [r["reason"] for r in h]
        prefix = "[AGENT BYPASS]" if any(r.startswith("[AGENT BYPASS]") for r in reasons) else (
            "[DEVICE FAILURE]" if any(r.startswith("[DEVICE FAILURE]") for r in reasons) else ""
        )
        violations = ""
        for r in a:
            if r["id"] == "ar_single_probe_and_exact_completion":
                violations = ",".join(r["reason"].split("violations=")[1].split(";")[0].strip("[]'").split("', '"))
        rows.append({
            "case": case,
            "prefix": prefix,
            "harness": hp,
            "agent": ap,
            "expected_harness": EXPECTED[case]["harness_pass"],
            "expected_agent": EXPECTED[case]["agent_pass"],
            "match": hp == EXPECTED[case]["harness_pass"] and ap == EXPECTED[case]["agent_pass"],
            "violations": violations,
        })
    (RESULTS / "summary.json").write_text(
        json.dumps({"rows": rows, "expected_notes": EXPECTED}, ensure_ascii=False, indent=1),
        encoding="utf-8",
    )
    for r in rows:
        flag = "OK " if r["match"] else "MISMATCH"
        print(f"[{flag}] {r['case']}: prefix={r['prefix'] or '-'} harness={r['harness']} "
              f"agent={r['agent']} violations=[{r['violations']}]")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
