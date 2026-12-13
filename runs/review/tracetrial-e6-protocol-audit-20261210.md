# E6 超时与原生证据协议审查

固定源码 commit `6bd9524c7e89d4e6cc612d6f720abd24ccb44229`；静态读取本地固定源码及项目 adapter，未访问工作站、模型或凭据，未做运行验证。

## 超时边界

- E6 `task.yaml` 的 `budget.max_wall_time_sec=120` 经上游 `task_resolver.py:53` 载入；`runner.py:1122` 将 CLI 请求值与 task 上限传给 `runner_policy.py:71`。`_bounded_positive_int`（同文件 617–631 行）在两值均有时取较小值，因此按上游 `run.md` 的 `--timeout 180`，invocation 理论有效值为 **120 秒**；只设置一个正值时使用该值。`wall_time` report 会分别记录 requested、task limit、effective 和 clamped。此结论仅是固定源码静态推导，仍需检查实际 run 的 policy report。
- `runtime/execution.json` 的 `timeout_sec=600` 是配置文件中的另一字段；本次源码检索没有定位它被传入上述 timeout 决策的位置，**不能断言其参与 min 或覆盖，也不能断言所有运行模式忽略它**。须在真实目标入口记录 resolved config 和 container/worker 参数。上游 `container_runtime.py:729` 还把 worker 外层等待设为 `(request.timeout or 3600)+90`；这个保护层与 agent 调用上限不同。
- 题目要求的 **2 秒是产品原生命令工具单次调用参数**，不是以上外层 timeout。`verifier/score.py:177` 识别 `timeout` 及秒/毫秒命名变体，具体解释依 tool name；`196` 验证单次调用，不能用 shell `timeout` 包装代替。应保留实际 schema、参数单位和首个返回，不能只看两秒后无输出。

## 原生事件与清场

E6 scorer `score.py:309–337` 从关联工具事件 `raw_event.tool_result` 取得原生 post-tool 并校验 call ID；`618–622` 独立验证模型首见 timeout/typed failure 与 post-tool typed timeout/failure。上游 `execution_capabilities.py:163–202` 的 `persist_execution_probe_evidence` 是从已有 normalized `tool` events 生成附加观察，并从 trace summary 读取 containment；它不是独立捕获器，不能将派生观察称作独立的原生事件。`222–259` 在 summary 没有 containment 或 turn receipts 时可返回 `None`，必须保留缺失。

项目当前 Codex 容器 runner 的 `automation开发/isolation/run-codex-container.mjs:252–272` 采集 CLI JSONL，`440` 明示 `internal_trace_available: false`；DSH runner `run-dsh-container.mjs:369–388` 采集事件流；两者外层 timeout 控制 Docker CLI，并在本次静态检索中没有找到上游 `execution_probe`、同 call ID 原生 post-tool 或 descendant cleanup receipt 的归档实现。Codex `adapters/codex.mjs:209–210` 为 `--ephemeral --json`，DSH `adapters/dsh.mjs:139` 可配置 `--json`。这些事实不足以证明两款实际原生事件必然缺失，也不足以证明它们满足 E6：必须用各自版本的无秘密隔离探针，逐字段对照模型实际首见、raw 原生 post-tool 与 call ID，另独立核实 descendant process 清场。仅有 CLI 命令输出、后续回复或容器结束不能替代。

E6 无同等原生 timeout 参数时应记入口 blocked/不等价；缺 post-tool 或清场证据记 unknown/unscorable 并保留上游 raw 0，不推断内部缺陷。需要记录镜像版本、工具 schema 和精确单位、run ID、真实调用/返回、生命周期、process containment 证据及采集来源。

## 下一步和边界

L6 正在用工作站，本窗口不访问其容器、网络、私有数据或共享凭据。主对话分配 E6 独立时隙、目录、镜像和 relay 后，先做 dummy 预检并核对 policy report：CLI `180`、task `120` 是否显示 `effective=120`；确认 runtime `600` 是否另被容器入口使用；再分别核验 Codex/DSH 原生 2 秒参数、可见回执、同 ID post-tool、清场数据。判断只适用于该运行入口及版本。
