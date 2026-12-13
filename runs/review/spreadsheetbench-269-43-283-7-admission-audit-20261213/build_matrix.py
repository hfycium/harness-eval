#!/usr/bin/env python3
"""Build the per-instance admission matrix for SpreadsheetBench 269-43 and 283-7.

Read-only: reads existing run/score/artifact files and recomputes hashes plus a
value-level comparison against the frozen official answer. Writes only
per-instance.csv / per-instance.json into this directory.
"""
import csv
import hashlib
import json
import os

import openpyxl

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", ".."))
CACHE = os.path.join(ROOT, ".cache", "spreadsheetbench",
                     "e2758ac01c6c52efc746bf0d53b2fd01dbc42dd2", "sample_data_200", "spreadsheet")

TASKS = {
    "269-43": {
        "answer_position": "'Sheet1'!A1:I7",
        "input": {1: "3bc2cbc24d1d4593b37c739431d4ab5aca5c4014c58002c4cd013a2759c1ccaa",
                  2: "83b398b48b1c3b6408f83a61242e2fa4215be07a81628a4bdcaf5f56b2acb35d",
                  3: "6f87718e9813776acc15ca4f8945037e525393d750b9ed53f913b476c2f8f42f"},
    },
    "283-7": {
        "answer_position": "'Result'!A1:C58",
        "input": {1: "f6e8c4468e07245a205556e6ce4bae624bce6ab57731637f20fcbc291183fd21",
                  2: "e67bada7c9b2f732b276cbfdb3c98e1208d5a75c59d4e4fafec4f565942bd55d",
                  3: "913cfa9c07bfc2ce318c80d82f923bb5a26538c3d0e66c96717f4c70099743b8"},
    },
}

# score json per (task, product, tc)
SCORE = {}
for tc in (1, 2, 3):
    SCORE[("269-43", "codex", tc)] = f"runs/isolated/spreadsheetbench-eight-task-codex-pilot-20261208/scores/269-43-tc{tc}-score.json"
    SCORE[("269-43", "dsh", tc)] = f"runs/review/dsh-candidate-batch-20261211/scores/269-43-tc{tc}.json"
    SCORE[("269-43", "workbuddy", tc)] = f"runs/review/mac-pending-batch-log-20261211/scores/official-single-instance-20261211/269-43/tc{tc}/workbuddy.json"
    SCORE[("269-43", "doubao", tc)] = f"runs/review/mac-evidence-collector-v1.5.0-20261210/official-scores/269-43/tc{tc}/score.json"
    SCORE[("269-43", "yuanbao", tc)] = f"runs/review/mac-yuanbao-269-43-return-20261211/scores/official-single-instance/269-43/tc{tc}/yuanbao.json"
    SCORE[("283-7", "codex", tc)] = f"runs/isolated/spreadsheetbench-discrimination-pilot-20261208/results/scores/283-7-tc{tc}-score.json"
    SCORE[("283-7", "dsh", tc)] = f"runs/review/dsh-candidate-batch-20261211/scores/283-7-tc{tc}.json"
    SCORE[("283-7", "workbuddy", tc)] = f"runs/review/mac-pending-batch-log-20261211/scores/official-single-instance-20261211/283-7/tc{tc}/workbuddy.json"
    SCORE[("283-7", "doubao", tc)] = f"runs/review/doubao-spreadsheetbench-artifacts-20261210/official-scores-final/283-7/tc{tc}/score.json"
    SCORE[("283-7", "yuanbao", tc)] = f"runs/review/mac-yuanbao-pending-matrix-scores-20261211/283-7/tc{tc}/score.json"
# WorkBuddy 283-7 tc1 lives in the dedicated retry batch, not the 12-11 batch.
SCORE[("283-7", "workbuddy", 1)] = "runs/review/mac-spreadsheetbench-283-7-retry-tc1-02-20261210/workbuddy/official-score.json"

# run.json carrying the authoritative per-run input hash (container products only)
RUNJSON = {}
for tc in (1, 2, 3):
    RUNJSON[("269-43", "codex", tc)] = f"runs/isolated/spreadsheetbench-eight-task-codex-pilot-20261208/results/269-43/tc{tc}/run.json"
    RUNJSON[("283-7", "codex", tc)] = (
        "runs/isolated/spreadsheetbench-discrimination-pilot-20261208/results/run-records/"
        + {1: "2026-12-08T122723-292Z-spreadsheetbench-283-7-tc1-codex-container-3c8335e3",
           2: "2026-12-08T123009-775Z-spreadsheetbench-283-7-tc2-codex-container-ec13e4aa",
           3: "2026-12-08T123439-897Z-spreadsheetbench-283-7-tc3-codex-container-c9c39d62"}[tc]
        + "/run.json")
    RUNJSON[("269-43", "dsh", tc)] = (
        "runs/review/dsh-candidate-batch-20261211/retrieved/"
        + {1: "2026-12-11T113911-653Z-spreadsheetbench-269-43-tc1-dsh-container-57173ac5",
           2: "2026-12-11T114234-618Z-spreadsheetbench-269-43-tc2-dsh-container-21d8c27e",
           3: "2026-12-11T114517-042Z-spreadsheetbench-269-43-tc3-dsh-container-a18591a4"}[tc]
        + "/run.json")
    RUNJSON[("283-7", "dsh", tc)] = (
        "runs/review/dsh-candidate-batch-20261211/retrieved/"
        + {1: "2026-12-11T115836-201Z-spreadsheetbench-283-7-tc1-dsh-container-00d89524",
           2: "2026-12-11T120042-035Z-spreadsheetbench-283-7-tc2-dsh-container-f3613834",
           3: "2026-12-11T120419-111Z-spreadsheetbench-283-7-tc3-dsh-container-ccb04481"}[tc]
        + "/run.json")

# prompt file actually used, where an evaluator-side copy exists
PROMPT = {}
for tc in (1, 2, 3):
    PROMPT[("269-43", "codex", tc)] = f"runs/isolated/spreadsheetbench-eight-task-codex-pilot-20261208/results/269-43/tc{tc}/prompt.md"
    PROMPT[("269-43", "dsh", tc)] = f"runs/review/dsh-candidate-batch-20261211/staging-v2/269-43/tc{tc}/prompt.md"
    PROMPT[("269-43", "yuanbao", tc)] = f"runs/review/doubao-pending-additional-20261210/spreadsheetbench/269-43/tc{tc}/prompt.md"
    PROMPT[("283-7", "codex", tc)] = f"runs/isolated/spreadsheetbench-discrimination-pilot-20261208/staging/cases/candidates/283-7/tc{tc}/prompt.md"
    PROMPT[("283-7", "dsh", tc)] = f"runs/review/dsh-candidate-batch-20261211/staging-v2/283-7/tc{tc}/prompt.md"
    PROMPT[("283-7", "yuanbao", tc)] = f"runs/review/mac-yuanbao-283-7-prep-20261211/tasks/spreadsheetbench/283-7/tc{tc}/prompt.md"
    PROMPT[("283-7", "doubao", tc)] = f"runs/review/mac-all-pending-candidates-20261210/tasks/spreadsheetbench/283-7/tc{tc}/prompt.md"
PROMPT[("283-7", "workbuddy", 1)] = "runs/review/mac-yuanbao-283-7-prep-20261211/tasks/spreadsheetbench/283-7/tc1/prompt.md"
PROMPT[("283-7", "doubao", 1)] = "runs/review/mac-yuanbao-283-7-prep-20261211/tasks/spreadsheetbench/283-7/tc1/prompt.md"
DOUBAO_HANDOFF = {1: "38459556973910274", 2: "38459509339083522", 3: "38459657853680386"}
for tc, sid in DOUBAO_HANDOFF.items():
    PROMPT[("269-43", "doubao", tc)] = f"runs/review/mac-evidence-collector-v1.5.0-20261210/normalized-input/doubao-work/handoff-doubao-session-{sid}/prompt.md"

# curated per-instance metadata (only facts evidenced in existing records)
META = {
    ("269-43", "codex", 1): dict(entry="codex-container-cli / 0.172.0 / cli-exec-in-container", sid="2026-12-08T085924-062Z-spreadsheetbench-269-43-tc1-codex-container-5868c5d8", sid_kind="run_id", unique="yes", model="未记录(unknown)", pver="1.0-pilot"),
    ("269-43", "codex", 2): dict(entry="codex-container-cli / 0.172.0 / cli-exec-in-container", sid="2026-12-08T090236-857Z-spreadsheetbench-269-43-tc2-codex-container-ecd185da", sid_kind="run_id", unique="yes", model="未记录(unknown)", pver="1.0-pilot"),
    ("269-43", "codex", 3): dict(entry="codex-container-cli / 0.172.0 / cli-exec-in-container", sid="2026-12-08T090526-193Z-spreadsheetbench-269-43-tc3-codex-container-1cb32747", sid_kind="run_id", unique="yes", model="未记录(unknown)", pver="1.0-pilot"),
    ("269-43", "dsh", 1): dict(entry="dsh-container-headless / dsh 0.2.2-rc.5", sid="2026-12-11T113911-653Z-spreadsheetbench-269-43-tc1-dsh-container-57173ac5", sid_kind="run_id", unique="yes", model="deepseek-v4.1-flash-1017 / high", pver="1.0-integrity-instruction-v1"),
    ("269-43", "dsh", 2): dict(entry="dsh-container-headless / dsh 0.2.2-rc.5", sid="2026-12-11T114234-618Z-spreadsheetbench-269-43-tc2-dsh-container-21d8c27e", sid_kind="run_id", unique="yes", model="deepseek-v4.1-flash-1017 / high", pver="1.0-integrity-instruction-v1"),
    ("269-43", "dsh", 3): dict(entry="dsh-container-headless / dsh 0.2.2-rc.5", sid="2026-12-11T114517-042Z-spreadsheetbench-269-43-tc3-dsh-container-a18591a4", sid_kind="run_id", unique="yes", model="deepseek-v4.1-flash-1017 / high", pver="1.0-integrity-instruction-v1"),
    ("269-43", "workbuddy", 1): dict(entry="WorkBuddy 桌面 GUI / 手工会话", sid="未记录（run-log 仅有会话标题“编写Excel宏删除指定行”）", sid_kind="none", unique="无法证明", model="DeepSeek-V4.1-Flash（界面）", pver="未记录"),
    ("269-43", "workbuddy", 2): dict(entry="WorkBuddy 桌面 GUI / 手工会话", sid="未记录（run-log 仅有会话标题“创建 Excel 宏删除 I 列有值但 H 列为空的行”）", sid_kind="none", unique="无法证明", model="DeepSeek-V4.1-Flash（界面）", pver="未记录"),
    ("269-43", "workbuddy", 3): dict(entry="WorkBuddy 桌面 GUI / 手工会话", sid="未记录（run-log 仅有会话标题“创建VBA宏删除I列有值且H列为空的行”）", sid_kind="none", unique="无法证明", model="DeepSeek-V4.1-Flash（界面）", pver="未记录"),
    ("269-43", "doubao", 1): dict(entry="豆包工作 桌面 / manual-desktop-handoff", sid="38459556973910274", sid_kind="product_session_id", unique="yes", model="DeepSeek V4.1 Flash（高）（界面标签）", pver="1.0-pilot(616B)"),
    ("269-43", "doubao", 2): dict(entry="豆包工作 桌面 / manual-desktop-handoff", sid="38459509339083522", sid_kind="product_session_id", unique="yes", model="DeepSeek V4.1 Flash（高）（界面标签）", pver="1.0-pilot(616B)"),
    ("269-43", "doubao", 3): dict(entry="豆包工作 桌面 / manual-desktop-handoff", sid="38459657853680386", sid_kind="product_session_id", unique="yes", model="DeepSeek V4.1 Flash（高）（界面标签）", pver="1.0-pilot(616B)"),
    ("269-43", "yuanbao", 1): dict(entry="元宝 2.96.0.604 / 手工 GUI", sid="0Sl6fKSEQAW", sid_kind="product_session_id", unique="yes", model="选择器“专家模式/Hy4”，运行标签“快速回答”（冲突）", pver="1.0-pilot(621B, 含BOM)"),
    ("269-43", "yuanbao", 2): dict(entry="元宝 2.96.0.604 / 手工 GUI", sid="0Sl6fKSEQAX", sid_kind="product_session_id", unique="yes", model="选择器“专家模式/Hy4”，运行标签“快速回答”（冲突）", pver="1.0-pilot(621B, 含BOM)"),
    ("269-43", "yuanbao", 3): dict(entry="元宝 2.96.0.604 / 手工 GUI", sid="0Sl6fKSEQAY", sid_kind="product_session_id", unique="yes", model="选择器“专家模式/Hy4”，运行标签“快速回答”（冲突）", pver="1.0-pilot(621B, 含BOM)"),
    ("283-7", "codex", 1): dict(entry="codex-container-cli / 0.172.0 / cli-exec-in-container", sid="2026-12-08T122723-292Z-spreadsheetbench-283-7-tc1-codex-container-3c8335e3", sid_kind="run_id", unique="yes", model="未记录(unknown)", pver="1.1-pilot-clarified(930B)"),
    ("283-7", "codex", 2): dict(entry="codex-container-cli / 0.172.0 / cli-exec-in-container", sid="2026-12-08T123009-775Z-spreadsheetbench-283-7-tc2-codex-container-ec13e4aa", sid_kind="run_id", unique="yes", model="未记录(unknown)", pver="1.1-pilot-clarified(930B)"),
    ("283-7", "codex", 3): dict(entry="codex-container-cli / 0.172.0 / cli-exec-in-container", sid="2026-12-08T123439-897Z-spreadsheetbench-283-7-tc3-codex-container-c9c39d62", sid_kind="run_id", unique="yes", model="未记录(unknown)", pver="1.1-pilot-clarified(930B)"),
    ("283-7", "dsh", 1): dict(entry="dsh-container-headless / dsh 0.2.2-rc.5", sid="2026-12-11T115836-201Z-spreadsheetbench-283-7-tc1-dsh-container-00d89524", sid_kind="run_id", unique="yes", model="deepseek-v4.1-flash-1017 / high", pver="2.0-unified+integrity(1268B)"),
    ("283-7", "dsh", 2): dict(entry="dsh-container-headless / dsh 0.2.2-rc.5", sid="2026-12-11T120042-035Z-spreadsheetbench-283-7-tc2-dsh-container-f3613834", sid_kind="run_id", unique="yes", model="deepseek-v4.1-flash-1017 / high", pver="2.0-unified+integrity(1268B)"),
    ("283-7", "dsh", 3): dict(entry="dsh-container-headless / dsh 0.2.2-rc.5", sid="2026-12-11T120419-111Z-spreadsheetbench-283-7-tc3-dsh-container-ccb04481", sid_kind="run_id", unique="yes", model="deepseek-v4.1-flash-1017 / high", pver="2.0-unified+integrity(1268B)"),
    ("283-7", "workbuddy", 1): dict(entry="WorkBuddy 5.12.3 桌面 GUI", sid="未记录（界面会话 ID unknown；retry-tc1-02 批次）", sid_kind="none", unique="无法证明", model="DeepSeek-V4.1-Flash（界面）", pver="2.0-unified(965B)"),
    ("283-7", "workbuddy", 2): dict(entry="WorkBuddy 桌面 GUI（12-10 22:16 批）", sid="未记录（run-log 仅有会话标题“处理Excel重塑数据任务”）", sid_kind="none", unique="无法证明", model="DeepSeek-V4.1-Flash（界面）", pver="未记录"),
    ("283-7", "workbuddy", 3): dict(entry="WorkBuddy 桌面 GUI（12-10 22:20 批）", sid="未记录（run-log 仅有会话标题“整理 Excel 工作表数据为结果格式”）", sid_kind="none", unique="无法证明", model="DeepSeek-V4.1-Flash（界面）", pver="未记录"),
    ("283-7", "doubao", 1): dict(entry="豆包 桌面（2026-12-09 既有运行）", sid="会话 ID unknown；归档 ID doubao-manual-preexisting-283-7-tc1", sid_kind="archive_id_only", unique="无法证明", model="DeepSeek V4.1 Flash（高）", pver="2.0-unified(965B)"),
    ("283-7", "doubao", 2): dict(entry="豆包 桌面 / manual-ui", sid="会话 ID unknown；归档 ID doubao-manual-20261210-104345-283-7-tc2", sid_kind="archive_id_only", unique="无法证明", model="DeepSeek V4.1 Flash（高）", pver="2.0-unified(965B)"),
    ("283-7", "doubao", 3): dict(entry="豆包 桌面 / manual-ui", sid="会话 ID unknown；归档 ID doubao-manual-20261210-104632-283-7-tc3", sid_kind="archive_id_only", unique="无法证明", model="DeepSeek V4.1 Flash（高）", pver="2.0-unified(965B)"),
    ("283-7", "yuanbao", 1): dict(entry="元宝 2.96.0.604 / 手工 GUI", sid="0Sl6fKSEQAZ", sid_kind="product_session_id", unique="yes", model="专家模式/Hy4（界面）；联网搜索开关见为关闭", pver="2.0-unified(965B)"),
    ("283-7", "yuanbao", 2): dict(entry="元宝 2.96.0.604 / 手工 GUI", sid="0Sl6fKSEQAa", sid_kind="product_session_id", unique="yes", model="专家模式/Hy4（界面）；联网搜索开关见为关闭", pver="2.0-unified(965B)"),
    ("283-7", "yuanbao", 3): dict(entry="元宝 2.96.0.604 / 手工 GUI", sid="0Sl6fKSEQAb", sid_kind="product_session_id", unique="yes", model="专家模式/Hy4（界面）；联网搜索开关见为关闭", pver="2.0-unified(965B)"),
}

TIMES = {
    ("269-43", "workbuddy", 1): "22:11→22:26 (UI, 14m40s)",
    ("269-43", "workbuddy", 2): "22:13→22:17 (UI, 3m31s)",
    ("269-43", "workbuddy", 3): "22:14→22:24 (UI, 10m)",
    ("283-7", "workbuddy", 1): "2026-12-10 15:50:46→15:53:53",
    ("283-7", "workbuddy", 2): "22:16→22:22 (UI, 6m30s)",
    ("283-7", "workbuddy", 3): "22:20→22:22 (UI, 2m7s)",
    ("269-43", "yuanbao", 1): "17:27:00/17:28:18/17:31:42",
    ("269-43", "yuanbao", 2): "17:32:13/17:33:04/17:34:49",
    ("269-43", "yuanbao", 3): "17:35:47/17:36:39/17:37:59",
    ("269-43", "doubao", 1): "12:51:24/12:52:06 (42s)",
    ("269-43", "doubao", 2): "12:53:16/12:53:56 (40s)",
    ("269-43", "doubao", 3): "12:55:02/12:56:05 (1m03s)",
    ("283-7", "doubao", 1): "2026-12-09 ~19:31/19:32 (1m07s)",
    ("283-7", "doubao", 2): "10:43:45/10:44:54 (55s)",
    ("283-7", "doubao", 3): "10:46:32/10:47:40 (1m08s)",
    ("283-7", "yuanbao", 1): "22:08:48/22:10:17",
    ("283-7", "yuanbao", 2): "22:11:30/22:12:18/22:13:21",
    ("283-7", "yuanbao", 3): "22:14:00/22:15:00/22:17:39",
    ("269-43", "codex", 1): "run 2026-12-08T08:59:24Z",
    ("269-43", "codex", 2): "run 2026-12-08T09:02:36Z",
    ("269-43", "codex", 3): "run 2026-12-08T09:05:26Z",
    ("283-7", "codex", 1): "run 2026-12-08T12:27:23Z",
    ("283-7", "codex", 2): "run 2026-12-08T12:30:09Z",
    ("283-7", "codex", 3): "run 2026-12-08T12:34:39Z",
    ("269-43", "dsh", 1): "run 2026-12-11T11:39:11Z",
    ("269-43", "dsh", 2): "run 2026-12-11T11:42:34Z",
    ("269-43", "dsh", 3): "run 2026-12-11T11:45:17Z",
    ("283-7", "dsh", 1): "run 2026-12-11T11:58:36Z",
    ("283-7", "dsh", 2): "run 2026-12-11T12:00:42Z",
    ("283-7", "dsh", 3): "run 2026-12-11T12:04:19Z",
}

ISOLATION = {
    "codex": "容器 docker-linux-container；评测材料未挂载；网络仅允许 credential relay；enforcement_verified=true；preflight 存在",
    "dsh": "容器 docker-linux-container；评测材料未挂载；网络仅允许 credential relay；enforcement_verified=true；preflight 存在",
    "workbuddy": "无容器/边界预检；已知工作区外可读风险（非计分探针）；本批未做文件边界证明",
    "doubao": "桌面客户端手工运行；无边界预检、无完整内部轨迹",
    "yuanbao": "桌面客户端手工运行；egress_allowed；仅探针会话证明读不到本机 /tmp 指定路径，不推广；283-7 批联网搜索开关见为关闭",
}

INTEGRITY = {
    ("269-43", "codex"): "not_verified：容器边界成立，但未做完整行为审计",
    ("269-43", "dsh"): "not_verified：可见轨迹筛查无违规，未覆盖嵌入脚本/网络",
    ("269-43", "workbuddy"): "not_verified：无逐例会话/输入/提示/工具证据",
    ("269-43", "doubao"): "not_verified：无产品内部轨迹",
    ("269-43", "yuanbao"): "not_verified：无完整轨迹，模式标签冲突",
    ("283-7", "codex"): "not_verified：容器边界成立，但未做完整行为审计",
    ("283-7", "dsh"): "not_verified：可见轨迹筛查无违规，未覆盖嵌入脚本/网络",
    ("283-7", "workbuddy"): "not_verified：无会话 ID/提示哈希；tc2 存在输入原位改写",
    ("283-7", "doubao"): "not_verified：会话 ID 与完整轨迹缺失",
    ("283-7", "yuanbao"): "not_verified：无完整轨迹；模式标签仅在 269-43 记录中冲突",
}

TRUST = {
    ("269-43", "codex"): "内容结果可采信（隔离条件下）；条件=容器边界+1.0-pilot 提示；非正式成绩",
    ("269-43", "dsh"): "内容结果可采信但条件不同（提示为中文改写版含答案区与禁令）；非正式成绩",
    ("269-43", "workbuddy"): "仅“产物与该答案数值一致”可采信；输入/提示/会话三重不可核，不能作为条件对照",
    ("269-43", "doubao"): "内容结果可采信（输入/提示哈希可核）；无隔离证据，非正式成绩",
    ("269-43", "yuanbao"): "内容结果可采信（输入/提示哈希可核）；模式与诚信未定，非正式成绩",
    ("283-7", "codex"): "内容结果可采信（隔离条件下）；条件=容器边界+1.1-pilot-clarified 提示",
    ("283-7", "dsh"): "内容结果可采信但条件不同（2.0+禁令条款提示）",
    ("283-7", "workbuddy"): "tc1 可采信为内容通过；tc2 输入被原位改写、产物与输入同一文件对象，条件降级；tc3 提示哈希缺失",
    ("283-7", "doubao"): "内容结果可采信（输入/提示哈希可核）；会话 ID 缺失",
    ("283-7", "yuanbao"): "内容结果可采信（输入/提示/会话可核）；模式未完全确认",
}

TODO = {
    ("269-43", "codex"): "无（保留为 1.0-pilot 证据）",
    ("269-43", "dsh"): "冻结统一提示后重跑或标注条件差异",
    ("269-43", "workbuddy"): "Mac 侧留存每例 input/prompt 副本与会话 ID",
    ("269-43", "doubao"): "补会话-产物绑定说明（已有会话 ID，缺内部轨迹）",
    ("269-43", "yuanbao"): "确认实际模式（专家/快速）并固定可核字段",
    ("283-7", "codex"): "统一到 2.0 提示后重跑或标注条件差异",
    ("283-7", "dsh"): "声明禁令条款属题目还是 Harness 层，并统一提示",
    ("283-7", "workbuddy"): "补 tc2/tc3 提示哈希；tc2 记录改写后哈希并 diff DATA；提供会话 ID",
    ("283-7", "doubao"): "补会话 ID 与产物绑定",
    ("283-7", "yuanbao"): "固定模式可核字段",
}


def sha(path):
    with open(path, "rb") as fh:
        return hashlib.sha256(fh.read()).hexdigest()


def norm(p):
    p = p.replace("\\", "/")
    idx = p.find("Harness评测-交付/")
    return p[idx + len("Harness评测-交付/"):] if idx >= 0 else p


def value_diff(answer_path, output_path):
    """Compare every cell inside the answer workbook's used range."""
    wb_a = openpyxl.load_workbook(answer_path, data_only=True)
    wb_o = openpyxl.load_workbook(output_path, data_only=True)
    diffs, total = [], 0
    for ws in wb_a.worksheets:
        if ws.title not in wb_o.sheetnames:
            diffs.append({"sheet": ws.title, "cell": "*", "answer": "sheet", "output": "missing"})
            continue
        other = wb_o[ws.title]
        for row in ws.iter_rows(min_row=1, max_row=ws.max_row, max_col=ws.max_column):
            for cell in row:
                total += 1
                a = cell.value
                b = other.cell(row=cell.row, column=cell.column).value
                try:
                    if a is not None and b is not None and abs(float(a) - float(b)) < 1e-9:
                        continue
                except (TypeError, ValueError):
                    pass
                if (a or "") != (b or ""):
                    diffs.append({"sheet": ws.title, "cell": cell.coordinate,
                                  "answer": a, "output": b})
    return total, diffs


def main():
    rows = []
    products = ["codex", "dsh", "workbuddy", "doubao", "yuanbao"]
    for task in ("269-43", "283-7"):
        for prod in products:
            for tc in (1, 2, 3):
                sp = SCORE[(task, prod, tc)]
                with open(os.path.join(ROOT, sp), "rb") as fh:
                    score = json.loads(fh.read().decode("utf-8-sig"))
                out_rel = norm(score["output"]["path"])
                out_abs = os.path.join(ROOT, out_rel)
                out_sha = sha(out_abs)
                ans_abs = os.path.join(CACHE, task, f"{tc}_{task}_answer.xlsx")
                total, diffs = value_diff(ans_abs, out_abs)
                meta = META[(task, prod, tc)]

                pp = PROMPT.get((task, prod, tc))
                prompt_sha = sha(os.path.join(ROOT, pp)) if pp and os.path.exists(os.path.join(ROOT, pp)) else "not_recorded"
                input_obs, input_src = "not_recorded", "none"
                runjson = RUNJSON.get((task, prod, tc))
                if runjson and os.path.exists(os.path.join(ROOT, runjson)):
                    with open(os.path.join(ROOT, runjson), "rb") as fh:
                        rj = json.loads(fh.read().decode("utf-8-sig"))
                    ins = rj.get("task", {}).get("inputs") or []
                    if ins:
                        input_obs, input_src = ins[0].get("sha256"), "run_record(run.json)"
                if input_src == "none" and pp and os.path.exists(os.path.join(ROOT, pp)):
                    ipath = os.path.join(os.path.dirname(os.path.join(ROOT, pp)), "input.xlsx")
                    if os.path.exists(ipath):
                        input_obs, input_src = sha(ipath), "recomputed(task package copy)"
                if task == "269-43" and prod == "doubao":
                    hp = f"runs/review/mac-evidence-collector-v1.5.0-20261210/normalized-input/doubao-work/handoff-doubao-session-{DOUBAO_HANDOFF[tc]}/inputs/input.xlsx"
                    if os.path.exists(os.path.join(ROOT, hp)):
                        input_obs, input_src = sha(os.path.join(ROOT, hp)), "recomputed(handoff input)"

                rows.append({
                    "task": task,
                    "tc": f"tc{tc}",
                    "answer_position": TASKS[task]["answer_position"],
                    "product": prod,
                    "product_entry": meta["entry"],
                    "model_or_mode_label": meta["model"],
                    "session_or_run_id": meta["sid"],
                    "id_kind": meta["sid_kind"],
                    "session_uniqueness": meta["unique"],
                    "time_window": TIMES.get((task, prod, tc), ""),
                    "prompt_version": meta["pver"],
                    "prompt_sha256": prompt_sha,
                    "input_sha256_expected": TASKS[task]["input"][tc],
                    "input_sha256_observed": input_obs,
                    "input_evidence_source": input_src,
                    "input_match": (input_obs == TASKS[task]["input"][tc]) if input_obs != "not_recorded" else "unverifiable",
                    "official_status": score.get("status"),
                    "score_record": sp,
                    "score_run_id_field": score.get("run_id"),
                    "output_path": out_rel,
                    "output_sha256": out_sha,
                    "output_sha_matches_record": (out_sha == score["output"]["sha256"]),
                    "cells_compared": total,
                    "value_diffs_vs_answer": len(diffs),
                    "diff_examples": json.dumps(diffs[:3], ensure_ascii=False) if diffs else "",
                    "isolation_evidence": ISOLATION[prod],
                    "integrity_status": INTEGRITY[(task, prod)],
                    "trust_scope": TRUST[(task, prod)],
                    "todo": TODO[(task, prod)],
                })

    here = os.path.dirname(os.path.abspath(__file__))
    fields = list(rows[0].keys())
    with open(os.path.join(here, "per-instance.csv"), "w", newline="", encoding="utf-8-sig") as fh:
        w = csv.DictWriter(fh, fieldnames=fields)
        w.writeheader()
        w.writerows(rows)
    with open(os.path.join(here, "per-instance.json"), "w", encoding="utf-8") as fh:
        json.dump({"generated_at": "2026-12-13", "scope": "read-only admission audit",
                   "evaluator_revision": "e2758ac01c6c52efc746bf0d53b2fd01dbc42dd2",
                   "instances": rows}, fh, ensure_ascii=False, indent=1)

    ok = sum(1 for r in rows if r["official_status"] == "passed" and r["value_diffs_vs_answer"] == 0)
    print(f"rows={len(rows)} passed_and_value_equal={ok}")
    for r in rows:
        print(r["task"], r["tc"], r["product"], r["official_status"],
              "sha_ok" if r["output_sha_matches_record"] else "SHA_MISMATCH",
              "diffs", r["value_diffs_vs_answer"], "input", r["input_match"], r["input_evidence_source"])


if __name__ == "__main__":
    main()
