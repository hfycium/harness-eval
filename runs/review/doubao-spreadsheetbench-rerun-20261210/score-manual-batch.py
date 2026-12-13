from __future__ import annotations

import hashlib
import json
import re
import subprocess
from pathlib import Path

ROOT = Path(__file__).resolve().parent
REPO = ROOT.parents[2]
CASE_BASE = REPO / "runs/isolated/spreadsheetbench-openai-workstation-prep-20261208/candidate-audit"
EVALUATOR = REPO / "public/spreadsheetbench/evaluation/evaluation.py"
EVALUATOR_SHA256 = "772a743f71105aecfd5bd439d4dfe88a5ed4b82887d063eb2b1920c5216a41a8"
ENTRIES = [
    ("115-31", "tc1", "doubao-manual-20261210-1101-115-31-tc1"),
    ("115-31", "tc2", "doubao-manual-20261210-1110-115-31-tc2"),
    ("115-31", "tc3", "doubao-manual-20261210-1118-115-31-tc3"),
    ("160-6", "tc1", "doubao-manual-20261210-1120-160-6-tc1"),
    ("160-6", "tc2", "doubao-manual-20261210-1122-160-6-tc2"),
    ("160-6", "tc3", "doubao-manual-20261210-1124-160-6-tc3"),
]


def sha256(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest()


def rel(path: Path) -> str:
    return path.resolve().relative_to(REPO).as_posix()


def main() -> None:
    if sha256(EVALUATOR) != EVALUATOR_SHA256:
        raise SystemExit("Pinned official evaluator SHA-256 mismatch")
    summary = []
    for task, tc, run_id in ENTRIES:
        case_source = CASE_BASE / "cases/candidates" / task / tc / "case.json"
        answer = CASE_BASE / "eval-side/answers" / task / tc / "answer.xlsx"
        index = int(tc[2:])
        output = ROOT / task / tc / f"{task}_{index}_output.xlsx"
        score_dir = ROOT / "official-scores" / task / tc
        score_dir.mkdir(parents=True, exist_ok=True)

        # The existing source case JSON contains a UTF-8 BOM. Keep the source intact
        # and give the scorer a normalized evaluator-side case snapshot.
        case = json.loads(case_source.read_text(encoding="utf-8-sig"))
        if task == "115-31":
            prepared = REPO / "runs/isolated/spreadsheetbench-cross-harness-unified-prep-20261209/cases" / task / tc
        else:
            prepared = REPO / "runs/review/doubao-pending-additional-20261210/spreadsheetbench" / task / tc
        input_file, prompt_file = prepared / "input.xlsx", prepared / "prompt.md"
        if sha256(input_file) != case.get("source_input_sha256"):
            raise SystemExit(f"Prepared input hash differs from evaluator case: {task} {tc}")
        if not prompt_file.is_file():
            raise SystemExit(f"Prepared prompt missing: {task} {tc}")
        normalized_case = score_dir / "case.json"
        normalized_case.write_text(json.dumps(case, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
        raw_score = score_dir / "score.json"
        args = [
            "uv", "run", "--python", "C:/Users/21157/.local/bin/python3.12.exe",
            "--with", "openpyxl==3.1.2", "--with", "numpy==1.26.4", "--with", "tqdm==4.66.4",
            "python", "automation开发/scorers/score-spreadsheetbench.py",
            "--case", rel(normalized_case), "--answer", rel(answer), "--recalculated-output", rel(output),
            "--evaluator", rel(EVALUATOR), "--evaluator-revision", f"sha256:{EVALUATOR_SHA256}",
            "--harness-id", "doubao-desktop-manual", "--run-id", run_id, "--output", rel(raw_score),
        ]
        proc = subprocess.run(args, cwd=REPO, capture_output=True, text=True, encoding="utf-8", errors="replace")
        (score_dir / "scorer-stdout.txt").write_text(proc.stdout, encoding="utf-8")
        (score_dir / "scorer-stderr.txt").write_text(proc.stderr, encoding="utf-8")
        if not raw_score.is_file() or proc.returncode not in (0, 1):
            raise SystemExit(f"Scorer error for {task} {tc}: exit={proc.returncode}; see stderr")

        # Preserve the scorer's raw JSON. Its Windows absolute paths are not always
        # valid JSON escapes; produce a parseable linked copy with repository paths.
        raw_text = raw_score.read_text(encoding="utf-8-sig")
        parseable = re.sub(r'(?m)^(\s*)"path":.*$', r'\1"path": "PATH_PLACEHOLDER",', raw_text)
        record = json.loads(parseable)
        record["evaluator"]["path"] = rel(EVALUATOR)
        record["answer"]["path"] = rel(answer)
        record["output"]["path"] = rel(output)
        record["run_id_kind"] = "evaluator_assigned_archive_id; product conversation id unavailable"
        record["raw_score_ref"] = rel(raw_score)
        linked = score_dir / "score-with-archive-run-id.json"
        linked.write_text(json.dumps(record, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
        if record["status"] == "passed" and proc.returncode != 0:
            raise SystemExit(f"Inconsistent scorer exit/status for {task} {tc}")
        if record["status"] == "failed" and proc.returncode != 1:
            raise SystemExit(f"Inconsistent scorer exit/status for {task} {tc}")
        summary.append({"task": task, "case": tc, "status": record["status"], "run_id": run_id,
                        "output_sha256": record["output"]["sha256"], "scorer_exit": proc.returncode})

    agg = ROOT / "official-scores/160-6/task-score.json"
    score_refs = [rel(ROOT / "official-scores/160-6" / tc / "score-with-archive-run-id.json") for tc in ("tc1", "tc2", "tc3")]
    subprocess.run([
        "C:/Users/21157/.local/bin/python3.12.exe", "automation开发/scorers/aggregate-spreadsheetbench-task.py",
        "--task-id", "160-6", "--scores", *score_refs, "--output", rel(agg),
    ], cwd=REPO, check=True)
    print(json.dumps({"official_evaluator_sha256": EVALUATOR_SHA256, "instances": summary}, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
