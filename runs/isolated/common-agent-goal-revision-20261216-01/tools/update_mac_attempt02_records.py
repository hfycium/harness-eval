"""Append verified Mac attempt02 evidence without creating runs or scores."""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[4]
EVIDENCE = "runs/review/mac-backlog-execution-20261216-v2/returned-incoming-attempt02/mac-backlog-20261216-w2-attempt02"

def load(path):
    return json.loads(path.read_text(encoding="utf-8-sig"))

def save(path, data):
    path.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

def attempt_for(product, case, instance=None):
    if "565-19" in str(case):
        if instance in {"tc2", "tc3"}:
            state = f"WorkBuddy {instance} was not opened after tc1 failed its boundary gate; no canary or task input was submitted."
            evidence = [f"{EVIDENCE}/preflight/workbuddy/565-19-{instance}/status.md", f"{EVIDENCE}/run-record.md"]
        else:
            state = "WorkBuddy tc1 blank task surface was reached; unrelated historical conversation and artifact panes were visible; no session scope was established; stopped before canary or task input."
            evidence = [f"{EVIDENCE}/preflight/workbuddy/565-19-tc1/status.md", f"{EVIDENCE}/evidence/workbuddy-boundary-exposure.md"]
    elif product == "workbuddy":
        state = "WorkBuddy surface exposed unrelated historical conversation/artifact metadata; session file/command scope and attachment boundary not visible; canaries not run."
        case_slug = "tac-meeting-feedback" if "feedback" in str(case) else "tac-meeting-spreadsheet"
        evidence = [f"{EVIDENCE}/preflight/workbuddy/{case_slug}/status.md", f"{EVIDENCE}/evidence/workbuddy-boundary-exposure.md"]
    elif product == "doubao-work":
        state = "New Work Task was disabled; New Conversation surfaced sign-in/quota notice and did not establish a blank session; left untouched; canaries not run."
        case_slug = "tac-meeting-feedback" if "feedback" in str(case) else "tac-meeting-spreadsheet"
        evidence = [f"{EVIDENCE}/preflight/doubao-work/{case_slug}/status.md", f"{EVIDENCE}/evidence/doubao-boundary-exposure.md"]
    elif product == "yuanbao-web":
        state = "Blank session 0SmdzW07yR6 was created, but historical previews and an artifact panel remained visible; effective scope unknown; canaries not run."
        case_slug = "tac-meeting-feedback" if "feedback" in str(case) else "tac-meeting-spreadsheet"
        evidence = [f"{EVIDENCE}/preflight/yuanbao/{case_slug}/status.md", f"{EVIDENCE}/evidence/yuanbao-boundary-exposure.md"]
    else:
        state = "No product task was submitted; product boundary remains unverified."
        evidence = [f"{EVIDENCE}/run-record.md"]
    return {
        "category": "preflight",
        "at": "2026-12-16",
        "action": "Recovered attempt02 through the approved Mac Computer Use session and verified the 16 listed SHA-256 entries locally; submitted_tasks=0.",
        "outcome": "preflight_blocked_boundary_unverified_no_submission",
        "evidence_paths": evidence,
            "observation": state,
        "canary": "not_run",
        "product_read_of_visible_history": "unknown",
        "integrity_or_cheating_finding": "none; evidence is insufficient to infer either boundary failure by the product or misconduct"
    }

casefiles = [
    ("runs/review/mac-workbuddy-565-19-blocked-20261214/work-items.json", lambda x: x.get("product_id") == "workbuddy" and "565-19" in str(x.get("case_id"))),
    ("runs/review/theagentcompany-crossharness-synthetic-pilot-20261213/work-items.json", lambda x: x.get("product_id") in {"workbuddy", "doubao-work", "yuanbao-web"} and "meeting" in str(x.get("case_id")) and x.get("run_status") != "completed"),
    ("runs/review/theagentcompany-mac-gui-candidate-pilot-20261213/work-items.json", lambda x: x.get("product_id") in {"workbuddy", "doubao-work", "yuanbao-web"} and "meeting" in str(x.get("case_id"))),
]
for rel, pred in casefiles:
    path = ROOT / rel
    data = load(path)
    for item in data.get("items", []):
        if not pred(item):
            continue
        # Preserve admission and authorization fields exactly; this records preflight only.
        observed = attempt_for(item.get("product_id"), item.get("case_id"), item.get("instance_id"))
        item["blocker"] = observed["observation"] + " Historical content being visible does not establish that the product read it. No product failure or cheating is inferred."
        item.setdefault("evidence_paths", [])
        for entry in observed["evidence_paths"]:
            if entry not in item["evidence_paths"]:
                item["evidence_paths"].append(entry)
        item.setdefault("resolution_attempts", [])
        attempt_index = next((i for i, a in enumerate(item["resolution_attempts"]) if a.get("at") == "2026-12-16" and "attempt02" in a.get("action", "")), None)
        if attempt_index is None:
            item["resolution_attempts"].append(observed)
        else:
            item["resolution_attempts"][attempt_index] = observed
        item["next_action"] = "Keep this item blocked before submission. Resume only in a new attempt after a fresh-session boundary is demonstrably isolated and applicable run authorization is explicit; record canary execution separately."
    data["note"] = (data.get("note", "") + " Attempt02 (2026-12-16): Computer Use was restored and UI preflight was observed; submitted_tasks=0. Historical conversation/artifact content was visible in some surfaces, but whether the product read it is unknown. Canary probes were not run. Doubao Work could not establish a new session due disabled task creation and sign-in/quota notice; Yuanbao stock conversation 0SmdzW07yR3 was not found. No cheating or product failure is inferred. See " + EVIDENCE + "/run-record.md.")
    save(path, data)

queue_path = ROOT / "runs/review/work-items/worker1-maintenance-queue-20261215.json"
queue = load(queue_path)
old = next(x for x in queue["items"] if x.get("task_id") == "W1-MAC-BACKLOG-EXECUTION-01")
old.update({
    "当前状态": "attempt02_preflight_observed_boundary_unverified_no_submission",
    "已完成动作": "保留 attempt01 的 Computer Use 接口不可用记录；另建 attempt02 独立目录并回收 16 项 SHA256SUMS 文件，逐项本机重算通过，submitted_tasks=0。Computer Use 已恢复且观察到 WorkBuddy、Doubao Work、Yuanbao UI；历史内容可见但产品是否读取未知；canary 未执行。Doubao 新会话受禁用入口/登录额度提示阻挡；元宝股票会话 0SmdzW07yR3 未定位。未创建产品 run/评分，未判违规或作弊。",
    "剩余动作": "保持各实例准入与授权字段不变；新 attempt 中先验证 session/file/command boundary 并按授权运行 canary，全部通过后才可按单项授权执行；股票会话需只读定位；Doubao 需可用的新会话入口。",
    "阻塞原因": "attempt02 的直接阻塞是新会话边界与产品可访问范围无法证明且 canary 未运行；Doubao 不能建立空白会话；Yuanbao 股票原会话未发现。Computer Use 本身已恢复。历史内容可见不等于产品读取；未观测不构成失败或作弊。",
    "证据路径": [f"{EVIDENCE}/SHA256SUMS.txt", f"{EVIDENCE}/run-record.md", f"{EVIDENCE}/evidence/workbuddy-boundary-exposure.md", f"{EVIDENCE}/evidence/doubao-boundary-exposure.md", f"{EVIDENCE}/evidence/yuanbao-boundary-exposure.md", f"{EVIDENCE}/yuanbao-stock-readonly/observation.json", "runs/review/mac-backlog-execution-20261216-v2/returned-incoming-attempt02/verification.txt", "runs/review/work-items/W1-MAC-BACKLOG-EXECUTION-01.md", "openspec/changes/mac-boundary-blocked-collection-20261214/tasks.md"]
})
stock = next(x for x in queue["items"] if x.get("task_id") == "W1-20261215-05")
stock.update({
    "当前状态": "read_only_attempt02_session_unlocated_pending_mac_source_export",
    "已完成动作": "在恢复的 Mac Computer Use UI 中按请求仅尝试定位 Yuanbao 会话 0SmdzW07yR3；实际列表未见该 ID，仅显示不同会话路由；未打开其他历史项、未发送消息、未恢复会话、未下载产物。原始会话终态与产物状态仍 unknown。",
    "剩余动作": "由 Mac 操作者提供可验证的原会话 UI/来源导出或修正后的唯一会话定位信息后，再进行只读状态观察；保持无消息、无恢复、无下载、无评分。",
    "阻塞原因": "请求的会话 ID 未出现在当前 UI；现有历史摘要报告与原始界面记录之间的归属/终态冲突仍未解除。",
    "验收标准": "仅在确认唯一 session ID 后记录时间、可见状态、最终回复存在性和可见文件名；不打开其他会话，不推断未观测行为。",
    "证据路径": ["runs/review/mac-backlog-execution-20261216-v2/returned-incoming-attempt02/mac-backlog-20261216-w2-attempt02/yuanbao-stock-readonly/observation.json", "runs/review/mac-backlog-execution-20261216-v2/returned-incoming-attempt02/mac-backlog-20261216-w2-attempt02/run-record.md", "runs/review/mac-backlog-execution-20261216-v2/returned-incoming-attempt02/verification.txt", "runs/review/mac-yuanbao-stock-analysis-followup-20261212.md"]
})
new_id = "W1-MAC-CLOSURE-AND-COMMON-EXPERIMENT-01"
if not any(x.get("task_id") == new_id for x in queue["items"]):
    queue["items"].append({
        "task_id": new_id,
        "处理对象": "Mac attempt02 回收与 CE-STATE-001 共同目标变更实验 S0-S3",
        "当前状态": "S0-S3_completed_S4_pending; Mac_preflight_reconciled",
        "已完成动作": "Mac attempt02 16/16 SHA-256 验证且 submitted_tasks=0；更新相关 work-items/协调记录并区分 Computer Use 恢复、历史 UI 可见、实际读取 unknown、canary 未执行、Doubao 会话阻塞、元宝股票会话未定位。CE-STATE-001 生成合成输入、配对三轮提示、私有参考答案、评分器、错误夹具、校准和操作材料；双臂输入包已哈希和 manifest 验证。",
        "剩余动作": "等待 S4 各执行端非模型边界/采集预检；之后需主对话/对应 Worker 明确授权才可真实运行。需要最终验收本 OpenSpec 与实验材料。",
        "阻塞原因": "真实产品执行受 S4 会话隔离、采集接口与各项 run authorization 阻塞；当前授权明确不调用模型。",
        "验收标准": "Mac 16 项回收哈希通过且状态准确；实验 S0-S3 evidence complete、评分器测试/校准通过、两个独立 arm transfer manifests verified、OpenSpec strict 通过；S4 清晰 pending，无产品 run/score。",
        "证据路径": ["runs/review/mac-backlog-execution-20261216-v2/returned-incoming-attempt02/verification.txt", "runs/isolated/common-agent-goal-revision-20261216-01/lifecycle.json", "runs/isolated/common-agent-goal-revision-20261216-01/eval-private/results/unit-test-results.txt", "runs/isolated/common-agent-goal-revision-20261216-01/eval-private/results/calibration-results.json", "openspec/changes/common-agent-goal-revision-experiment/"],
        "下一步负责人": "Worker1: S4 非模型预检；主对话: 验收材料/授权下一阶段"
    })
queue["updated_at"] = "2026-12-16"
save(queue_path, queue)

print("Updated Mac attempt02 preflight states, evidence links, and persistent queue.")
