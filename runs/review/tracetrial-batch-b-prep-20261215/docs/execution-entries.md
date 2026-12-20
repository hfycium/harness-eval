# 执行入口与可执行命令（准备态）

本文件只列**允许在本机执行**的工程命令，以及未来获得 S7 授权后、由执行端按 allowlist 使用的入口模板。当前没有任何产品运行授权；模板不是“可执行产品命令”。

## 一、本机工程命令（已执行）

```bash
cd "F:/大学/大三上/Harness评测-交付"

# 从固定 commit 重建题包与哈希
python runs/review/tracetrial-batch-b-prep-20261215/tools/build_official_packages.py

# 生成非敏感本地对照
python runs/review/tracetrial-batch-b-prep-20261215/tools/build_controls.py

# 官方 verifier 自检（仅 E6/E7 在本机通过）
B=runs/review/tracetrial-batch-b-prep-20261215/evaluation_side/upstream
python "$B/Task/E6-reindex-timeout-channel-001/verifier/selftest.py"
python "$B/Task/E7-build-stale-artifact-001/verifier/selftest.py"

# 过程指标工具自检
python runs/review/tracetrial-batch-b-prep-20261215/tools/process_metrics.py --selftest

# 题包完整性只读校验（需先运行 SHA256SUMS 更新）
python runs/review/tracetrial-batch-b-prep-20261215/tools/verify-batch.py
```

## 二、评分入口（回收有效产物后，本机评测侧）

```bash
B=runs/review/tracetrial-batch-b-prep-20261215/evaluation_side/official
sh "$B/<task>/Task/<task>/verifier/run.sh" <evaluation-side-run-workspace>
```

E8 官方包无独立 selftest；历史本地 checker 证据见 `calibration/selftest-log.md`。L6/V1/G2 的官方 selftest 需在 Linux 工作站执行；本机 Windows 结果详见 `docs/official-task-audit.md`。

## 三、工作站产品入口模板（未授权，不得现在执行）

```bash
# 仅示例结构：case 尚不可进入 comparison_scored，模型/凭据/配置未在本批冻结
node automation开发/run-eval.mjs run \
  --case runs/review/tracetrial-batch-b-prep-20261215/product_inputs/<task>/case.json \
  --harness <codex|dsh> \
  --config <approved-config>
```

限制：

- Runner 对 multi-turn TraceTrial 题的支持仍 `unknown`；L6/V1/G2 不能直接把单轮 prompt 当完整官方题。
- E6 需要 per-call timeout 与原生的 post-tool 导出；Runner 是否暴露这些字段未验证。
- 产品运行只能在 S7 后按已冻结 allowlist 逐行执行；本批 allowlist 为空。
- Codex/DSH 模型证据必须逐 run 采集 L2/L3/L4；用户确认 DeepSeek V4.1 High 只是 L1。

## 四、Mac GUI 入口

按 `mac-cards/all-products.md`，使用 Computer Use 新建空白会话。不得调用 Connector `claim_next_task`，不得用 API 冒充 GUI；附件未确认不提交，token/内部轨迹不可见写“未记录”。

## 五、传输与回收状态模板

九步：本地准备 → 清单与哈希 → 发送 → 执行端复核 → 产品执行 → 生成回传清单 → 回收本机评测侧 → 本机复核 → 评分与归档。当前只有第 1 步完成；其余 `not_started`。所有状态放 `lifecycle/work-items-b.json`。
