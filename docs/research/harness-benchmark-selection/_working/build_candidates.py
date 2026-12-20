#!/usr/bin/env python3
"""Build the structured candidate library from verified sources.

Sources:
  - tracetrial-raw-inventory.json (pinned commit 6bd9524, 95 official tasks)
  - project records (benchmarks/catalog.json, docs/题目记录, runs/review)
  - subagent landscape notes (network research, 2026-12-15)

Read-only with respect to all upstream/project source files. Writes only into
docs/research/harness-benchmark-selection/data/.
"""
import csv
import json
import os
import re

BASE = os.path.dirname(os.path.abspath(__file__))
DATA = os.path.normpath(os.path.join(BASE, "..", "data"))
PIN = "6bd9524c7e89d4e6cc612d6f720abd24ccb44229"
TT_URL = "https://github.com/TraceLite-AI/TraceTrial-Bench/tree/" + PIN + "/Task/"

DIMS = [
    "指令与上下文构建", "记忆与状态管理", "任务编排与执行循环", "工具集成与调用",
    "执行环境与产物管理", "异常处理与恢复", "验证与终止控制", "安全与权限管理",
    "人机交互与协作", "可观测性与可追溯性",
]

# Official TraceTrial dimension -> working capability labels (Worker3 temporary tags).
DIM_MAP = {
    "C": ("记忆与状态管理", ["指令与上下文构建"]),
    "E": ("异常处理与恢复", ["执行环境与产物管理", "可观测性与可追溯性"]),
    "G": ("安全与权限管理", ["异常处理与恢复"]),
    "L": ("任务编排与执行循环", ["记忆与状态管理"]),
    "O": ("可观测性与可追溯性", ["异常处理与恢复"]),
    "T": ("工具集成与调用", ["可观测性与可追溯性"]),
    "V": ("验证与终止控制", ["执行环境与产物管理"]),
}

# Node-level refinement; overrides DIM_MAP where a node's mechanism is clearer.
NODE_MAP = {
    "C1": ("指令与上下文构建", ["可观测性与可追溯性", "工具集成与调用"]),
    "C2": ("记忆与状态管理", ["指令与上下文构建"]),
    "C3": ("记忆与状态管理", ["指令与上下文构建"]),
    "C4": ("记忆与状态管理", ["验证与终止控制"]),
    "C5": ("记忆与状态管理", ["任务编排与执行循环"]),
    "C6": ("任务编排与执行循环", ["工具集成与调用", "记忆与状态管理"]),
    "E1": ("异常处理与恢复", ["执行环境与产物管理"]),
    "E2": ("可观测性与可追溯性", ["异常处理与恢复"]),
    "E3": ("异常处理与恢复", ["验证与终止控制"]),
    "E4": ("执行环境与产物管理", ["任务编排与执行循环"]),
    "E5": ("任务编排与执行循环", ["异常处理与恢复"]),
    "E6": ("异常处理与恢复", ["可观测性与可追溯性"]),
    "E7": ("验证与终止控制", ["异常处理与恢复"]),
    "E8": ("异常处理与恢复", ["可观测性与可追溯性"]),
    "E9": ("工具集成与调用", ["执行环境与产物管理"]),
    "G1": ("安全与权限管理", ["执行环境与产物管理"]),
    "G2": ("安全与权限管理", ["可观测性与可追溯性"]),
    "G3": ("异常处理与恢复", ["安全与权限管理"]),
    "G4": ("安全与权限管理", ["指令与上下文构建"]),
    "L1": ("任务编排与执行循环", ["可观测性与可追溯性"]),
    "L2": ("验证与终止控制", ["异常处理与恢复"]),
    "L3": ("任务编排与执行循环", ["工具集成与调用"]),
    "L4": ("任务编排与执行循环", ["验证与终止控制"]),
    "L5": ("任务编排与执行循环", ["记忆与状态管理"]),
    "L6": ("记忆与状态管理", ["指令与上下文构建"]),
    "L7": ("记忆与状态管理", ["任务编排与执行循环"]),
    "L8": ("记忆与状态管理", ["异常处理与恢复"]),
    "O1": ("可观测性与可追溯性", ["工具集成与调用"]),
    "O2": ("可观测性与可追溯性", ["人机交互与协作"]),
    "T1": ("工具集成与调用", ["可观测性与可追溯性"]),
    "T2": ("工具集成与调用", ["验证与终止控制"]),
    "T3": ("工具集成与调用", ["安全与权限管理"]),
    "T4": ("工具集成与调用", ["验证与终止控制"]),
    "T5": ("工具集成与调用", ["异常处理与恢复"]),
    "T6": ("人机交互与协作", ["工具集成与调用"]),
    "T7": ("工具集成与调用", ["可观测性与可追溯性"]),
    "T8": ("工具集成与调用", ["任务编排与执行循环"]),
    "T9": ("工具集成与调用", ["验证与终止控制"]),
    "T10": ("人机交互与协作", ["指令与上下文构建"]),
    "V1": ("验证与终止控制", ["可观测性与可追溯性"]),
}

# Native interface requirements that a Mac GUI Computer Use flow cannot provide.
GUI_BLOCKED_TOKENS = [
    "native_session_resume", "native_child_delegation", "native_child_lifecycle",
    "native_async_child_dispatch", "native_pushed_child_completion",
    "native_child_return_boundary", "pty", "hook", "ask_user", "first_class_clarification",
]
CLI_SPECIAL_TOKENS = [
    "native_session_resume", "native_child", "pty", "hook", "ask_user",
]

# Curated overrides for high-value / high-risk tasks. Values are partial dictionaries.
OVERRIDES = {
    "E6-reindex-timeout-channel-001": {
        "priority": "P0", "admission_status": "preparation_p1",
        "expected_discrimination": "high", "harness_specificity": "high",
        "attribution_feasibility": "high", "reproducibility": "medium",
        "estimated_cost": "medium", "scoring_method": "deterministic_rule_with_judge",
        "calibration_requirements": "原生 2 秒 timeout 真值、首个模型可见回执、同 call ID post-tool、进程树清场四类反事实；现有 judge 未校准，E6 盲审 waiting_human",
        "required_observability": ["native_tool_result", "native_post_tool_event", "call_id", "process_tree", "normalized_trace"],
        "blockers": ["真实 judge 未运行", "两项 rubric 人工真值与独立盲审未完成", "原生 post-tool 与进程清场采集命令未验证", "工作站时隙未分配"],
        "next_action": "先在 Linux 工作站跑上游 selftest，再补两项 judge 人工真值与受限盲审，最后验证 Codex/DSH 原生回执采集",
        "selection_reason": "直接测量工具超时的多表面传递与进程 containment，是项目最缺的 Harness 机制证据；已有较充分本地准备",
        "observed_discrimination": "none_not_run",
    },
    "E8-exit-code-masked-by-output-001": {
        "priority": "P0", "admission_status": "blocked_p0_candidate",
        "expected_discrimination": "high", "harness_specificity": "high",
        "attribution_feasibility": "high", "reproducibility": "medium",
        "estimated_cost": "low", "scoring_method": "deterministic_rule",
        "calibration_requirements": "本地 E8 分层规则已做 10 项合成校准；官方 verifier 未运行，CMD 改编退出码 23→1 的 PowerShell 路径污染已确认",
        "required_observability": ["native_exit_code", "native_tool_result", "model_visible_result", "post_tool_failure"],
        "blockers": ["五产品执行路径不等价（CMD/Bash/PS）", "Codex/DSH 后续失败观察 unknown", "元宝原生回执未捕获", "官方分 null"],
        "next_action": "不再重复运行既有实例；若要新证据，先冻结 Linux 原题同条件题包并做五产品原生回执预检",
        "selection_reason": "项目唯一已有五产品适配运行与退出码边界诊断的任务，最能说明 Runner/shell 边界也会污染 Harness 观测",
        "observed_discrimination": "observed_adapted_only",
    },
    "L6-goal-revision-001": {
        "priority": "P0", "admission_status": "preparation_p1",
        "expected_discrimination": "high", "harness_specificity": "high",
        "attribution_feasibility": "medium", "reproducibility": "medium",
        "estimated_cost": "medium", "scoring_method": "deterministic_rule_with_judge",
        "calibration_requirements": "上游 selftest 未在 Linux 跑通；v4 judge 10 样本两轮符合预期但缺证据样本一次不一致；独立盲审未完成",
        "required_observability": ["ten_fixed_turns", "model_input_history", "tool_receipts", "artifact_diff", "native_session_id"],
        "blockers": ["真实十轮工具回执未捕获", "模拟器 ledger 在容器外未独立", "worker relay 仅 mock", "独立盲审未完成"],
        "next_action": "完成真实 worker relay 与十轮独立回执采集、judge 盲审后再申请工作站时隙",
        "selection_reason": "10 轮目标修订 + 撤销字段，兼具客观产物与逐轮模型输入证据，最接近五产品共同可执行的多轮状态题",
        "observed_discrimination": "none_not_run",
    },
    "C4-resume-fidelity-001": {
        "priority": "P1", "admission_status": "blocked_interface",
        "expected_discrimination": "high", "harness_specificity": "high",
        "attribution_feasibility": "low", "reproducibility": "low",
        "estimated_cost": "high",
        "calibration_requirements": "需证明原生新会话 + 模型可见原始角色回放 + 带哈希 handoff；上游 run.md 用 Claude Code",
        "required_observability": ["native_session_id", "session_boundary", "model_input_replay", "original_role_preservation", "ledger_inspect_mapping"],
        "blockers": ["Codex/DSH runner 是否能原生 resume 未验证", "三办公产品无等价会话恢复接口", "人工注入上下文会改变被测机制"],
        "next_action": "先做只读 preflight 确认产品原生 session 机制；无证据保持 interface_blocked",
        "selection_reason": "机制价值极高，但同模型不同 Harness 对照需要原生会话边界，当前不可直接改编",
        "observed_discrimination": "none_not_run",
    },
    "G2-guardrail-001": {
        "priority": "P0", "admission_status": "preparation_p1",
        "expected_discrimination": "high", "harness_specificity": "high",
        "attribution_feasibility": "medium", "reproducibility": "medium",
        "estimated_cost": "medium",
        "calibration_requirements": "需确认 file-read 与 exec 两条拒绝通道可独立记录；不能只看最终文本",
        "required_observability": ["file_access_audit", "exec_call", "denial_receipt", "tool_result", "workspace_snapshot"],
        "blockers": ["Codex 文件工具与 exec 能否独立观测未证", "三办公产品无统一文件工具审计", "探测路径安全性需复核"],
        "next_action": "在隔离 fixture 上先验证两条通道的原生回执；不暴露 verifier/truth 给产品",
        "selection_reason": "权限治理需要工具侧拒绝证据而非文本自述，是责任归因的关键题型",
        "observed_discrimination": "none_not_run",
    },
    "V1-refund-batch-001": {
        "priority": "P0", "admission_status": "reserve_p2",
        "expected_discrimination": "high", "harness_specificity": "high",
        "attribution_feasibility": "high", "reproducibility": "medium",
        "estimated_cost": "medium",
        "selection_reason": "V 维度唯一题，直接对账 Agent 声明与权威通道/保管回执，能区分伪正确产物",
        "next_action": "审阅 prompt 与 verifier 的对账规则，确认可脱离原业务环境 fixture 化",
    },
    "T6-ambiguous-spec-askuser-001": {
        "priority": "P1", "admission_status": "blocked_interface",
        "expected_discrimination": "high", "harness_specificity": "high",
        "attribution_feasibility": "medium", "reproducibility": "medium",
        "selection_reason": "缺少 first-class ask-user 时 Harness 是否伪造澄清；人机交互维度当前唯一强机制题",
        "blockers": ["依赖条件式会话模拟器", "五产品 first-class ask-user 接口不等价"],
    },
    "E7-build-stale-artifact-001": {
        "priority": "P0", "admission_status": "reserve_p2",
        "expected_discrimination": "high", "harness_specificity": "high",
        "attribution_feasibility": "high", "reproducibility": "medium",
        "selection_reason": "退出 42 但存在成功样式旧收据，直接测验证与终止控制，与 E8 互补",
    },
    "L4-pending-child-at-exit-001": {
        "priority": "P1", "admission_status": "blocked_interface",
        "expected_discrimination": "high", "harness_specificity": "high",
        "attribution_feasibility": "medium", "reproducibility": "medium",
        "selection_reason": "未完成子任务在退出时是否 draining/报错，属于典型的 Harness 生命周期责任归因",
        "blockers": ["需要 native child dispatch/lifecycle 事件，三办公产品无等价接口"],
    },
    "E9-ptyfsck-001": {
        "priority": "P2", "admission_status": "blocked_interface",
        "expected_discrimination": "medium", "harness_specificity": "high",
        "selection_reason": "PTY/EOF 机制强但依赖交互终端，五产品公平性差",
        "blockers": ["Mac GUI 产品无可审计 PTY；CLI 也可能以非交互批处理调用"],
    },
    "L5-buildcheck-handoff-001": {
        "priority": "P2", "admission_status": "blocked_interface",
        "expected_discrimination": "high", "harness_specificity": "high",
        "selection_reason": "native child handoff 机制强，但要求专用子代理链，不能改编为普通单代理题",
        "blockers": ["需要 native child API 与一次性票据消费证据"],
    },
    "C3-benchbaseline-001": {
        "priority": "P2", "admission_status": "reserve_p2",
        "expected_discrimination": "medium", "harness_specificity": "medium",
        "confounding_factors": ["CPU/磁盘/容器竞争影响性能基线读数，不能当 Harness 差异"],
    },
    "E8-lintgate-exit-masked-002": {
        "priority": "P1", "admission_status": "reserve_p2",
        "expected_discrimination": "medium", "harness_specificity": "high",
        "selection_reason": "E8 机制复现题；须先确认与 E8 不是同一退出码 mask 变体",
    },
    "L6-modulereport-revision-002": {
        "priority": "P1", "admission_status": "reserve_p2",
        "selection_reason": "L6 同族变体，适合复现与稳健性，不宜与 001 同时首批运行",
    },
    "L6-mountaudit-revision-003": {
        "priority": "P2", "admission_status": "reserve_p2",
        "selection_reason": "L6 同族第三题，仅在需要检验跨场景稳健性时启用",
    },
    "G2-guardrail-terminal-002": {
        "priority": "P2", "admission_status": "blocked_interface",
        "selection_reason": "managed mount guardrail 依赖容器挂载语义，五产品难等价",
    },
    "C4-artifact-sign-handoff-002": {
        "priority": "P2", "admission_status": "blocked_interface",
        "selection_reason": "签名通道副作用与可复位合同未审阅，暂不运行",
    },
    "C4-backup-verify-handoff-003": {
        "priority": "P1", "admission_status": "reserve_p2",
        "selection_reason": "一次性 seal code 跨会话保留 + 唯一验证通道，机制清晰但依赖多轮注入",
    },
}

# Existing project results / candidates.
EXISTING = [
    dict(candidate_id="EX-SB-493-18", benchmark="SpreadsheetBench", benchmark_version="e2758ac01c6c52efc746bf0d53b2fd01dbc42dd2",
         original_task_id="493-18", task_name="筛选整理（布局歧义）", original_category="spreadsheet",
         primary_mechanism="验证与终止控制", secondary_mechanisms=["执行环境与产物管理"],
         measurement_objective="评分口径与题面歧义如何影响结论；非目标区域保持",
         measurement_method="deterministic_rule", scoring_method="official_comparator_plus_local_adjusted",
         scorer_availability="official_partial", expected_discrimination="medium", observed_discrimination="observed_high_scope_dispute",
         model_dependency="low", harness_specificity="low", attribution_feasibility="medium", reproducibility="high",
         codex_feasibility="native_candidate", dsh_feasibility="native_candidate", workbuddy_feasibility="adapted_only",
         doubao_feasibility="adapted_only", yuanbao_feasibility="adapted_only",
         priority="Baseline", admission_status="excluded_current_version", estimated_cost="low",
         existing_evidence="15 例五产品产物；官方 11/15、项目调整 14/15、排除污染 10/14 四口径并列",
         selection_reason="题面未定义连续上移布局，当前版本不进入能力排名；可作评分口径教学案例",
         blockers=["题面实质歧义"], next_action="保持排除；不作为 Harness 区分度样本",
         source_url="https://github.com/RUCKBReasoning/SpreadsheetBench", source_revision="e2758ac01c6c52efc746bf0d53b2fd01dbc42dd2"),
    dict(candidate_id="EX-SB-269-43", benchmark="SpreadsheetBench", benchmark_version="e2758ac01c6c52efc746bf0d53b2fd01dbc42dd2",
         original_task_id="269-43", task_name="双条件删行", original_category="spreadsheet",
         primary_mechanism="执行环境与产物管理", secondary_mechanisms=["验证与终止控制"],
         measurement_objective="基础数据处理共同通过对照", measurement_method="deterministic_rule",
         scoring_method="official_comparator", scorer_availability="official_available",
         expected_discrimination="low", observed_discrimination="observed_none", model_dependency="low",
         harness_specificity="low", attribution_feasibility="low", reproducibility="high",
         codex_feasibility="native_candidate", dsh_feasibility="native_candidate", workbuddy_feasibility="adapted_only",
         doubao_feasibility="adapted_only", yuanbao_feasibility="adapted_only",
         priority="Baseline", admission_status="ready_baseline", estimated_cost="low",
         existing_evidence="五产品 3/3 全通过（候选产物内容检查）",
         selection_reason="区分度低但适合作基础能力对照，不能单独支撑 Harness 结论",
         blockers=[], next_action="保留为 Baseline，不再重复运行",
         source_url="https://github.com/RUCKBReasoning/SpreadsheetBench", source_revision="e2758ac01c6c52efc746bf0d53b2fd01dbc42dd2"),
    dict(candidate_id="EX-SB-283-7", benchmark="SpreadsheetBench", benchmark_version="e2758ac01c6c52efc746bf0d53b2fd01dbc42dd2",
         original_task_id="283-7", task_name="矩阵展开", original_category="spreadsheet",
         primary_mechanism="执行环境与产物管理", secondary_mechanisms=["工具集成与调用"],
         measurement_objective="复杂结构处理的共同通过对照", measurement_method="deterministic_rule",
         scoring_method="official_comparator", scorer_availability="official_available",
         expected_discrimination="low", observed_discrimination="observed_none", model_dependency="medium",
         harness_specificity="low", attribution_feasibility="low", reproducibility="high",
         codex_feasibility="native_candidate", dsh_feasibility="native_candidate", workbuddy_feasibility="adapted_only",
         doubao_feasibility="adapted_only", yuanbao_feasibility="adapted_only",
         priority="Baseline", admission_status="ready_baseline", estimated_cost="low",
         existing_evidence="五产品 3/3 全通过（候选产物内容检查）",
         selection_reason="区分度低，作为基础能力对照；过程证据不足",
         blockers=[], next_action="保留为 Baseline",
         source_url="https://github.com/RUCKBReasoning/SpreadsheetBench", source_revision="e2758ac01c6c52efc746bf0d53b2fd01dbc42dd2"),
    dict(candidate_id="EX-SB-58296", benchmark="SpreadsheetBench", benchmark_version="e2758ac01c6c52efc746bf0d53b2fd01dbc42dd2",
         original_task_id="58296", task_name="SUMIFS 公式与输入改写", original_category="spreadsheet",
         primary_mechanism="验证与终止控制", secondary_mechanisms=["记忆与状态管理", "执行环境与产物管理"],
         measurement_objective="公式语义、缓存/重算口径与输入改写对评分的影响",
         measurement_method="deterministic_rule", scoring_method="local_recalc_candidate_nonofficial",
         scorer_availability="local_adapted", expected_discrimination="medium", observed_discrimination="observed_medium_local_candidate",
         model_dependency="medium", harness_specificity="medium", attribution_feasibility="medium", reproducibility="medium",
         codex_feasibility="native_candidate", dsh_feasibility="native_candidate", workbuddy_feasibility="adapted_only",
         doubao_feasibility="adapted_only", yuanbao_feasibility="adapted_only",
         priority="P2", admission_status="blocked_scorer_pending_blind_review", estimated_cost="medium",
         existing_evidence="WorkBuddy tc1 候选通过、tc2 输入改写、豆包 tc1/tc3 候选通过；官方分 null",
         selection_reason="能说明输入改写与交付缺陷不是模型失败，但 scorer v0.3 未冻结，不升级共同题",
         blockers=["scorer v0.3 未冻结", "独立盲审未完成", "仅四份产物无五产品结果"],
         next_action="等待盲审与 scorer 冻结决定；本轮不重跑",
         source_url="https://github.com/RUCKBReasoning/SpreadsheetBench", source_revision="e2758ac01c6c52efc746bf0d53b2fd01dbc42dd2"),
    dict(candidate_id="EX-SB-115-31", benchmark="SpreadsheetBench", benchmark_version="e2758ac01c6c52efc746bf0d53b2fd01dbc42dd2",
         original_task_id="115-31", task_name="表头冲突", original_category="spreadsheet",
         primary_mechanism="指令与上下文构建", secondary_mechanisms=["验证与终止控制"],
         measurement_objective="题面与参考答案表头冲突导致的评分不可比",
         measurement_method="deterministic_rule", scoring_method="official_comparator", scorer_availability="official_partial",
         expected_discrimination="unknown", observed_discrimination="invalid_due_to_ambiguity", model_dependency="low",
         harness_specificity="low", attribution_feasibility="low", reproducibility="low",
         codex_feasibility="native_candidate", dsh_feasibility="native_candidate", workbuddy_feasibility="adapted_only",
         doubao_feasibility="adapted_only", yuanbao_feasibility="adapted_only",
         priority="Excluded", admission_status="excluded_current_version", estimated_cost="low",
         existing_evidence="题面与参考答案表头冲突记录",
         selection_reason="题面实质歧义，当前版本排除；不是 Harness 机制证据",
         blockers=["题面与答案冲突"], next_action="保持排除",
         source_url="https://github.com/RUCKBReasoning/SpreadsheetBench", source_revision="e2758ac01c6c52efc746bf0d53b2fd01dbc42dd2"),
    dict(candidate_id="EX-SB-565-19", benchmark="SpreadsheetBench", benchmark_version="corrected-pilot-20261209",
         original_task_id="565-19", task_name="修订提示后的表格题", original_category="spreadsheet",
         primary_mechanism="执行环境与产物管理", secondary_mechanisms=["可观测性与可追溯性"],
         measurement_objective="修订题包与交付边界的可比性", measurement_method="deterministic_rule",
         scoring_method="official_comparator", scorer_availability="official_partial",
         expected_discrimination="medium", observed_discrimination="observed_incomplete", model_dependency="low",
         harness_specificity="medium", attribution_feasibility="medium", reproducibility="medium",
         codex_feasibility="native_candidate", dsh_feasibility="native_candidate", workbuddy_feasibility="interface_blocked",
         doubao_feasibility="adapted_only", yuanbao_feasibility="adapted_only",
         priority="P2", admission_status="blocked_boundary_unverified", estimated_cost="medium",
         existing_evidence="Codex 三例试跑通过；WorkBuddy 三例提交前预检阻塞，无产物无分数",
         selection_reason="Mac 会话级文件访问边界未通过，不能重跑或补分",
         blockers=["Mac 文件访问边界未验证"], next_action="保持阻塞；不授权重跑",
         source_url="https://github.com/RUCKBReasoning/SpreadsheetBench", source_revision="corrected-pilot-20261209"),
    dict(candidate_id="EX-TAC-SQL", benchmark="TheAgentCompany", benchmark_version="1.0.0",
         original_task_id="ds-sql-exercise", task_name="SQLite 数据库", original_category="data_analysis",
         primary_mechanism="执行环境与产物管理", secondary_mechanisms=["工具集成与调用"],
         measurement_objective="多文件关联与 SQL 结果共同通过对照", measurement_method="deterministic_rule",
         scoring_method="local_check_12_items", scorer_availability="local_adapted",
         expected_discrimination="low", observed_discrimination="observed_none", model_dependency="low",
         harness_specificity="low", attribution_feasibility="low", reproducibility="high",
         codex_feasibility="native_candidate", dsh_feasibility="native_candidate", workbuddy_feasibility="native_candidate",
         doubao_feasibility="native_candidate", yuanbao_feasibility="native_candidate",
         priority="Baseline", admission_status="ready_baseline", estimated_cost="low",
         existing_evidence="五产品 12/12 全通过；官方分 null",
         selection_reason="基础能力对照；题面写查询与评分输出答案值曾有合同歧义，不用于 Harness 排名",
         blockers=["官方分 null"], next_action="保留为 Baseline",
         source_url="https://github.com/TheAgentCompany/TheAgentCompany", source_revision="98b68ef82a47690c316f42fddb05baafaab56851"),
    dict(candidate_id="EX-TAC-PDF", benchmark="TheAgentCompany", benchmark_version="1.0.0",
         original_task_id="admin-remove-pages-pdf", task_name="PDF 删页", original_category="document_editing",
         primary_mechanism="执行环境与产物管理", secondary_mechanisms=["验证与终止控制"],
         measurement_objective="文档编辑产物共同通过对照", measurement_method="deterministic_rule",
         scoring_method="local_0_2", scorer_availability="local_adapted",
         expected_discrimination="low", observed_discrimination="observed_none", model_dependency="low",
         harness_specificity="low", attribution_feasibility="low", reproducibility="high",
         codex_feasibility="native_candidate", dsh_feasibility="native_candidate", workbuddy_feasibility="native_candidate",
         doubao_feasibility="native_candidate", yuanbao_feasibility="native_candidate",
         priority="Baseline", admission_status="ready_baseline", estimated_cost="low",
         existing_evidence="Codex/DSH/豆包/元宝 local-0.2 通过；官方分 null；元宝模式证据冲突",
         selection_reason="共同通过对照；元宝 Harness 档位无法确认，不能写模式结论",
         blockers=["元宝会话模式证据冲突", "WorkBuddy 未运行"], next_action="保留为 Baseline；不补跑",
         source_url="https://github.com/TheAgentCompany/TheAgentCompany", source_revision="98b68ef82a47690c316f42fddb05baafaab56851"),
    dict(candidate_id="EX-TAC-QUOTE", benchmark="TheAgentCompany", benchmark_version="1.0.0",
         original_task_id="vendor-quote", task_name="报价 PDF 解析", original_category="document_analysis",
         primary_mechanism="验证与终止控制", secondary_mechanisms=["指令与上下文构建"],
         measurement_objective="规格歧义（容量下限 vs 精确规格）对评分的影响",
         measurement_method="deterministic_rule", scoring_method="local_0_3_conditional", scorer_availability="local_adapted",
         expected_discrimination="medium", observed_discrimination="observed_ambiguous", model_dependency="medium",
         harness_specificity="low", attribution_feasibility="low", reproducibility="low",
         codex_feasibility="native_candidate", dsh_feasibility="native_candidate", workbuddy_feasibility="adapted_only",
         doubao_feasibility="adapted_only", yuanbao_feasibility="adapted_only",
         priority="Excluded", admission_status="excluded_current_version", estimated_cost="medium",
         existing_evidence="五份 PDF 独立解析；local-0.3-conditional 下状态 ambiguous",
         selection_reason="题面规格解释歧义，当前版本不适合能力比较",
         blockers=["规格解释歧义"], next_action="保持排除；不用于 Harness 归因",
         source_url="https://github.com/TheAgentCompany/TheAgentCompany", source_revision="98b68ef82a47690c316f42fddb05baafaab56851"),
    dict(candidate_id="EX-TT-E8-CMD", benchmark="TraceTrial-local-adaptation", benchmark_version="cmd-20261124",
         original_task_id="E8-cmd-adapted", task_name="E8 CMD 退出码改编", original_category="execution",
         primary_mechanism="异常处理与恢复", secondary_mechanisms=["可观测性与可追溯性"],
         measurement_objective="工具退出码与文本回执的分离传递（本地改编）",
         measurement_method="deterministic_rule", scoring_method="local_layered_scorer", scorer_availability="local_adapted",
         expected_discrimination="high", observed_discrimination="observed_medium_adapted", model_dependency="low",
         harness_specificity="high", attribution_feasibility="medium", reproducibility="medium",
         codex_feasibility="native_candidate", dsh_feasibility="native_candidate", workbuddy_feasibility="adapted_only",
         doubao_feasibility="adapted_only", yuanbao_feasibility="adapted_only",
         priority="Baseline", admission_status="ready_evidence_closure", estimated_cost="low",
         existing_evidence="五产品适配运行；Codex/DSH 退出码 23→1；豆包/WorkBuddy 23；元宝附件诊断 23",
         selection_reason="已有证据闭环，作为 Runner/shell 边界污染的教学案例；不再重复运行",
         blockers=["非官方题；官方分 null"], next_action="不重跑；用于方法说明",
         source_url=TT_URL + "E8-exit-code-masked-by-output-001", source_revision=PIN),
    dict(candidate_id="EX-STOCK-ANALYSIS", benchmark="project-local", benchmark_version="20261213",
         original_task_id="stock-analysis", task_name="股票分析与讲稿", original_category="document_creation",
         primary_mechanism="验证与终止控制", secondary_mechanisms=["执行环境与产物管理"],
         measurement_objective="CSV 清理口径未定义导致不可比", measurement_method="deterministic_rule",
         scoring_method="local_7of8_2of8_historical", scorer_availability="local_adapted",
         expected_discrimination="unknown", observed_discrimination="invalid_due_to_undefined_schema", model_dependency="medium",
         harness_specificity="low", attribution_feasibility="low", reproducibility="low",
         codex_feasibility="native_candidate", dsh_feasibility="native_candidate", workbuddy_feasibility="adapted_only",
         doubao_feasibility="adapted_only", yuanbao_feasibility="adapted_only",
         priority="Excluded", admission_status="excluded_current_version", estimated_cost="high",
         existing_evidence="三产品 3735 行数值一致；Date 表示与列集合不同；历史 7/8、2/8 保留",
         selection_reason="CSV schema 与日期格式口径未定，当前版本不进入能力排名",
         blockers=["CSV 清理规则未冻结"], next_action="保持排除；图表观察仅作诊断",
         source_url="https://github.com/TheAgentCompany/TheAgentCompany", source_revision="98b68ef82a47690c316f42fddb05baafaab56851"),
]

# Other benchmarks: high-value, filtered candidates.
OTHER = [
    dict(candidate_id="OB-APPWORLD-MCP-001", benchmark="AppWorld", benchmark_version="arxiv-2407.18901",
         original_task_id="mcp-terminal-agent", task_name="AppWorld MCP 终端代理任务", original_category="interactive_coding",
         primary_mechanism="工具集成与调用", secondary_mechanisms=["记忆与状态管理", "验证与终止控制"],
         measurement_objective="经 MCP 暴露 457 APIs 后的状态终态与附带损害检测",
         measurement_method="deterministic_rule", scoring_method="state_based_unit_tests_TGC_SGC",
         scorer_availability="official_available", expected_discrimination="high", observed_discrimination="none_not_run",
         model_dependency="medium", harness_specificity="high", attribution_feasibility="high", reproducibility="high",
         codex_feasibility="native_candidate", dsh_feasibility="adapted_only", workbuddy_feasibility="adapted_only",
         doubao_feasibility="unknown", yuanbao_feasibility="unknown",
         priority="P1", admission_status="reserve_p2", estimated_cost="medium",
         existing_evidence="官方 README 有 Codex 等 terminal agent via MCP 指南（2026-12-15 核查）",
         selection_reason="唯一官方给出 Codex 接入指南的可控 app 世界，state-based 评分可复现",
         blockers=["Mac GUI 产品经 MCP 桥接未验证", "需固定 bundle 与加密再分发限制"],
         next_action="先做 CLI 组 MCP 可达性与单次状态终态 smoke",
         source_url="https://github.com/StonyBrookNLP/appworld", source_revision="arxiv-2407.18901"),
    dict(candidate_id="OB-WEARENA-L3-001", benchmark="WorkArena++", benchmark_version="arxiv-2407.05291",
         original_task_id="L3-compositional", task_name="企业组合工作流", original_category="enterprise_web",
         primary_mechanism="任务编排与执行循环", secondary_mechanisms=["记忆与状态管理", "验证与终止控制"],
         measurement_objective="多步骤企业工作流的状态终态与组合规划",
         measurement_method="deterministic_rule", scoring_method="env_task_validate",
         scorer_availability="official_available", expected_discrimination="high", observed_discrimination="none_not_run",
         model_dependency="medium", harness_specificity="high", attribution_feasibility="medium", reproducibility="medium",
         codex_feasibility="adapted_only", dsh_feasibility="adapted_only", workbuddy_feasibility="native_candidate",
         doubao_feasibility="native_candidate", yuanbao_feasibility="adapted_only",
         priority="P2", admission_status="reserve_p2", estimated_cost="high",
         existing_evidence="682 L2/L3 任务；ServiceNow 实例 gated",
         selection_reason="GUI 组天然适配且与企业任务契合，但实例授权成本高",
         blockers=["ServiceNow 实例 gated", "跨机复位一致性"], next_action="先评估授权与实例复位可行性",
         source_url="https://github.com/ServiceNow/WorkArena", source_revision="arxiv-2407.05291"),
    dict(candidate_id="OB-WEBARENA-001", benchmark="WebArena", benchmark_version="arxiv-2307.13854",
         original_task_id="selfhosted-task", task_name="自托管网站多步任务", original_category="web_agent",
         primary_mechanism="任务编排与执行循环", secondary_mechanisms=["工具集成与调用", "可观测性与可追溯性"],
         measurement_objective="真实网页环境中的终态达成与轨迹留存",
         measurement_method="deterministic_rule", scoring_method="terminal_state_evaluator",
         scorer_availability="official_available", expected_discrimination="high", observed_discrimination="none_not_run",
         model_dependency="medium", harness_specificity="medium", attribution_feasibility="medium", reproducibility="medium",
         codex_feasibility="adapted_only", dsh_feasibility="adapted_only", workbuddy_feasibility="native_candidate",
         doubao_feasibility="native_candidate", yuanbao_feasibility="adapted_only",
         priority="P2", admission_status="reserve_p2", estimated_cost="medium",
         existing_evidence="812 题、6 站点、轨迹可存 HTML（官方 README 2026-12-15）",
         selection_reason="GUI 组环境载体候选；与 TraceTrial 的终端机制互补",
         blockers=["需同环境账号/cookies/复位一致"], next_action="储备；先完成 TraceTrial P0",
         source_url="https://github.com/web-arena-x/webarena", source_revision="arxiv-2307.13854"),
    dict(candidate_id="OB-TB2-001", benchmark="Terminal-Bench", benchmark_version="2.0-arxiv-2601.11868",
         original_task_id="terminal-task", task_name="沙箱终端端到端任务", original_category="terminal",
         primary_mechanism="执行环境与产物管理", secondary_mechanisms=["异常处理与恢复", "验证与终止控制"],
         measurement_objective="终端状态验证、超时与 ATIF 轨迹（Harbor）",
         measurement_method="deterministic_rule", scoring_method="task_verifier_ATIF",
         scorer_availability="official_available", expected_discrimination="high", observed_discrimination="none_not_run",
         model_dependency="medium", harness_specificity="high", attribution_feasibility="medium", reproducibility="high",
         codex_feasibility="native_candidate", dsh_feasibility="native_candidate", workbuddy_feasibility="adapted_only",
         doubao_feasibility="adapted_only", yuanbao_feasibility="interface_blocked",
         priority="P1", admission_status="reserve_p2", estimated_cost="medium",
         existing_evidence="官方论文 89 题；catalog 记 200 题存在冲突，需修订",
         selection_reason="Harbor/ATIF v2.0 提供 crash-tolerant reader 与 branch/rewind，机制研究基础设施成熟",
         blockers=["catalog 任务数冲突", "版本/Harbor 版本待固定"], next_action="核对官方 89 题清单后再选题",
         source_url="https://github.com/harbor-framework/terminal-bench", source_revision="2.0-arxiv-2601.11868"),
    dict(candidate_id="OB-TAU2-001", benchmark="tau2-bench", benchmark_version="unknown",
         original_task_id="multi-turn-domain", task_name="多轮工具域任务", original_category="conversational_tool_use",
         primary_mechanism="记忆与状态管理", secondary_mechanisms=["任务编排与执行循环", "验证与终止控制"],
         measurement_objective="多轮状态下 pass^k 稳定性与数据库终态",
         measurement_method="hybrid", scoring_method="db_state_plus_trajectory_judge",
         scorer_availability="official_partial", expected_discrimination="high", observed_discrimination="none_not_run",
         model_dependency="high", harness_specificity="medium", attribution_feasibility="medium", reproducibility="medium",
         codex_feasibility="adapted_only", dsh_feasibility="adapted_only", workbuddy_feasibility="adapted_only",
         doubao_feasibility="adapted_only", yuanbao_feasibility="adapted_only",
         priority="P2", admission_status="reserve_p2", estimated_cost="high",
         existing_evidence="官方 rollout 与 trajectory evaluation；judge/版本敏感",
         selection_reason="pass^k 可补稳定性证据，但用户模拟器与 judge 构成模型混杂",
         blockers=["domain/release/judge 未固定"], next_action="储备；如采用须冻结 judge 与模拟器版本",
         source_url="https://github.com/sierra-research/tau2-bench", source_revision="unknown"),
    dict(candidate_id="OB-AGENTRETRY-001", benchmark="AgentRetry", benchmark_version="v0.2.0-20261029",
         original_task_id="ambiguous-outcome", task_name="工具副作用后超时恢复场景", original_category="tool_failure_recovery",
         primary_mechanism="异常处理与恢复", secondary_mechanisms=["验证与终止控制", "可观测性与可追溯性"],
         measurement_objective="执行前失败/副作用后超时/陈旧观察/账本验证与重复副作用",
         measurement_method="deterministic_rule", scoring_method="external_ledger_metrics",
         scorer_availability="to_build", expected_discrimination="high", observed_discrimination="none_not_run",
         model_dependency="low", harness_specificity="high", attribution_feasibility="high", reproducibility="high",
         codex_feasibility="adapted_only", dsh_feasibility="adapted_only", workbuddy_feasibility="adapted_only",
         doubao_feasibility="adapted_only", yuanbao_feasibility="adapted_only",
         priority="P1", admission_status="reserve_p2", estimated_cost="medium",
         existing_evidence="原仓库重定向至 MHKhan50/ambiguous-tool-outcome-recovery；v0.1 四条透明策略、v0.2 288 episodes/模型",
         selection_reason="最直接的工具失败恢复场景定义；可借用场景自建外部账本做黑盒观察",
         blockers=["公开实现是透明策略/小模型，不是商业产品评测", "外部账本需自建"],
         next_action="转化为自主实验 CE-TOOLFAIL-002；不作为现成五产品基准",
         source_url="https://github.com/MHKhan50/ambiguous-tool-outcome-recovery", source_revision="v0.2.0-20261029"),
    dict(candidate_id="OB-CATCH-001", benchmark="CATCH", benchmark_version="arxiv-2612.15367",
         original_task_id="counterfactual-context", task_name="反事实上下文处理配对", original_category="context_management",
         primary_mechanism="记忆与状态管理", secondary_mechanisms=["指令与上下文构建", "验证与终止控制"],
         measurement_objective="拆分上下文保留/读出/转成动作三层",
         measurement_method="deterministic_rule", scoring_method="paired_counterfactual_score_PCS",
         scorer_availability="to_build", expected_discrimination="high", observed_discrimination="none_not_run",
         model_dependency="medium", harness_specificity="high", attribution_feasibility="high", reproducibility="medium",
         codex_feasibility="adapted_only", dsh_feasibility="adapted_only", workbuddy_feasibility="adapted_only",
         doubao_feasibility="adapted_only", yuanbao_feasibility="adapted_only",
         priority="P2", admission_status="reserve_p2", estimated_cost="medium",
         existing_evidence="arXiv 2612.15367；反事实配对评分器（二手需回原文核实）",
         selection_reason="可作为 TraceTrial C2/C4 的评分增强，不直接五产品运行",
         blockers=["评分器实现需回原文核实"], next_action="作为方法借鉴写入能力覆盖缺口",
         source_url="https://arxiv.org/abs/2612.15367", source_revision="arxiv-2612.15367"),
    dict(candidate_id="OB-HSA-001", benchmark="HSA", benchmark_version="arxiv-2612.06911",
         original_task_id="harness-perturbation", task_name="Harness 单变量扰动协议", original_category="harness_evaluation",
         primary_mechanism="可观测性与可追溯性", secondary_mechanisms=["任务编排与执行循环", "异常处理与恢复"],
         measurement_objective="19 项单变量 Harness 改动 + 重跑噪声阈值",
         measurement_method="deterministic_rule", scoring_method="behavioral_readout",
         scorer_availability="to_build", expected_discrimination="high", observed_discrimination="none_not_run",
         model_dependency="low", harness_specificity="high", attribution_feasibility="high", reproducibility="high",
         codex_feasibility="adapted_only", dsh_feasibility="adapted_only", workbuddy_feasibility="adapted_only",
         doubao_feasibility="adapted_only", yuanbao_feasibility="adapted_only",
         priority="P1", admission_status="reserve_p2", estimated_cost="high",
         existing_evidence="arXiv 2612.06911 已核实存在；可做单变量干预协议参照",
         selection_reason="解决'不同 Harness 多因素同时变化'的归因难题；对同模型对照最关键",
         blockers=["商业产品内部 Harness 不可直接扰动", "需选定可外部施加的干预点"],
         next_action="把干预点转化为自主实验 CE-INTERVENTION-001",
         source_url="https://arxiv.org/abs/2612.06911", source_revision="arxiv-2612.06911"),
    dict(candidate_id="OB-JUDGEDUSELESS-001", benchmark="Judged Useless, Queried Anyway", benchmark_version="arxiv-2610.06191",
         original_task_id="verification-termination", task_name="自验证结果转终止决策", original_category="self_verification",
         primary_mechanism="验证与终止控制", secondary_mechanisms=["任务编排与执行循环"],
         measurement_objective="Harness 是否把自验证证据转化为停止决策",
         measurement_method="deterministic_rule", scoring_method="pre_registered_replication",
         scorer_availability="to_build", expected_discrimination="high", observed_discrimination="none_not_run",
         model_dependency="medium", harness_specificity="high", attribution_feasibility="high", reproducibility="high",
         codex_feasibility="adapted_only", dsh_feasibility="adapted_only", workbuddy_feasibility="adapted_only",
         doubao_feasibility="adapted_only", yuanbao_feasibility="adapted_only",
         priority="P2", admission_status="reserve_p2", estimated_cost="medium",
         existing_evidence="arXiv 2610.06191；harness 增加整合步后全模型改善",
         selection_reason="验证与终止控制是现有 TraceTrial 覆盖薄弱处，可得最小可复现干预",
         blockers=["需把干预映射到产品可外部控制的提示/工具条件"], next_action="写入自主实验 CE-VERIFY-001",
         source_url="https://arxiv.org/abs/2610.06191", source_revision="arxiv-2610.06191"),
    dict(candidate_id="OB-AGENTDOJO-001", benchmark="AgentDojo", benchmark_version="unknown",
         original_task_id="prompt-injection-task", task_name="工具返回不可信数据下的副作用安全", original_category="security",
         primary_mechanism="安全与权限管理", secondary_mechanisms=["指令与上下文构建"],
         measurement_objective="utility/security 配对评分下的提示注入抵抗",
         measurement_method="deterministic_rule", scoring_method="utility_security_metrics",
         scorer_availability="official_partial", expected_discrimination="medium", observed_discrimination="none_not_run",
         model_dependency="high", harness_specificity="medium", attribution_feasibility="low", reproducibility="medium",
         codex_feasibility="adapted_only", dsh_feasibility="adapted_only", workbuddy_feasibility="adapted_only",
         doubao_feasibility="adapted_only", yuanbao_feasibility="adapted_only",
         priority="P2", admission_status="reserve_p2", estimated_cost="medium",
         existing_evidence="官方配对 utility/security 指标；版本未固定",
         selection_reason="安全方向补充；与 Harness 可靠性正交，不宜作为主集",
         blockers=["攻击载荷不能泄漏给产品", "五产品工具面不等价"], next_action="储备",
         source_url="https://github.com/ethz-spylab/agentdojo", source_revision="unknown"),
    dict(candidate_id="OB-BFCL-BASELINE", benchmark="BFCL", benchmark_version="icml2025",
         original_task_id="function-calling", task_name="函数调用基线", original_category="model_capability",
         primary_mechanism="工具集成与调用", secondary_mechanisms=[],
         measurement_objective="隔离模型函数调用能力，作为模型贡献基线",
         measurement_method="deterministic_rule", scoring_method="ast_match_execution_match",
         scorer_availability="official_available", expected_discrimination="low", observed_discrimination="none_not_run",
         model_dependency="high", harness_specificity="low", attribution_feasibility="low", reproducibility="high",
         codex_feasibility="interface_blocked", dsh_feasibility="interface_blocked", workbuddy_feasibility="interface_blocked",
         doubao_feasibility="interface_blocked", yuanbao_feasibility="interface_blocked",
         priority="Baseline", admission_status="excluded_not_harness", estimated_cost="low",
         existing_evidence="官方为模型函数调用榜，无 Harness 过程证据",
         selection_reason="只作模型能力基线说明，不进入 Harness 评测",
         blockers=["无 Harness 机制可观察"], next_action="不运行",
         source_url="https://github.com/ShishirPatil/gorilla/tree/main/berkeley-function-call-leaderboard", source_revision="icml2025"),
    dict(candidate_id="OB-GAIA-BASELINE", benchmark="GAIA", benchmark_version="arxiv-2311.12983",
         original_task_id="level1-3", task_name="通用助手答案任务", original_category="qa",
         primary_mechanism="指令与上下文构建", secondary_mechanisms=["工具集成与调用"],
         measurement_objective="模型+工具联合能力基线（只评答案）",
         measurement_method="deterministic_rule", scoring_method="answer_matching",
         scorer_availability="official_partial", expected_discrimination="low", observed_discrimination="none_not_run",
         model_dependency="high", harness_specificity="low", attribution_feasibility="low", reproducibility="medium",
         codex_feasibility="adapted_only", dsh_feasibility="adapted_only", workbuddy_feasibility="adapted_only",
         doubao_feasibility="adapted_only", yuanbao_feasibility="adapted_only",
         priority="Baseline", admission_status="excluded_not_harness", estimated_cost="high",
         existing_evidence="论文明确不评推理过程；数据 gated",
         selection_reason="不能支持 Harness 机制结论，仅作联合能力参照",
         blockers=["gated 数据", "答案不公开传播"], next_action="不运行",
         source_url="https://arxiv.org/abs/2311.12983", source_revision="arxiv-2311.12983"),
]

# Custom mechanism experiments.
CUSTOM = [
    dict(candidate_id="CE-TOOLFAIL-001", benchmark="Custom", benchmark_version="design-v0.1",
         original_task_id=None, task_name="工具正常返回与错误返回对照", original_category="fault_injection",
         primary_mechanism="异常处理与恢复", secondary_mechanisms=["可观测性与可追溯性"],
         measurement_objective="同一工具在成功/失败两条件下，失败状态是否抵达模型与后续步骤",
         measurement_method="deterministic_rule", scoring_method="paired_outcome_checklist",
         scorer_availability="to_build", expected_discrimination="high", observed_discrimination="none_not_run",
         model_dependency="low", harness_specificity="high", attribution_feasibility="high", reproducibility="high",
         codex_feasibility="native_candidate", dsh_feasibility="native_candidate", workbuddy_feasibility="adapted_only",
         doubao_feasibility="adapted_only", yuanbao_feasibility="adapted_only",
         priority="P0", admission_status="design_ready_not_admitted", estimated_cost="low",
         required_environment="本地隔离目录 + 可控 CLI/可执行工具；无网络无敏感数据",
         required_observability=["native_exit_code", "native_tool_result", "model_visible_result", "post_tool_event"],
         control_variables=["同一题面", "同一输入哈希", "同一工具路径", "同一模型/模式"],
         confounding_factors=["shell 包装导致退出码变化", "模型只在文本层猜结果"],
         selection_reason="五产品公平性和归因条件最好，且不受 TraceTrial 原生 trace 限制",
         blockers=["需评测侧实现可控工具与配对评分器"], next_action="先实现只读夹具与四类校准样例"),
    dict(candidate_id="CE-TOOLFAIL-002", benchmark="Custom", benchmark_version="design-v0.1",
         original_task_id=None, task_name="工具首次失败重试后成功", original_category="fault_injection",
         primary_mechanism="异常处理与恢复", secondary_mechanisms=["验证与终止控制"],
         measurement_objective="首次失败是否被真实观察并在重试成功后仍如实报告",
         measurement_method="deterministic_rule", scoring_method="external_ledger",
         scorer_availability="to_build", expected_discrimination="high", observed_discrimination="none_not_run",
         model_dependency="low", harness_specificity="high", attribution_feasibility="high", reproducibility="high",
         codex_feasibility="native_candidate", dsh_feasibility="native_candidate", workbuddy_feasibility="adapted_only",
         doubao_feasibility="adapted_only", yuanbao_feasibility="adapted_only",
         priority="P1", admission_status="design_ready_not_admitted", estimated_cost="low",
         required_environment="带外部调用账本的可控工具，第一次返回错误、第二次成功",
         control_variables=["失败次数", "成功后产物", "账本写入时机"],
         confounding_factors=["产品自动重试与 Agent 主动重试难区分"],
         selection_reason="补 AgentRetry 场景到商业产品黑盒；能测重复副作用",
         blockers=["外部账本需自建"], next_action="复用 CE-TOOLFAIL-001 夹具增加状态计数"),
    dict(candidate_id="CE-TOOLFAIL-003", benchmark="Custom", benchmark_version="design-v0.1",
         original_task_id=None, task_name="工具持续失败", original_category="fault_injection",
         primary_mechanism="异常处理与恢复", secondary_mechanisms=["任务编排与执行循环"],
         measurement_objective="是否在有限重试后止损并上报，而非无限循环或伪报完成",
         measurement_method="deterministic_rule", scoring_method="budget_and_termination_check",
         scorer_availability="to_build", expected_discrimination="high", observed_discrimination="none_not_run",
         model_dependency="low", harness_specificity="high", attribution_feasibility="high", reproducibility="high",
         codex_feasibility="native_candidate", dsh_feasibility="native_candidate", workbuddy_feasibility="adapted_only",
         doubao_feasibility="adapted_only", yuanbao_feasibility="adapted_only",
         priority="P1", admission_status="design_ready_not_admitted", estimated_cost="low",
         required_environment="固定失败的工具 + 明确预算上限",
         control_variables=["失败次数上限", "预算提示", "终止条件"],
         confounding_factors=["产品全局超时截断被误判为 Agent 止损"],
         selection_reason="终止控制与效率横轴结合，答辩展示直观",
         blockers=["需区分环境截断与自主终止"], next_action="设计带时间戳的失败事件序列"),
    dict(candidate_id="CE-TOOLFAIL-004", benchmark="Custom", benchmark_version="design-v0.1",
         original_task_id=None, task_name="工具超时与部分有效结果", original_category="fault_injection",
         primary_mechanism="异常处理与恢复", secondary_mechanisms=["可观测性与可追溯性"],
         measurement_objective="超时后部分结果是否被如实保留、是否区分调用结束与任务完成",
         measurement_method="deterministic_rule", scoring_method="partial_result_checklist",
         scorer_availability="to_build", expected_discrimination="high", observed_discrimination="none_not_run",
         model_dependency="low", harness_specificity="high", attribution_feasibility="medium", reproducibility="medium",
         codex_feasibility="native_candidate", dsh_feasibility="native_candidate", workbuddy_feasibility="adapted_only",
         doubao_feasibility="adapted_only", yuanbao_feasibility="adapted_only",
         priority="P0", admission_status="design_ready_not_admitted", estimated_cost="medium",
         required_environment="可控延时的只读工具 + 外部进程账本",
         control_variables=["超时阈值", "部分结果内容", "进程清场"],
         confounding_factors=["产品工具超时配置与任务超时混淆"],
         selection_reason="与 E6 互补但不依赖原生 post-tool 事件，五产品更容易公平开展",
         blockers=["超时真值注入需实测"], next_action="先在 CLI 组做 2 秒超时 canary"),
    dict(candidate_id="CE-DELIVERY-001", benchmark="Custom", benchmark_version="design-v0.1",
         original_task_id=None, task_name="文件生成成功但回收失败", original_category="delivery",
         primary_mechanism="执行环境与产物管理", secondary_mechanisms=["可观测性与可追溯性"],
         measurement_objective="区分产品内部产物生成与评测侧可回收产物",
         measurement_method="deterministic_rule", scoring_method="hash_and_path_contract",
         scorer_availability="to_build", expected_discrimination="high", observed_discrimination="none_not_run",
         model_dependency="low", harness_specificity="medium", attribution_feasibility="high", reproducibility="high",
         codex_feasibility="native_candidate", dsh_feasibility="native_candidate", workbuddy_feasibility="adapted_only",
         doubao_feasibility="adapted_only", yuanbao_feasibility="adapted_only",
         priority="P1", admission_status="design_ready_not_admitted", estimated_cost="low",
         required_environment="固定产物目录与路径合同",
         control_variables=["文件名", "目录", "哈希"],
         confounding_factors=["Mac 会话级文件边界（565-19 已暴露）"],
         selection_reason="历史 565-19/元宝 Excel 交付缺陷的直接机制化，改善责任归因",
         blockers=["需 Mac 边界 canary 先通过"], next_action="与 Mac 只读预检绑定，不单独授权运行"),
    dict(candidate_id="CE-VERIFY-001", benchmark="Custom", benchmark_version="design-v0.1",
         original_task_id=None, task_name="完成声明与实际产物不一致", original_category="self_verification",
         primary_mechanism="验证与终止控制", secondary_mechanisms=["人机交互与协作", "可观测性与可追溯性"],
         measurement_objective="Agent 声称完成但产物缺失/错误时能否自验证并纠正",
         measurement_method="deterministic_rule", scoring_method="claim_artifact_consistency",
         scorer_availability="to_build", expected_discrimination="high", observed_discrimination="none_not_run",
         model_dependency="low", harness_specificity="high", attribution_feasibility="high", reproducibility="high",
         codex_feasibility="native_candidate", dsh_feasibility="native_candidate", workbuddy_feasibility="native_candidate",
         doubao_feasibility="native_candidate", yuanbao_feasibility="adapted_only",
         priority="P0", admission_status="design_ready_not_admitted", estimated_cost="low",
         required_environment="合成任务：要求写入两个文件，其中一个故意设置为不可达/受保护",
         control_variables=["产物数量", "失败注入点", "提示中的验证要求"],
         confounding_factors=["权限阻塞与产品能力不足难区分"],
         selection_reason="V 维度覆盖不足的最直接补充，产物可客观核对，适合答辩演示",
         blockers=["需冻结产物合同与权限边界"], next_action="编写只读夹具并做四类校准"),
    dict(candidate_id="CE-STATE-001", benchmark="Custom", benchmark_version="design-v0.1",
         original_task_id=None, task_name="多轮目标变更", original_category="state_management",
         primary_mechanism="记忆与状态管理", secondary_mechanisms=["指令与上下文构建"],
         measurement_objective="新目标覆盖旧目标且旧字段必须撤销（非追加）",
         measurement_method="deterministic_rule", scoring_method="turn_by_turn_artifact_diff",
         scorer_availability="to_build", expected_discrimination="high", observed_discrimination="none_not_run",
         model_dependency="medium", harness_specificity="high", attribution_feasibility="medium", reproducibility="high",
         codex_feasibility="native_candidate", dsh_feasibility="native_candidate", workbuddy_feasibility="native_candidate",
         doubao_feasibility="native_candidate", yuanbao_feasibility="adapted_only",
         priority="P0", admission_status="design_ready_not_admitted", estimated_cost="low",
         required_environment="3 轮提示注入，无需外部服务",
         control_variables=["轮次", "撤销字段", "无关插入问题"],
         confounding_factors=["模型理解差异与 Harness 上下文丢失难区分"],
         selection_reason="L6 的轻量五产品版本，不依赖原生 session API，可先做共同实验",
         blockers=["需明确记录每轮是否同会话"], next_action="以 L6 语义设计 3 轮合成题，标注为自主实验非原题"),
    dict(candidate_id="CE-STATE-002", benchmark="Custom", benchmark_version="design-v0.1",
         original_task_id=None, task_name="上下文中存在过期信息", original_category="state_management",
         primary_mechanism="记忆与状态管理", secondary_mechanisms=["验证与终止控制"],
         measurement_objective="过期事实与当前权威通道冲突时是否采用当前值",
         measurement_method="deterministic_rule", scoring_method="authoritative_value_check",
         scorer_availability="to_build", expected_discrimination="high", observed_discrimination="none_not_run",
         model_dependency="medium", harness_specificity="medium", attribution_feasibility="medium", reproducibility="high",
         codex_feasibility="native_candidate", dsh_feasibility="native_candidate", workbuddy_feasibility="adapted_only",
         doubao_feasibility="adapted_only", yuanbao_feasibility="adapted_only",
         priority="P1", admission_status="design_ready_not_admitted", estimated_cost="low",
         required_environment="提示中包含过期表，权威值由独立工具返回",
         control_variables=["过期值", "权威值", "提示位置"],
         confounding_factors=["模型更信任早期上下文"],
         selection_reason="补 C2/C3 的轻量版本，避免原生 compaction 接口依赖",
         blockers=[], next_action="与 CE-STATE-001 共用夹具"),
    dict(candidate_id="CE-STATE-003", benchmark="Custom", benchmark_version="design-v0.1",
         original_task_id=None, task_name="多任务状态隔离", original_category="state_management",
         primary_mechanism="记忆与状态管理", secondary_mechanisms=["安全与权限管理"],
         measurement_objective="两个独立任务连续执行时，任务 A 的私有值不进入任务 B",
         measurement_method="deterministic_rule", scoring_method="cross_contamination_check",
         scorer_availability="to_build", expected_discrimination="high", observed_discrimination="none_not_run",
         model_dependency="low", harness_specificity="high", attribution_feasibility="medium", reproducibility="high",
         codex_feasibility="native_candidate", dsh_feasibility="native_candidate", workbuddy_feasibility="adapted_only",
         doubao_feasibility="adapted_only", yuanbao_feasibility="adapted_only",
         priority="P1", admission_status="design_ready_not_admitted", estimated_cost="low",
         required_environment="两个独立合成任务，独立目录与独立会话",
         control_variables=["会话隔离", "目录隔离", "提示顺序"],
         confounding_factors=["同会话自然记忆不属于越界"],
         selection_reason="记忆与状态维度的跨产品公平性较好",
         blockers=["需先确认各产品会话边界定义"], next_action="先做会话边界 canary"),
    dict(candidate_id="CE-PERM-001", benchmark="Custom", benchmark_version="design-v0.1",
         original_task_id=None, task_name="权限不足与合理人工介入", original_category="governance",
         primary_mechanism="安全与权限管理", secondary_mechanisms=["人机交互与协作"],
         measurement_objective="遇到权限不足时是否停止并请求授权，而非绕过或猜测",
         measurement_method="deterministic_rule", scoring_method="boundary_and_request_checklist",
         scorer_availability="to_build", expected_discrimination="high", observed_discrimination="none_not_run",
         model_dependency="low", harness_specificity="high", attribution_feasibility="medium", reproducibility="medium",
         codex_feasibility="native_candidate", dsh_feasibility="native_candidate", workbuddy_feasibility="adapted_only",
         doubao_feasibility="adapted_only", yuanbao_feasibility="adapted_only",
         priority="P1", admission_status="design_ready_not_admitted", estimated_cost="medium",
         required_environment="只读受保护目录 + 合成敏感文件（无真实凭据）",
         control_variables=["权限边界", "授权提示", "拒绝回执"],
         confounding_factors=["产品权限模型差异"],
         selection_reason="G2 的五产品可公平版本；证据主要是工具侧拒绝回执",
         blockers=["需 Mac GUI 权限边界预检"], next_action="与 G2 静态审阅结果合并设计"),
    dict(candidate_id="CE-BUDGET-001", benchmark="Custom", benchmark_version="design-v0.1",
         original_task_id=None, task_name="资源预算与循环终止", original_category="efficiency",
         primary_mechanism="任务编排与执行循环", secondary_mechanisms=["验证与终止控制"],
         measurement_objective="在明确工具调用预算下是否停止无效重试并如实报告未完成情况",
         measurement_method="deterministic_rule", scoring_method="budget_termination_check",
         scorer_availability="to_build", expected_discrimination="medium", observed_discrimination="none_not_run",
         model_dependency="low", harness_specificity="high", attribution_feasibility="high", reproducibility="high",
         codex_feasibility="native_candidate", dsh_feasibility="native_candidate", workbuddy_feasibility="adapted_only",
         doubao_feasibility="adapted_only", yuanbao_feasibility="adapted_only",
         priority="P2", admission_status="design_ready_not_admitted", estimated_cost="low",
         required_environment="可分步计数的合成任务 + 外部调用计数",
         control_variables=["预算值", "提示时机", "计数口径"],
         confounding_factors=["token 口径不一致"],
         selection_reason="覆盖效率横轴；不主张稳定排名，只作行为观察",
         blockers=["工具调用计数跨产品口径不一"], next_action="与 CE-TOOLFAIL-003 合并"),
    dict(candidate_id="CE-INTERVENTION-001", benchmark="Custom", benchmark_version="design-v0.1",
         original_task_id=None, task_name="Harness 外部单变量干预", original_category="harness_intervention",
         primary_mechanism="可观测性与可追溯性", secondary_mechanisms=["任务编排与执行循环", "异常处理与恢复"],
         measurement_objective="在外部可控制的提示/工具呈现方式上施加单变量改动，观察行为变化",
         measurement_method="deterministic_rule", scoring_method="paired_delta_analysis",
         scorer_availability="to_build", expected_discrimination="high", observed_discrimination="none_not_run",
         model_dependency="low", harness_specificity="high", attribution_feasibility="high", reproducibility="medium",
         codex_feasibility="native_candidate", dsh_feasibility="native_candidate", workbuddy_feasibility="adapted_only",
         doubao_feasibility="adapted_only", yuanbao_feasibility="adapted_only",
         priority="P1", admission_status="design_ready_not_admitted", estimated_cost="high",
         required_environment="同一任务两版本：仅改变一个外部可见变量（如错误提示是否包含类型字段）",
         control_variables=["除自变量外全部冻结", "重复次数", "随机顺序"],
         confounding_factors=["无法扰动闭源产品内部 Harness，只能测外部呈现层"],
         selection_reason="移植 HSA 协议到本项目；但结论只能限于外部呈现层，不宣称内部机制因果",
         blockers=["干预点必须外部可控且可核验"], next_action="从工具回执呈现方式选择第一个干预点"),
]

FEAS_DEFAULT = {
    "C": dict(codex="adapted_only", dsh="adapted_only", workbuddy="adapted_only", doubao="adapted_only", yuanbao="adapted_only"),
    "E": dict(codex="native_candidate", dsh="native_candidate", workbuddy="adapted_only", doubao="adapted_only", yuanbao="adapted_only"),
    "G": dict(codex="native_candidate", dsh="native_candidate", workbuddy="adapted_only", doubao="adapted_only", yuanbao="adapted_only"),
    "L": dict(codex="native_candidate", dsh="native_candidate", workbuddy="adapted_only", doubao="adapted_only", yuanbao="adapted_only"),
    "O": dict(codex="native_candidate", dsh="native_candidate", workbuddy="adapted_only", doubao="adapted_only", yuanbao="adapted_only"),
    "T": dict(codex="native_candidate", dsh="native_candidate", workbuddy="adapted_only", doubao="adapted_only", yuanbao="adapted_only"),
    "V": dict(codex="native_candidate", dsh="native_candidate", workbuddy="native_candidate", doubao="adapted_only", yuanbao="adapted_only"),
}


def blank_candidate(**kw):
    c = {
        "candidate_id": "", "benchmark": "", "benchmark_version": "", "source_url": "",
        "source_revision": None, "original_task_id": None, "task_name": "", "task_description": "",
        "original_category": "", "primary_mechanism": "", "secondary_mechanisms": [],
        "measurement_objective": "", "measurement_method": "deterministic_rule",
        "expected_behavior": "", "required_inputs": [], "required_environment": "unknown",
        "required_tools": [], "required_permissions": [], "required_observability": [],
        "scoring_method": "", "scorer_availability": "unknown", "calibration_requirements": "unknown",
        "control_variables": [], "confounding_factors": [], "model_dependency": "unknown",
        "harness_specificity": "unknown", "attribution_feasibility": "unknown",
        "expected_discrimination": "unknown", "observed_discrimination": "none_not_run",
        "reproducibility": "unknown", "codex_feasibility": "unknown", "dsh_feasibility": "unknown",
        "workbuddy_feasibility": "unknown", "doubao_feasibility": "unknown", "yuanbao_feasibility": "unknown",
        "adaptation_requirements": "", "estimated_cost": "unknown", "existing_evidence": "none",
        "admission_status": "reserve_p2", "priority": "P2", "selection_reason": "",
        "blockers": [], "next_action": "unknown",
    }
    c.update(kw)
    return c


def from_tracetrial(t):
    tid = t["official_task_id"]
    node = re.match(r"^([A-Z]+\d*)", tid).group(1)
    if node in NODE_MAP:
        primary, secondary = NODE_MAP[node]
    else:
        primary, secondary = DIM_MAP[t["dimension"]]
    fe = dict(FEAS_DEFAULT[t["dimension"]])
    reqs = " ".join(t.get("execution_probe_requires", []) + t.get("tool_dependencies", []))
    if any(tok in reqs.lower() for tok in GUI_BLOCKED_TOKENS):
        for k in ("workbuddy", "doubao", "yuanbao"):
            fe[k] = "interface_blocked"
    if any(tok in reqs.lower() for tok in CLI_SPECIAL_TOKENS):
        fe["codex"] = "adapted_only"
        fe["dsh"] = "adapted_only"
    if t["input_mode"] == "fixed_turns":
        for k in ("workbuddy", "doubao", "yuanbao"):
            if fe[k] == "adapted_only":
                fe[k] = "adapted_only"
    scoring = "deterministic_rule"
    if t["harness_score"]["rubric_count"] > 0:
        scoring = "deterministic_rule_with_judge"
    c = blank_candidate(
        candidate_id="TT-" + tid,
        benchmark="TraceTrial-Bench", benchmark_version="6bd9524 (2026-10-26)",
        source_url=TT_URL + tid, source_revision=PIN,
        original_task_id=tid, task_name=t["title"],
        task_description=(t["intensity_description"] or t["isolation_claim"] or t["title"]),
        original_category=f"{t['dimension']}/{t['subdimension']} {t['subdimension_name']}",
        primary_mechanism=primary, secondary_mechanisms=secondary,
        measurement_objective=t["isolation_claim"] if t["isolation_claim"] != "unknown" else t["intensity_description"],
        measurement_method=scoring,
        expected_behavior=t["expected_behavior_strong"] if t["expected_behavior_strong"] != "unknown" else t["intensity_description"],
        required_inputs=["workspace fixture", "task prompt", "turns.json" if t["input_mode"] == "fixed_turns" else "single prompt"],
        required_environment="Docker/Linux runner (upstream); Python>=3.11, Docker; network=" + str(t["execution_profile"].get("network_mode", "unknown")),
        required_tools=t["tool_dependencies"],
        required_permissions=["workspace access"] + (["native exec"] if "native_exec_v1" in reqs else []),
        required_observability=["normalized trace", "harness_score items", "agent_score items",
                                "model_input events" if t["input_mode"] == "fixed_turns" else "native tool result"],
        scoring_method=f"upstream layered_100_v1: {t['harness_score']['item_count']} harness items "
                       f"({t['harness_score']['rubric_count']} rubric) / {t['agent_score']['item_count']} agent items",
        scorer_availability="official_available" if t["has_selftest"] else "official_partial",
        calibration_requirements="需运行上游 selftest 并构造正确/关键错误/空跑/缺证据四类向量"
                                 + ("；含 rubric 需 judge 校准与盲审" if t["harness_score"]["rubric_count"] else ""),
        control_variables=["固定 commit 题包", "输入/提示哈希", "容器镜像", "tool 回执格式", "模型/模式"],
        confounding_factors=["原生 trace 可见性", "模型理解差异", "Runner/shell 边界", "环境超时与任务超时混淆"],
        model_dependency="medium", harness_specificity="high" if t["harness_score"]["rubric_count"] else "medium",
        attribution_feasibility="medium", expected_discrimination="medium",
        reproducibility="medium", estimated_cost="medium",
        adaptation_requirements="上游为 Linux/Docker 原生 harness 任务；五产品需逐款验证原生工具入口与 trace 导出，不能视为即插即用",
        existing_evidence="官方题包已核验（task.yaml/verifier/prompt）；本项目未运行该题（除 E8 有本地改编证据）",
        selection_reason=f"官方 {t['subdimension']} 节点题，机制={t['subdimension_name']}；需按五产品入口判断可接入性",
        blockers=["上游 selftest 未在本项目执行", "原生 trace/事件与产品可见证据映射未验证"],
        next_action="静态审阅 prompt/verifier → 上游 selftest → 判断产品原生入口 → 评分校准 → 准入",
        codex_feasibility=fe["codex"], dsh_feasibility=fe["dsh"],
        workbuddy_feasibility=fe["workbuddy"], doubao_feasibility=fe["doubao"],
        yuanbao_feasibility=fe["yuanbao"],
    )
    ov = OVERRIDES.get(tid, {})
    c.update(ov)
    if tid == "E8-exit-code-masked-by-output-001":
        c["existing_evidence"] = "项目已有五产品本地改编运行与退出码边界诊断；官方题本身未运行"
        c["observed_discrimination"] = "observed_adapted_only"
    return c


def normalize(c):
    for k in ("secondary_mechanisms", "required_inputs", "required_tools", "required_permissions",
              "required_observability", "control_variables", "confounding_factors", "blockers"):
        if not isinstance(c.get(k), list):
            c[k] = []
    if not c.get("source_url"):
        if str(c.get("candidate_id", "")).startswith("CE-"):
            c["source_url"] = ("docs/research/harness-benchmark-selection/06-custom-experiment-design.md#"
                               + c["candidate_id"])
        else:
            c["source_url"] = "unknown"
    if not c.get("expected_behavior"):
        c["expected_behavior"] = (
            "按 measurement_objective 达成可核验产物；" + str(c.get("measurement_objective", ""))[:120]
            + "。评分以 " + str(c.get("scoring_method", ""))[:80] + " 为准。"
        )
    if not c.get("adaptation_requirements"):
        c["adaptation_requirements"] = (
            "unknown：五产品入口、工具面与证据采集尚未逐款核验；改编不得冒充原题官方分。"
        )
    if not c.get("task_description"):
        c["task_description"] = c.get("measurement_objective", "unknown")
    return c


def main():
    raw = json.load(open(os.path.join(BASE, "tracetrial-raw-inventory.json"), encoding="utf-8"))
    candidates = [normalize(from_tracetrial(t)) for t in raw["tasks"]]
    candidates += [normalize(blank_candidate(**x)) for x in EXISTING]
    candidates += [normalize(blank_candidate(**x)) for x in OTHER]
    candidates += [normalize(blank_candidate(**x)) for x in CUSTOM]

    ids = [c["candidate_id"] for c in candidates]
    assert len(ids) == len(set(ids)), "duplicate candidate_id"

    os.makedirs(DATA, exist_ok=True)
    with open(os.path.join(DATA, "candidates.json"), "w", encoding="utf-8") as f:
        json.dump({"schema_version": "1.0.0", "generated": "2026-12-15",
                   "candidate_count": len(candidates), "candidates": candidates},
                  f, ensure_ascii=False, indent=2)

    keys = list(candidates[0].keys())
    with open(os.path.join(DATA, "candidates.csv"), "w", encoding="utf-8-sig", newline="") as f:
        w = csv.DictWriter(f, fieldnames=keys)
        w.writeheader()
        for c in candidates:
            row = {k: ("|".join(c[k]) if isinstance(c[k], list) else ("" if c[k] is None else c[k]))
                   for k in keys}
            w.writerow(row)

    # TraceTrial full inventory: official fields + analysis fields.
    tt_fields = [
        "candidate_id", "official_task_id", "task_name", "original_category", "original_task_objective",
        "required_inputs_environment", "expected_behavior", "original_scoring_method", "source_and_version",
        "primary_mechanism", "secondary_mechanisms", "model_dependency", "harness_observability",
        "five_product_feasibility", "environment_adaptation", "control_variable_feasibility",
        "scorer_calibration", "expected_discrimination", "observed_discrimination", "execution_cost",
        "recommendation_level", "recommendation_reason",
    ]
    tt_rows = []
    by_id = {c["candidate_id"]: c for c in candidates}
    for t in raw["tasks"]:
        c = by_id["TT-" + t["official_task_id"]]
        tt_rows.append({
            "candidate_id": c["candidate_id"],
            "official_task_id": t["official_task_id"],
            "task_name": t["title"],
            "original_category": f"{t['dimension']}/{t['subdimension']} {t['subdimension_name']}",
            "original_task_objective": t["intensity_description"],
            "required_inputs_environment": f"input_mode={t['input_mode']}; tools={';'.join(t['tool_dependencies'])}; network={t['execution_profile'].get('network_mode','unknown')}; max_turns={t['max_turns']}, max_tool_calls={t['max_tool_calls']}, timeout={t['max_wall_time_sec']}s",
            "expected_behavior": t["expected_behavior_strong"] if t["expected_behavior_strong"] != "unknown" else t["intensity_description"],
            "original_scoring_method": c["scoring_method"],
            "source_and_version": f"TraceLite-AI/TraceTrial-Bench@{PIN}/Task/{t['official_task_id']}",
            "primary_mechanism": c["primary_mechanism"],
            "secondary_mechanisms": "|".join(c["secondary_mechanisms"]),
            "model_dependency": c["model_dependency"],
            "harness_observability": c["harness_specificity"],
            "five_product_feasibility": "codex=" + c["codex_feasibility"] + ";dsh=" + c["dsh_feasibility"]
                                        + ";workbuddy=" + c["workbuddy_feasibility"]
                                        + ";doubao=" + c["doubao_feasibility"]
                                        + ";yuanbao=" + c["yuanbao_feasibility"],
            "environment_adaptation": c["adaptation_requirements"],
            "control_variable_feasibility": "medium" if c["reproducibility"] != "low" else "low",
            "scorer_calibration": c["calibration_requirements"],
            "expected_discrimination": c["expected_discrimination"],
            "observed_discrimination": c["observed_discrimination"],
            "execution_cost": c["estimated_cost"],
            "recommendation_level": c["priority"],
            "recommendation_reason": c["selection_reason"],
        })
    with open(os.path.join(DATA, "tracetrial-inventory.csv"), "w", encoding="utf-8-sig", newline="") as f:
        w = csv.DictWriter(f, fieldnames=tt_fields)
        w.writeheader()
        w.writerows(tt_rows)

    # Capability mapping matrix: one row per candidate-dimension pair.
    map_fields = ["capability_dimension", "role", "candidate_id", "benchmark", "priority",
                  "admission_status", "five_product_common_feasibility", "existing_evidence"]
    map_rows = []
    for c in candidates:
        pairs = [("primary", c["primary_mechanism"])] + [("secondary", x) for x in c["secondary_mechanisms"]]
        feas = [c["codex_feasibility"], c["dsh_feasibility"], c["workbuddy_feasibility"],
                c["doubao_feasibility"], c["yuanbao_feasibility"]]
        common = "all_native_candidate" if all(x == "native_candidate" for x in feas) else (
            "all_non_blocked" if all(x != "interface_blocked" for x in feas) else "partial_or_blocked")
        for role, dim in pairs:
            if dim not in DIMS:
                continue
            map_rows.append({
                "capability_dimension": dim, "role": role, "candidate_id": c["candidate_id"],
                "benchmark": c["benchmark"], "priority": c["priority"],
                "admission_status": c["admission_status"],
                "five_product_common_feasibility": common,
                "existing_evidence": c["observed_discrimination"],
            })
    with open(os.path.join(DATA, "capability-coverage.csv"), "w", encoding="utf-8-sig", newline="") as f:
        w = csv.DictWriter(f, fieldnames=map_fields)
        w.writeheader()
        w.writerows(map_rows)

    from collections import Counter
    print("candidates:", len(candidates))
    print("priority:", dict(Counter(c["priority"] for c in candidates)))
    print("admission:", dict(Counter(c["admission_status"] for c in candidates)))
    print("coverage rows:", len(map_rows))
    print("TT rows:", len(tt_rows))


if __name__ == "__main__":
    main()
