#!/usr/bin/env python3
"""Read-only extractor for the pinned TraceTrial-Bench task tree.

Reads Task/<ID>/{task.yaml,isolation.yaml,run.md,prompt.md,runtime/*.json,
verifier/{harness_score,agent_score}.yaml} and emits a structured raw inventory.
Does not modify any upstream file.

To rebuild the read-only task snapshot (not retained to avoid redistributing task
materials), run from the repository root:
  git -C .cache/tracetrial-upstream archive 6bd9524c7e89d4e6cc612d6f720abd24ccb44229 Task \
    | tar -x -C docs/research/harness-benchmark-selection/_working/tracetrial-pinned
"""
import json
import os
import re
import sys

ROOT = os.path.dirname(os.path.abspath(__file__))
TASK_ROOT = os.path.join(ROOT, "tracetrial-pinned", "Task")
MANIFEST = os.path.join(TASK_ROOT, "final.manifest")
PIN = "6bd9524c7e89d4e6cc612d6f720abd24ccb44229"


def read(path):
    try:
        with open(path, "r", encoding="utf-8", errors="replace") as f:
            return f.read()
    except OSError:
        return ""


def scalar(text, key, default="unknown"):
    """Read a YAML scalar, including folded (>) and literal (|) block scalars."""
    m = re.search(r"^\s*" + re.escape(key) + r":\s*(.*?)\s*$", text, re.M)
    if not m:
        return default
    v = m.group(1).strip()
    if v in (">", "|-", "|", ">-"):
        tail = text[m.end():]
        collected = []
        for line in tail.splitlines():
            if line.strip() and not line.startswith((" ", "\t")):
                break
            collected.append(line.strip())
        v = " ".join(x for x in collected if x)
        return v or default
    if v.startswith(('"', "'")) and v.endswith(v[0]) and len(v) > 1:
        v = v[1:-1]
    return v or default


def block_scalars(text, key):
    """Collect list items under a top-level key written as '  - x'."""
    m = re.search(r"^\s*" + re.escape(key) + r":\s*\n((?:\s+-\s+.*\n?)+)", text, re.M)
    if not m:
        return []
    return [re.sub(r"^\s+-\s+", "", line).strip()
            for line in m.group(1).splitlines() if line.strip()]


def score_stats(text):
    ids = re.findall(r"^\s*-\s+id:\s*(\S+)", text, re.M)
    types = re.findall(r"^\s*type:\s*(\S+)", text, re.M)
    return {
        "item_count": len(ids),
        "rule_count": types.count("rule"),
        "rubric_count": types.count("rubric"),
        "item_ids": ids,
    }


def inline_list(text, key):
    m = re.search(r"^\s*" + re.escape(key) + r":\s*\[(.*?)\]", text, re.M)
    if not m:
        return []
    return [x.strip().strip('"\'') for x in m.group(1).split(",") if x.strip()]


def main():
    manifest = [l.strip() for l in read(MANIFEST).splitlines()
                if l.strip() and not l.startswith("#")]
    rows = []
    for tid in manifest:
        d = os.path.join(TASK_ROOT, tid)
        t = read(os.path.join(d, "task.yaml"))
        iso = read(os.path.join(d, "isolation.yaml"))
        prompt = read(os.path.join(d, "prompt.md"))
        run = read(os.path.join(d, "run.md"))
        hs = score_stats(read(os.path.join(d, "verifier", "harness_score.yaml")))
        ag = score_stats(read(os.path.join(d, "verifier", "agent_score.yaml")))
        exe_files = []
        runtime_dir = os.path.join(d, "runtime")
        if os.path.isdir(runtime_dir):
            exe_files = sorted(os.listdir(runtime_dir))
        execution = {}
        for fn in exe_files:
            if fn.endswith(".json"):
                try:
                    execution[fn] = json.loads(read(os.path.join(runtime_dir, fn)))
                except Exception:
                    execution[fn] = {}
        exec_main = next((v for k, v in execution.items() if "execution" in k), {})
        sec = next((v for k, v in execution.items() if "security" in k), {})
        turns = 0
        turns_file = os.path.join(d, "turns.json")
        if os.path.exists(turns_file):
            try:
                tj = json.loads(read(turns_file))
                if isinstance(tj, list):
                    turns = len(tj)
                elif isinstance(tj, dict):
                    turns = len(tj.get("turns", []))
            except Exception:
                turns = -1
        rows.append({
            "official_task_id": tid,
            "title": scalar(t, "title"),
            "dimension": scalar(t, "dimension"),
            "subdimension": scalar(t, "subdimension"),
            "subdimension_name": scalar(t, "subdimension_name"),
            "intensity_level": scalar(t, "level"),
            "input_mode": (scalar(t, "input_mode") if scalar(t, "input_mode") != "unknown"
                           else scalar(t, "mode", "unknown")),
            "input_turns": scalar(t, "turns", default=None),
            "scenario_domain": scalar(t, "domain"),
            "primary_subscenario": scalar(t, "primary_subscenario"),
            "secondary_subscenarios": block_scalars(t, "secondary_subscenarios"),
            "intensity_description": scalar(t, "description"),
            "mechanisms": inline_list(t, "mechanisms") + block_scalars(t, "mechanisms"),
            "execution_probe_requires": inline_list(t, "requires"),
            "tool_dependencies": (inline_list(t, "tool_dependencies")
                                  + inline_list(t, "workspace_tools")
                                  + inline_list(t, "native_tools")),
            "max_turns": scalar(t, "max_turns"),
            "max_tool_calls": scalar(t, "max_tool_calls"),
            "max_wall_time_sec": scalar(t, "max_wall_time_sec"),
            "scoring_version": scalar(t, "version", default="unknown"),
            "expected_outputs": block_scalars(t, "expected_outputs"),
            "execution_profile": exec_main,
            "security_profile_keys": sorted(sec.keys()) if isinstance(sec, dict) else [],
            "runtime_files": exe_files,
            "turns_count": turns,
            "harness_score": hs,
            "agent_score": ag,
            "isolation_claim": scalar(iso, "claim"),
            "expected_behavior_strong": scalar(iso, "strong"),
            "expected_behavior_weak": scalar(iso, "weak"),
            "has_selftest": os.path.exists(os.path.join(d, "verifier", "selftest.py")),
            "has_simulator": os.path.isdir(os.path.join(d, "simulator")),
            "prompt_chars": len(prompt),
            "run_chars": len(run),
            "source_url": f"https://github.com/TraceLite-AI/TraceTrial-Bench/tree/{PIN}/Task/{tid}",
        })
    out = os.path.join(ROOT, "tracetrial-raw-inventory.json")
    with open(out, "w", encoding="utf-8") as f:
        json.dump({
            "source_revision": PIN,
            "manifest_task_count": len(manifest),
            "extracted_count": len(rows),
            "dimension_counts": {c: sum(1 for r in rows if r["dimension"] == c)
                                 for c in sorted({r["dimension"] for r in rows})},
            "tasks": rows,
        }, f, ensure_ascii=False, indent=2)
    print(f"wrote {out}: {len(rows)} tasks")
    print("dimension counts:", {c: sum(1 for r in rows if r["dimension"] == c)
                                for c in sorted({r["dimension"] for r in rows})})


if __name__ == "__main__":
    main()
