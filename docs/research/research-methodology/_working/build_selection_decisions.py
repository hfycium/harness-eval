#!/usr/bin/env python3
"""从 Worker3 题库 candidates.json 生成 selection-decisions.csv。

用途：保证逐题决策台账可复现（非手写抽样）。只读题库，不修改任何原始数据。
运行：python build_selection_decisions.py <candidates.json 路径> <输出 csv 路径> [裁定映射 json]
字段语义见 ../04-benchmark-selection-methodology.md 第四节。
"""
import csv
import json
import sys
from pathlib import Path

# 有主对话书面裁定的排除题 -> (decision_status, decision_date, ruling_evidence)
RULED_EXCLUSIONS = {
    "EX-SB-493-18": (
        "excluded_ruled",
        "2026-12-14",
        "docs/2026-12-14-主对话裁定-冲突与范围.md:40;runs/review/spreadsheetbench-493-18-teacher-followup-20261213/README.md",
    ),
    "EX-SB-115-31": (
        "excluded_ruled",
        "2026-12-15",
        "docs/评测协调状态.md:11;docs/research/harness-benchmark-selection/01-existing-inventory.md:33",
    ),
    "EX-TAC-QUOTE": (
        "excluded_ruled",
        "2026-12-15",
        "docs/评测协调状态.md:14;runs/review/vendor-quote-independent-recheck-20261211/README.md",
    ),
    "EX-STOCK-ANALYSIS": (
        "excluded_ruled",
        "2026-12-15",
        "docs/2026-12-15-评分口径与交付裁定.md:26-30",
    ),
}

FIELDS = [
    "candidate_id", "benchmark", "benchmark_version", "source_revision",
    "primary_capability", "measurement_objective", "candidate_reason",
    "admission_basis", "exclusion_basis", "execution_conditions",
    "scoring_conditions", "evidence_requirements", "confounding_factors",
    "decision_status", "owner", "decision_date", "evidence_links",
]


def build(candidates_path: Path) -> list[dict]:
    data = json.loads(candidates_path.read_text(encoding="utf-8"))
    rows = []
    for c in data["candidates"]:
        cid = c["candidate_id"]
        ruled = RULED_EXCLUSIONS.get(cid)
        rows.append({
            "candidate_id": cid,
            "benchmark": c.get("benchmark", ""),
            "benchmark_version": c.get("benchmark_version", ""),
            "source_revision": c.get("source_revision", ""),
            "primary_capability": c.get("primary_mechanism", ""),
            "measurement_objective": c.get("measurement_objective", ""),
            "candidate_reason": c.get("selection_reason", ""),
            "admission_basis": c.get("existing_evidence", ""),
            "exclusion_basis": c.get("blockers", ""),
            "execution_conditions": (c.get("required_environment", "") + " || " + c.get("adaptation_requirements", "")).strip(" ||"),
            "scoring_conditions": (c.get("scoring_method", "") + " || 校准: " + c.get("calibration_requirements", "")).strip(" ||"),
            "evidence_requirements": c.get("required_observability", ""),
            "confounding_factors": c.get("confounding_factors", ""),
            "decision_status": ruled[0] if ruled else "pending",
            "owner": "主对话（正式选题待裁决）；题库建设 Worker3",
            "decision_date": ruled[1] if ruled else "",
            "evidence_links": (ruled[2] + " || " + c.get("source_url", "")).strip(" ||") if ruled else c.get("source_url", ""),
        })
    return rows


def main() -> int:
    if len(sys.argv) < 3:
        print(__doc__)
        return 2
    src = Path(sys.argv[1])
    out = Path(sys.argv[2])
    rows = build(src)
    out.parent.mkdir(parents=True, exist_ok=True)
    with out.open("w", newline="", encoding="utf-8-sig") as f:
        writer = csv.DictWriter(f, fieldnames=FIELDS)
        writer.writeheader()
        writer.writerows(rows)
    pending = sum(1 for r in rows if r["decision_status"] == "pending")
    ruled = sum(1 for r in rows if r["decision_status"] == "excluded_ruled")
    print(f"written {len(rows)} rows -> {out} (pending={pending}, excluded_ruled={ruled})")
    return 0


if __name__ == "__main__":
    sys.exit(main())
