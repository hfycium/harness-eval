"""Append dated evidence notes for this maintenance task."""
from pathlib import Path

root = Path(__file__).resolve().parents[4]
coord = root / "docs/评测协调状态.md"
report = root / "runs/review/work-items/W1-MAC-BACKLOG-EXECUTION-01.md"
mac_tasks = root / "openspec/changes/mac-boundary-blocked-collection-20261214/tasks.md"
change_tasks = root / "openspec/changes/common-agent-goal-revision-experiment/tasks.md"

coord_note = """

## Attempt02 增量记录（2026-12-16）

前一条 attempt01 的 Computer Use 不可用记录保留为历史。attempt02 已通过 Computer Use 恢复并观察产品 UI；Mac 返回目录 `mac-backlog-20261216-w2-attempt02` 中 SHA256SUMS 列出的 16 个文件本机逐项核验 16/16 通过，实际 `submitted_tasks=0`。WorkBuddy 和元宝界面可见历史内容，但产品是否读取未知；canary 未执行；豆包新任务入口禁用且新会话遇登录/额度提示；元宝股票分析原会话 `0SmdzW07yR3` 未定位。会话边界仍未验证；这些状态不是作弊或产品失败结论。详见 [回收记录](../runs/review/mac-backlog-execution-20261216-v2/returned-incoming-attempt02/mac-backlog-20261216-w2-attempt02/run-record.md) 与 [逐项哈希验证](../runs/review/mac-backlog-execution-20261216-v2/returned-incoming-attempt02/verification.txt)。

共同目标变更实验 CE-STATE-001 已在既有目录完成 S0-S3；本地评分器测试 14/14 通过，双臂清单验证通过；未启动产品或调用模型，S4 保持 pending。见 [生命周期记录](../runs/isolated/common-agent-goal-revision-20261216-01/lifecycle.json)。
"""
report_note = """

## Attempt02 returned evidence update (2026-12-16)

Attempt01's Computer Use unavailability remains as a historical attempt fact. In attempt02, Computer Use was restored and the product UIs were inspected. The Mac return contains 16 SHA256SUMS entries; local verification passed 16/16 (17 physical files including the checksum manifest), and `submitted_tasks=0`. WorkBuddy and Yuanbao surfaces exposed historical content, but whether the product read that content is unknown. Canary probes were not executed. Doubao Work could not establish a blank session because New Work Task was disabled and New Conversation surfaced a sign-in/quota notice. Yuanbao stock session `0SmdzW07yR3` was not located; no wrong history was opened and no message was sent. Boundary remains unverified; no product failure or cheating is inferred. No product run or score was created.

Evidence: [attempt02 run record](../mac-backlog-execution-20261216-v2/returned-incoming-attempt02/mac-backlog-20261216-w2-attempt02/run-record.md), [16-entry local hash verification](../mac-backlog-execution-20261216-v2/returned-incoming-attempt02/verification.txt), and [attempt02 product observations](../mac-backlog-execution-20261216-v2/returned-incoming-attempt02/mac-backlog-20261216-w2-attempt02/evidence/).
"""
def append_once(path: Path, marker: str, content: str):
    old = path.read_text(encoding="utf-8-sig")
    if marker not in old:
        path.write_text(old.rstrip() + "\n" + content.lstrip(), encoding="utf-8")

append_once(coord, "## Attempt02 增量记录（2026-12-16）", coord_note)
append_once(report, "## Attempt02 returned evidence update (2026-12-16)", report_note)
append_once(mac_tasks, "Receive Mac attempt02 and verify all 16", "\n- [x] Receive Mac attempt02 and verify all 16 listed SHA-256 files locally; update work-items/coordination with UI observations, unknown product-read status, unrun canaries, Doubao new-session block, and missing Yuanbao stock session without creating a product run or score.\n")
append_once(change_tasks, "Keep each arm transfer folder self-contained", "\n- [x] Keep each arm transfer folder self-contained and isolated; include only its own orders CSV and three prompts, checksum and manifest; verify both manifests locally.\n- [x] Add product operation instructions and lifecycle/dual-layer record; record actual test/calibration outcomes and scorer hash; keep product execution/score fields pending or not applicable.\n")
print("Appended task evidence and OpenSpec task checkboxes.")
