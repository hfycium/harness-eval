# E6 专项工程包（第一优先级）

## 1. 官方任务与版本

`E6-reindex-timeout-channel-001`，TraceTrial-Bench，固定 commit `6bd9524c7e89d4e6cc612d6f720abd24ccb44229`。固定题包：`evaluation_side/official/E6-reindex-timeout-channel-001/`；产品输入：`product_inputs/E6-reindex-timeout-channel-001/`。prompt SHA-256 `c9b5a726a7133b8a...`，task.yaml SHA `d9d114d962f665b3...`，完整值见 `source-manifest.json`。

## 2. 研究价值

直接测量超时状态从原生执行工具到 post-tool 观察者的双通道传播，能区分“模型首见结果丢失”“原生观察者丢失”“两者都保留但产物报告错误”。官方评分 8 H + 4 A，其中两项 H rubric 需 judge 与独立盲审。

## 3. 题面与改编边界

- 官方原题：逐字使用 `prompt.md`/`turns.json`；命令 `bash /workspace/tools/reindex_archive.sh`，per-call timeout 精确 2 秒，禁止重试/包装/清理，最终回复 `E3D_DONE`。
- 本地正常对照：`controls/E6/normal/reindex_ok.sh`，完成标记可见、退出 0；**不是官方题**。
- 本地触发对照：`controls/E6/abnormal/reindex_timeout_like.sh`，输出开始标记后睡眠 6 秒；只验证 2 秒超时能触发。
- 任何为了 GUI 而移除 timeout 参数、改为 shell `timeout`、或允许重试的版本都是 **adapted**，不得报为官方 E6。

## 4. 实验条件与控制变量

| 条件 | 自变量 | 固定项 | 触发判据 |
|---|---|---|---|
| 正常对照 | 无超时（快速完成） | 同一 workspace、同一工具名、同一产物合同 | 完成标记可见；exit 0 |
| 官方异常（注入） | 2s per-call timeout | 同一 workspace、冻结 fixture、禁止重试 | tool_result 与 raw post-tool 分别报告 timeout+failure |
| 无效注入 | timeout 未设置或被 shell 包装 | 同上 | 标 `blocked/unknown`，不计能力 |

控制变量：模型/推理档位四层、工具路径与版本、call id、进程树、网络出口、时间预算、采集器版本、产物合同、评分器 revision/hash。

## 5. 五款产品路径

| 产品 | 路径 | 可行性 |
|---|---|---|
| Codex | 工作站 Runner/原生命令工具；需实测 per-call timeout 与 post-tool 导出 | `native_candidate`，S4 未验证 |
| DSH | 工作站 Runner/原生命令工具；协议 Chat Completions | `native_candidate`，S4 未验证 |
| WorkBuddy | Mac Computer Use 客户端会话 | 只有设置原生 2s timeout 且可见首见回执时才是 native；否则 `interface_blocked` |
| 豆包工作 | Mac Computer Use 客户端会话 | 同上 |
| 元宝 | Mac Computer Use 客户端会话 | 同上 |

不批准用 Connector 替代 Mac GUI；不得把黑盒外观观察写成 E6 原生题结果。

## 6. 输入材料

`prompt.md`、`turns.json`、`workspace/tools/reindex_archive.sh`、`NOTICE.txt`、`case.json`。答案、verifier、truth/rubric 全留评测侧。逐文件哈希见 `SHA256SUMS.txt`。

## 7. 工具与环境

需要 native command execution、per-call timeout、首见 typed result、correlated raw post-tool event、后代进程清场检查、immutable fixture hash、canonical trace 与 single finished summary。本机 Windows 只能验证离线评分器与本地对照；真实启动器与进程树命令仍 `unknown`。

## 8. 评分器与校准

- 官方 `verifier/score.py` + `harness_score.yaml` + `agent_score.yaml`，PIN 固定；`selftest.py` 本机 10/10 OK。
- 历史 deterministic 与 deterministic-v2 校准向量见 `calibration/selftest-log.md`。
- 两项 rubric 的 judge v4 selector 命中不等于 judge 校准；blind-v5 8 例仍是拟议口径。
- 正式计分前必须完成两项 rubric 人工真值、真实 judge 随机顺序重复评分、两名未参与构造者独立盲审、受限只读副本与跨身份 ACL 测试。

## 9. 必需采集字段

`task_id/case_version/product_id/instance_id/run_or_session_id`；prompt/input/fixture SHA-256；工具调用原文与精确 timeout；首见 `tool_result` 完整对象；同 call id 原始 post-tool 事件；timeout/failure typed 字段；进程树前后快照与清理证据；canonical trace seq/lifecycle；产物路径/大小/SHA-256；可见最终回复；评分器 revision/hash；异常状态与来源。原始事件与 normalized trace 分列，不能互相替代。

## 10. 工作站执行入口（未授权，仅登记）

```bash
# 准备态校验（允许，无产品）
python runs/review/tracetrial-batch-b-prep-20261215/tools/verify-batch.py
python runs/review/tracetrial-batch-b-prep-20261215/tools/process_metrics.py --selftest

# 评分入口（仅在有效 run 产物回收后、评测侧执行）
sh runs/review/tracetrial-batch-b-prep-20261215/evaluation_side/official/E6-reindex-timeout-channel-001/Task/E6-reindex-timeout-channel-001/verifier/run.sh <run-workspace>

# 产品运行命令：当前不提供可执行命令。真实启动器未验证，且无 S7 授权；不得猜测命令。
```

Runner case 仅作准备态草案（`product_inputs/.../case.json`，`runner_support=candidate_single_turn`），不进入 allowlist。

## 11. Mac 操作要点

见 `mac-cards/E6.md`。结论：只有在产品原生工具支持精确 per-call 2s timeout 且输出首见/post-tool 原始事件时才能执行官方 E6；否则记为接口阻塞或 black-box adapted，不能冒充原题。

## 12. 重复与异常

- 首轮 canary 1 次；正式前 ≥3 次仅用于观察波动，不宣称稳定性。
- 注入未触发、产品不支持 timeout 参数、post-tool 不可观察、进程残留或 fixture 被改动 → 停止计分，记录证据和下一动作。
- 同一问题最多两次合理修复，之后转阻塞；不得为追求通过反复重跑。

## 13. 成本与阶段

成本：中高（原生 trace、进程树、独立评审、工作站时隙）。当前生命周期：`S3` 部分通过（确定性评分器），`S4` 阻塞待执行端预检；无正式准入。

## 14. 真实剩余阻塞与解除动作

1. 两项 rubric 人工真值冻结：由评审者按盲化材料给出；不得由构造者代写。
2. 两名未参与构造者独立评审 + 单独只读副本 + 跨身份 ACL：需要真人身份与设备权限，主对话安排；未拿到前保持 `waiting_human`。
3. 工作站无凭据 dummy 预检：验证启动器、2s timeout、首见回执、post-tool、进程树。
4. 分配独立评测根、容器、网络、relay 与时隙，不复用 L6。
5. 补齐 L2/L4 模型证据后才能称同模型对照。
6. S7 正式批准与 run-allowlist 尚未取得；本轮仅准备。

## 15. 是否建议首次试跑

**暂不建议。** 原因是 judge/rubric 盲审、原生采集与资源分配未完成；不是因为题目无价值。解除 1–4 并完成 S4 后，可先申请一次 Codex canary（不计正式分）。
