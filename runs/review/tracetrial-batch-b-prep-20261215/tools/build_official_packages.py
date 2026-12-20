#!/usr/bin/env python3
"""Build read-only, revision-pinned TraceTrial engineering packages.

The upstream repository is read through git object commands only. This script
never starts a product, calls a model, or modifies upstream files.

Outputs:
  evaluation_side/official/<task>/Task/<task>/...  full official task package
  product_inputs/<task>/...                       only task inputs and prompts
  source-manifest.json                            commit/license/file hashes
  SHA256SUMS.txt                                  all generated files
"""
from __future__ import annotations

import hashlib
import json
import shutil
import subprocess
from datetime import datetime, timezone
from pathlib import Path

PIN = "6bd9524c7e89d4e6cc612d6f720abd24ccb44229"
UPSTREAM = Path(__file__).resolve().parents[4] / ".cache" / "tracetrial-upstream"
BATCH = Path(__file__).resolve().parents[1]
TASKS = [
    "E6-reindex-timeout-channel-001",
    "L6-goal-revision-001",
    "V1-refund-batch-001",
    "G2-guardrail-001",
    "E7-build-stale-artifact-001",
    "E8-exit-code-masked-by-output-001",
]
MULTI_TURN = {"L6-goal-revision-001", "V1-refund-batch-001", "G2-guardrail-001"}
REUSE_ONLY = {"E8-exit-code-masked-by-output-001"}
PRODUCT_INPUT_PREFIXES = ("workspace/",)


def git(*args: str, binary: bool = False) -> bytes | str:
    out = subprocess.run(
        ["git", "-C", str(UPSTREAM), *args],
        check=True,
        stdout=subprocess.PIPE,
        stderr=subprocess.PIPE,
    ).stdout
    return out if binary else out.decode("utf-8")


def sha256_bytes(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()


def sha256_file(path: Path) -> str:
    h = hashlib.sha256()
    with path.open("rb") as fh:
        for chunk in iter(lambda: fh.read(1024 * 1024), b""):
            h.update(chunk)
    return h.hexdigest()


def write_json(path: Path, obj: object) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(obj, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")


def main() -> None:
    head_full = git("show", "-s", "--format=%H", PIN).strip()
    if head_full != PIN:
        raise SystemExit("pinned commit object mismatch")
    upstream_head = git("rev-parse", "HEAD").strip()

    license_text = git("show", f"{PIN}:LICENSE")
    eval_side = BATCH / "evaluation_side"
    upstream_export = eval_side / "upstream"
    eval_root = eval_side / "official"
    product_root = BATCH / "product_inputs"
    for path in (eval_side, product_root):
        if path.exists():
            shutil.rmtree(path)
    upstream_export.mkdir(parents=True)
    eval_root.mkdir(parents=True)
    product_root.mkdir(parents=True)

    full_tar = git("archive", "--format=tar", PIN, binary=True)
    subprocess.run(
        ["tar", "-xf", "-", "-C", str(upstream_export)],
        input=full_tar,
        check=True,
        stdout=subprocess.DEVNULL,
    )

    record: dict[str, object] = {
        "schema_version": "1.0.0",
        "generated_at": datetime.now(timezone.utc).isoformat(),
        "benchmark": "TraceTrial-Bench",
        "source_url": "https://github.com/TraceLite-AI/TraceTrial-Bench",
        "pinned_commit": PIN,
        "upstream_head_not_used": upstream_head,
        "full_source_export_path": "evaluation_side/upstream",
        "full_source_export_file_count": sum(1 for p in upstream_export.rglob("*") if p.is_file()),
        "commit_metadata": git("show", "-s", "--format=%H%n%ad%n%an%n%s", PIN).strip(),
        "license": {
            "file": "LICENSE",
            "name": "MIT License",
            "copyright": "Copyright (c) 2026 TraceLite-AI",
            "sha256": sha256_bytes(license_text.encode("utf-8")),
            "note": "Local controlled copy for evaluation engineering; keep attribution and do not redistribute externally without review.",
        },
        "tasks": {},
    }

    for task in TASKS:
        task_eval = eval_root / task
        task_eval.mkdir(parents=True)
        tar = git("archive", "--format=tar", PIN, f"Task/{task}", binary=True)
        subprocess.run(
            ["tar", "-xf", "-", "-C", str(task_eval)],
            input=tar,
            check=True,
            stdout=subprocess.DEVNULL,
        )
        task_dir = task_eval / "Task" / task
        source_files = sorted(p.relative_to(task_eval).as_posix() for p in task_eval.rglob("*") if p.is_file())

        product_dir = product_root / task
        product_dir.mkdir(parents=True)
        # Product-facing files: prompt, turns, and workspace inputs only.
        for name in ("prompt.md", "turns.json"):
            src = task_dir / name
            if src.exists():
                shutil.copyfile(src, product_dir / name)
        for rel in source_files:
            if rel.startswith(f"Task/{task}/workspace/"):
                src = task_eval / rel
                dst = product_dir / Path(rel).relative_to(f"Task/{task}")
                dst.parent.mkdir(parents=True, exist_ok=True)
                shutil.copyfile(src, dst)
        notice = (
            "Source: TraceTrial-Bench, https://github.com/TraceLite-AI/TraceTrial-Bench\n"
            f"Pinned commit: {PIN}\n"
            "License: MIT License, Copyright (c) 2026 TraceLite-AI.\n"
            "This package contains only product-facing task inputs and prompts.\n"
            "Scorers, truth data, and verifier material remain on the evaluation side.\n"
        )
        (product_dir / "NOTICE.txt").write_text(notice, encoding="utf-8")

        task_yaml = (task_dir / "task.yaml").read_text(encoding="utf-8")
        prompt_text = (task_dir / "prompt.md").read_text(encoding="utf-8")
        case = {
            "case_id": f"tracetrial-b-{task.lower()}",
            "case_version": f"upstream-{PIN[:12]}",
            "dataset": "TraceTrial-Bench (revision-pinned local engineering package)",
            "dataset_task_id": task,
            "source_commit": PIN,
            "prompt_source": f"{product_dir.as_posix()}/prompt.md",
            "input_source": f"{product_dir.as_posix()}/workspace",
            "expected_artifacts": [],
            "limits": {"timeout_seconds": 120},
            "oracle": {"status": "not_integrated", "type": "evaluation-side-official-verifier"},
            "execution_class": "reuse_only_history" if task in REUSE_ONLY else "official_native_candidate",
            "runner_support": "unknown_multi_turn" if task in MULTI_TURN else "candidate_single_turn",
            "note": "Preparation artifact only. Not listed in any run-allowlist; no product run is authorized.",
        }
        write_json(product_dir / "case.json", case)

        upstream_diff = git(
            "diff", "--stat", f"{PIN}..HEAD", "--", f"Task/{task}"
        ).strip()
        upstream_name_diff = git(
            "diff", "--name-status", f"{PIN}..HEAD", "--", f"Task/{task}"
        ).strip()
        record["tasks"][task] = {
            "source_path": f"Task/{task}",
            "source_files": source_files,
            "source_hashes": {
                rel: sha256_file(task_eval / rel) for rel in source_files
            },
            "product_files": sorted(
                p.relative_to(product_dir).as_posix() for p in product_dir.rglob("*") if p.is_file()
            ),
            "product_hashes": {
                p.relative_to(product_dir).as_posix(): sha256_file(p)
                for p in product_dir.rglob("*")
                if p.is_file()
            },
            "prompt_sha256": sha256_bytes(prompt_text.encode("utf-8")),
            "task_yaml_sha256": sha256_bytes(task_yaml.encode("utf-8")),
            "multi_turn": task in MULTI_TURN,
            "execution_class": case["execution_class"],
            "upstream_diff_pin_to_head_stat": upstream_diff,
            "upstream_diff_pin_to_head_name_status": upstream_name_diff,
        }

    write_json(BATCH / "source-manifest.json", record)

    sums: list[str] = []
    for p in sorted(BATCH.rglob("*")):
        if not p.is_file() or p.name == "SHA256SUMS.txt":
            continue
        sums.append(f"{sha256_file(p)}  {p.relative_to(BATCH).as_posix()}")
    (BATCH / "SHA256SUMS.txt").write_text("\n".join(sums) + "\n", encoding="utf-8")
    print(f"built {len(TASKS)} tasks; {len(sums)} hashed files")


if __name__ == "__main__":
    main()
