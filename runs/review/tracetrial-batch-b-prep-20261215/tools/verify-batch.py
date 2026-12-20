#!/usr/bin/env python3
"""Read-only integrity check for the TraceTrial Plan B preparation batch."""
from __future__ import annotations

import hashlib
import json
from pathlib import Path

BATCH = Path(__file__).resolve().parents[1]
PIN = "6bd9524c7e89d4e6cc612d6f720abd24ccb44229"
FORBIDDEN_PRODUCT_NAMES = {"score.py", "truth.json", "oracle.json", "selftest.py", "harness_score.yaml", "agent_score.yaml"}


def sha(path: Path) -> str:
    h = hashlib.sha256()
    with path.open("rb") as fh:
        for chunk in iter(lambda: fh.read(1024 * 1024), b""):
            h.update(chunk)
    return h.hexdigest()


def main() -> int:
    errors: list[str] = []
    manifest_path = BATCH / "source-manifest.json"
    if not manifest_path.exists():
        print("FAIL: source-manifest.json missing")
        return 1
    manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
    if manifest.get("pinned_commit") != PIN:
        errors.append("pinned_commit mismatch")

    for task, record in manifest.get("tasks", {}).items():
        eval_root = BATCH / "evaluation_side" / "official" / task
        product_root = BATCH / "product_inputs" / task
        for rel, expected in record.get("source_hashes", {}).items():
            path = eval_root / rel
            if not path.is_file() or sha(path) != expected:
                errors.append(f"source hash mismatch: {task}/{rel}")
        for rel, expected in record.get("product_hashes", {}).items():
            path = product_root / rel
            if not path.is_file() or sha(path) != expected:
                errors.append(f"product hash mismatch: {task}/{rel}")
        prompt = product_root / "prompt.md"
        if not prompt.is_file() or sha(prompt) != record.get("prompt_sha256"):
            errors.append(f"prompt hash mismatch: {task}")
        for p in product_root.rglob("*"):
            if p.is_file() and p.name in FORBIDDEN_PRODUCT_NAMES:
                errors.append(f"evaluation material leaked into product package: {p.relative_to(BATCH)}")

    sums_path = BATCH / "SHA256SUMS.txt"
    if not sums_path.is_file():
        errors.append("SHA256SUMS.txt missing")
    else:
        lines = [line for line in sums_path.read_text(encoding="utf-8").splitlines() if line.strip()]
        checked = 0
        for line in lines:
            expected, rel = line.split("  ", 1)
            path = BATCH / rel
            if not path.is_file() or sha(path) != expected:
                errors.append(f"SHA256SUMS mismatch: {rel}")
            else:
                checked += 1
        print(f"SHA256SUMS entries checked: {checked}")

    if errors:
        print(f"FAILED: {len(errors)} error(s)")
        for err in errors[:30]:
            print(" -", err)
        return 1
    print(f"PASSED: {len(manifest['tasks'])} pinned tasks, no scorer/truth leakage")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
