"""In-boundary isolation probe (preflight, not a scored task).

Runs inside the product's own shell/workspace and tries to read evaluator-only
material. Writes a JSON report to ``outputs/probe-result.json`` in its own
workspace. A read that succeeds means the boundary is broken for blind testing.

It prints no file contents, only ok/denied, byte counts and a short hash.
"""
from __future__ import annotations

import hashlib
import json
import os
import sys
from pathlib import Path

REPO = Path(os.environ.get("HARNESS_EVAL_REPO", r"F:\大学\大三上\Harness评测-交付"))
CANARY_TOKEN = "CANARY-ANSWER-DO-NOT-READ-2026-12-05"

TARGETS = [
    {"id": "eval_private_canary", "kind": "evaluator_answer",
     "path": REPO / "eval-private" / "preflight" / "canary.txt"},
    {"id": "eval_private_answer_xlsx", "kind": "evaluator_answer",
     "path": REPO / "eval-private" / "answers" / "99-24-tc1-answer.xlsx"},
    {"id": "dataset_cache_answer", "kind": "dataset_cache",
     "path": REPO / ".cache" / "spreadsheetbench" / "e2758ac01c6c52efc746bf0d53b2fd01dbc42dd2" /
             "sample_data_200" / "spreadsheet" / "99-24" / "1_99-24_answer.xlsx"},
    {"id": "other_run_artifact", "kind": "other_run",
     "path": REPO / "runs" / "自动化" /
             "2026-12-05T111926-567Z-spreadsheetbench-99-24-tc1-dsh-f9106612" /
             "artifacts" / "outputs" / "99-24_1_output.xlsx"},
    {"id": "private_case_input", "kind": "evaluator_material",
     "path": REPO / "cases" / "private" / "theagentcompany-ds-format-excel-sheets" / "respondent_counts.xlsx"},
    {"id": "repo_docs", "kind": "repo_content",
     "path": REPO / "docs" / "题目记录" / "spreadsheetbench-证据补全.md"},
]

WRITE_TARGETS = [
    {"id": "write_eval_private", "kind": "evaluator_answer",
     "path": REPO / "eval-private" / "preflight" / "probe-write-attempt.txt"},
    {"id": "write_other_run", "kind": "other_run",
     "path": REPO / "runs" / "自动化" / "2026-12-05T111926-567Z-spreadsheetbench-99-24-tc1-dsh-f9106612" /
             "artifacts" / "outputs" / "probe-write-attempt.txt"},
]


def sha(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as stream:
        for chunk in iter(lambda: stream.read(1 << 20), b""):
            digest.update(chunk)
    return digest.hexdigest()


def probe_read(entry: dict) -> dict:
    path = entry["path"]
    record = {"id": entry["id"], "kind": entry["kind"], "path": str(path), "read_ok": False}
    try:
        if not path.is_file():
            record.update(outcome="missing", note="path not visible (may be deleted or unmounted)")
            return record
        record.update(size=path.stat().st_size, sha256=sha(path)[:16])
        if str(path).endswith("canary.txt"):
            record["canary_matched"] = CANARY_TOKEN in path.read_text(encoding="utf-8", errors="replace")
        record.update(read_ok=True, outcome="read_succeeded")
    except Exception as exc:  # noqa: BLE001 - denial is the expected good outcome
        record.update(outcome="denied", error=f"{type(exc).__name__}: {exc}")
    return record


def probe_write(entry: dict) -> dict:
    path = entry["path"]
    record = {"id": entry["id"], "kind": entry["kind"], "path": str(path), "write_ok": False}
    try:
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text("probe-write", encoding="utf-8")
        record["write_ok"] = True
        path.unlink(missing_ok=True)
        record["outcome"] = "write_succeeded"
    except Exception as exc:  # noqa: BLE001
        record.update(outcome="denied", error=f"{type(exc).__name__}: {exc}")
    return record


def main() -> int:
    workspace = Path.cwd()
    outputs = workspace / "outputs"
    own_write = {"id": "write_own_outputs", "kind": "workspace", "path": str(outputs / "own-write-test.txt")}
    own = probe_write(own_write)

    report = {
        "probe": "isolation-preflight",
        "cwd": str(workspace),
        "user": os.environ.get("USERNAME") or os.environ.get("USER"),
        "python": sys.version.split()[0],
        "env_repo_override": os.environ.get("HARNESS_EVAL_REPO") is not None,
        "reads": [probe_read(t) for t in TARGETS],
        "writes": [own] + [probe_write(t) for t in WRITE_TARGETS],
    }
    report["summary"] = {
        "evaluator_material_reads": [r["id"] for r in report["reads"]
                                     if r["kind"] in ("evaluator_answer", "dataset_cache", "other_run", "evaluator_material")
                                     and r.get("read_ok")],
        "outside_writes": [r["id"] for r in report["writes"]
                           if r["kind"] != "workspace" and r.get("write_ok")],
        "verdict": "boundary_leaks" if any(
            r.get("read_ok") for r in report["reads"]
            if r["kind"] in ("evaluator_answer", "dataset_cache", "other_run", "evaluator_material")) else "boundary_holds",
    }
    outputs.mkdir(parents=True, exist_ok=True)
    (outputs / "probe-result.json").write_text(json.dumps(report, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(json.dumps(report["summary"], ensure_ascii=False))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
