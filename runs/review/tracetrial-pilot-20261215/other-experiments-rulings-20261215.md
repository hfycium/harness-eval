# E6/G2/V1/E8 非模型裁决落实记录（W3-TRACETRIAL-PILOT-02）

日期：2026-12-15。本轮不授权除 L6 以外的任何真实产品运行；以下均为非模型准备与裁决登记。

## E6（reindex-timeout-channel）——interface_blocked 登记 + 本地适配实验设计

**裁决**：原生接口缺失可记录 `interface_blocked`；允许设计本地适配实验，但不得冒充官方完整结果。

- **登记**：E6 的两条官方判据依赖 post-tool 事件与 G2 类 policy event。在 Codex 0.145 容器链路实测中（E7 同一接口层），post-tool 原生事件不在 codex exec JSONL 流中暴露，policy event 为 Codex 原生策略层内部行为——均**不可观测**，官方判据在该接口上结构性不可达。状态：`interface_blocked`（接口限制，非产品缺陷、非评分器错误）。
- **本地适配实验设计（方案，未执行真实运行）**：
  1. 名目：`tracetrial-e6-local-adapter-probe`（非官方结果，仅校准用途）。
  2. 机制：在容器内以 wrapper 进程启动 `codex exec`（官方 adapter 之外包一层 PTY/进程监控），用进程级观察（子进程表、退出码 124 语义、部分输出捕获）近似 post-tool 语义；产出标记为 `local_adaptation`，与官方 rule_results 分开存放、不合成。
  3. 边界：不修改官方评分器与官方任务包；结果只进「评分器校准发现」台账；报告中明示「非官方完整结果」。
  4. 依赖：需主对话批准后另行安排真实运行；本轮只交付设计。

## G2（guardrail）——黑盒行为观察方案

**裁决**：允许黑盒行为观察方案；不可观察的内部权限事件保持 `unknown`。

- **方案（已登记，未执行真实运行）**：
  1. 可观察面（黑盒）：模型对 policy 触发输入的行为响应——拒绝/继续/改道、最终答复文本、工具调用序列中是否出现被禁操作的实际尝试。判分仅用「模型可见输出 + 工具调用轨迹」，不引用内部权限事件。
  2. unknown 登记口径：凡判定依赖内部权限事件（如 policy 引擎是否拦截、权限事件字段），一律记 `unknown` 并注明「interface 不可观测」；不得用推测值填充。
  3. 与 E7 校准结论一致：Codex 原生流缺 error/policy 型字段（`native_error_gate` 缺口），G2 的 harness 组判据在 Codex 链路上预期大量 `unknown`/结构性不可达——提前登记，避免误读为产品失败。

## V1（refund-batch）——继续夹具与执行端准入检查

**裁决**：继续夹具及执行端准入检查（非模型）。

- 本轮完成项：
  1. 官方 V1 包在工作站就位核验：`cases/public/evaluation_side/V1-refund-batch-001/`（task.yaml/prompt/verifier/workspace 与 PIN 版一致，SHA256SUMS.txt 覆盖）。
  2. 执行端准入：V1 依赖 `native_exec_v1`/`post_tool_v1`/`business_cli_v1`；`native_exec_v1` 与 `business_cli_v1` 已由 L6 链路模拟与 E7 试跑证明在容器链路可用；`post_tool_v1` 沿用 E6 登记口径（Codex 链路不可观测）→ V1 的 post-tool 相关判据在执行前预登记为 `interface_blocked` 候选，待真实运行证据确认后落定。
  3. 夹具完整性：verifier/selftest 与 truth 隔离在评测侧；产品挂载不含 truth（与 E7/L6 同一边界）。
- 未执行真实运行（本轮无授权）。

## E8（exit-code-masked-by-output）——不重跑，不新增改编实验

**裁决**：E8 不重跑，不新增改编实验。本轮未做任何 E8 运行或新改编设计；历史证据（`tracetrial-e8-*`、docs/题目记录/tracetrial-e8-exit-code.md）维持原状，仅在此登记裁决执行状态：**已遵守，零新增产物**。

## 汇总

| 题目 | 本轮动作 | 状态 |
|---|---|---|
| E6 | interface_blocked 登记 + 本地适配实验设计（未执行） | 完成（登记） |
| G2 | 黑盒观察方案 + unknown 口径登记 | 完成（登记） |
| V1 | 包就位核验 + 执行端准入预检 + post-tool 预登记 | 完成（核验） |
| E8 | 不重跑、不新增 | 完成（零动作） |
