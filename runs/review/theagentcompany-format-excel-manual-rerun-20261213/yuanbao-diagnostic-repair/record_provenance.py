"""Collect provenance hashes for the Yuanbao diagnostic-repair directory.

Read-only with respect to every input outside this directory; writes only
``provenance.json`` here.
"""
from __future__ import annotations

import hashlib
import json
import platform
import subprocess
import sys
from datetime import datetime, timezone
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[3]

ORIGINAL = ROOT / "runs/review/theagentcompany-format-excel-manual-rerun-20261213/yuanbao/respondent_counts.xlsx"
ORIGINAL_SCORE = ROOT / "runs/review/theagentcompany-format-excel-manual-rerun-20261213/yuanbao/score.json"
REFERENCE = ROOT / "cases/private/theagentcompany-ds-format-excel-sheets/respondent_counts.xlsx"
SCORER = ROOT / "automation开发/scorers/score-theagentcompany-format-excel.py"
COPY = HERE / "diagnostic-copy.xlsx"
SCORE = HERE / "score.json"

COMMAND = (
    "uv run --no-project --offline --with openpyxl python "
    "automation开发/scorers/score-theagentcompany-format-excel.py "
    "--reference cases/private/theagentcompany-ds-format-excel-sheets/respondent_counts.xlsx "
    "--answer runs/review/theagentcompany-format-excel-manual-rerun-20261213/"
    "yuanbao-diagnostic-repair/diagnostic-copy.xlsx "
    "--output runs/review/theagentcompany-format-excel-manual-rerun-20261213/"
    "yuanbao-diagnostic-repair/score.json"
)


def sha(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest()


def version(cmd: list[str]) -> str | None:
    try:
        out = subprocess.run(cmd, capture_output=True, text=True, timeout=60)
        return (out.stdout or out.stderr).strip().splitlines()[0] if out.returncode == 0 else None
    except Exception:
        return None


def main() -> None:
    score = json.loads(SCORE.read_text(encoding="utf-8"))
    repair = json.loads((HERE / "repair-record.json").read_text(encoding="utf-8"))
    original_score = json.loads(ORIGINAL_SCORE.read_text(encoding="utf-8"))

    cp = score["checkpoints"]
    record = {
        "result_label": "repair_copy_diagnostic_score",
        "result_label_zh": "修复副本诊断分",
        "label_statement": (
            "本目录分数只针对补上 docProps/custom.xml 缺失 xmlns:vt 声明后的诊断副本，"
            "不替代、也不修改原件的 blocked 状态；未写入历史评分、面板或 run 记录。"
        ),
        "generated_at": datetime.now(timezone.utc).isoformat(),
        "task": {"dataset": "TheAgentCompany", "task_id": "ds-format-excel-sheets",
                 "scope": "single_task_local_adaptation",
                 "harness": "元宝 (yuanbao)", "run_date": "2026-12-13",
                 "run_dir": "runs/review/theagentcompany-format-excel-manual-rerun-20261213/yuanbao"},
        "artifacts": {
            "original": {"path": ORIGINAL.relative_to(ROOT).as_posix(), "bytes": ORIGINAL.stat().st_size,
                         "sha256": sha(ORIGINAL), "sha256_expected": repair["original"]["expected_sha256"],
                         "sha256_matches": sha(ORIGINAL) == repair["original"]["expected_sha256"],
                         "custom_xml_sha256": repair["original"]["custom_xml_sha256"],
                         "custom_xml_parse": repair["original"]["custom_xml_parse"]["status"]},
            "original_score_json": {"path": ORIGINAL_SCORE.relative_to(ROOT).as_posix(),
                                    "sha256": sha(ORIGINAL_SCORE), "status": original_score["status"],
                                    "reason": original_score.get("reason"),
                                    "error": original_score.get("error")},
            "diagnostic_copy": {"path": COPY.relative_to(ROOT).as_posix(), "bytes": COPY.stat().st_size,
                                "sha256": sha(COPY),
                                "custom_xml_sha256": repair["diagnostic_copy"]["custom_xml_sha256"],
                                "custom_xml_parse": repair["diagnostic_copy"]["custom_xml_parse"]["status"]},
            "reference": {"path": REFERENCE.relative_to(ROOT).as_posix(), "sha256": sha(REFERENCE)},
            "score_json": {"path": SCORE.relative_to(ROOT).as_posix(), "sha256": sha(SCORE)},
            "scorer_source": {"path": SCORER.relative_to(ROOT).as_posix(), "sha256": sha(SCORER)},
            "scorer_stdout_log": {"path": (HERE / "scorer-stdout.log").relative_to(ROOT).as_posix(),
                                  "sha256": sha(HERE / "scorer-stdout.log")},
            "build_script": {"path": (HERE / "make_diagnostic_copy.py").relative_to(ROOT).as_posix(),
                             "sha256": sha(HERE / "make_diagnostic_copy.py")},
            "repair_record": {"path": (HERE / "repair-record.json").relative_to(ROOT).as_posix(),
                              "sha256": sha(HERE / "repair-record.json")},
        },
        "repair": {"member": "docProps/custom.xml",
                   "edit": "仅在根元素补上缺失的命名空间声明",
                   "added_declaration": repair["patch"]["added_declaration"],
                   "bytes_before": repair["original"]["custom_xml_bytes"],
                   "bytes_after": repair["diagnostic_copy"]["custom_xml_bytes"],
                   "sha256_before": repair["original"]["custom_xml_sha256"],
                   "sha256_after": repair["diagnostic_copy"]["custom_xml_sha256"],
                   "parse_before": repair["original"]["custom_xml_parse"]["status"],
                   "parse_after": repair["diagnostic_copy"]["custom_xml_parse"]["status"]},
        "zip_member_diff": {"members_total": repair["zip_members"]["copy_count"],
                            "member_payloads_identical_except_one":
                                repair["zip_members"]["changed_member_count"] == 1,
                            "changed_members": repair["zip_members"]["changed_members"],
                            "container_level_note": (
                                "未改动成员的未压缩内容逐字节一致（sha256 与 CRC32 均已比对）；"
                                "重新打包使 ZIP 容器层的压缩结果与数据描述符标志不同，"
                                "因此整包大小为 10,709 B，原件为 11,114 B。该差异不影响 XML 负载与评分语义。")},
        "scoring": {"status": score["status"], "official_behavior_local_score": score["official_behavior_local_score"],
                    "strict_local_score": score["strict_local_score"], "max_score": score["max_score"],
                    "official_benchmark_score": score["official_benchmark_score"],
                    "checkpoints": {k: v["points"] for k, v in cp.items()},
                    "scorer_type": score["scorer_type"],
                    "official_behavior_equivalence": "checkpoints 1-2 为 openpyxl 值比对重建，非官方 pandas 调用"},
        "anomalies": [
            {"id": "A1", "severity": "blocking_for_original_only",
             "detail": "原件 docProps/custom.xml 缺少 xmlns:vt 声明，属性值使用 vt:lpwstr 共 10 处；"
                       "xml.etree 报 unbound prefix: line 4, column 4；openpyxl/lxml 报 Namespace prefix vt is not defined。"},
            {"id": "A2", "severity": "scored_failure_checkpoint3",
             "detail": "修复副本 checkpoint3 失败：18 个指定单元格外另有 12 个单元格被改为 #87CEEB，"
                       "即产品在多出的 A/B 列区间加色；上游 evaluator 对 cells_to_modify 之外的颜色变化判失败。"},
        ],
        "context_not_carried_over": [
            "2026-12-06 的诊断修复副本针对另一份原件（SHA 3749dd5a…），当时诊断分 4/4；"
            "本次原件 SHA 5c519a7a… 是新运行产物，两项结果不可互相引用。",
            "本次未运行任何产品，未改面板、历史评分或 run 记录，也未验证 Excel/LibreOffice 对原件的打开或自动修复行为。",
        ],
        "commands": [{"purpose": "build diagnostic copy", "command": f"python {HERE.name}/make_diagnostic_copy.py"},
                     {"purpose": "score diagnostic copy", "command": COMMAND,
                      "exit_code": 0 if score["status"] == "scored" else 2}],
        "environment": {"python_in_sandbox": sys.executable, "python_version": sys.version.split()[0],
                        "platform": platform.platform(),
                        "uv_version": version(["uv", "--version"]),
                        "network": "offline (--offline, packages resolved from local cache)",
                        "sandbox_note": "使用环境自带 python（C:\\Users\\21157\\.workbuddy\\binaries\\python\\versions\\3.13.12）；"
                                        "未使用此前 Access denied 的 AppData\\Local\\Programs\\Python312 路径。"},
        "writes_outside_this_directory": False,
    }
    (HERE / "provenance.json").write_text(json.dumps(record, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(json.dumps({k: record[k] for k in ("result_label", "scoring", "repair")}, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
