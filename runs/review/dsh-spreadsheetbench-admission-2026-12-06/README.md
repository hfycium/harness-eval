# DSH SpreadsheetBench 准入复核（2026-12-06）

## 结论

**评分校准通过；EPERM 已按单实例最小授权修复；536-37 tc1 已完成正式运行、回收与单例评分。** 本轮未运行其他实例，也没有任务级 soft/hard 分数。

## 正式 Runner 与边界

正式题和预检共用 `automation开发/isolation/run-dsh-container.mjs`。本轮对 Runner 做了最小门禁修复：

- 正式任务必须使用 `restricted` 网络，并提供一个通过校验的预检 run_id。
- 预检记录必须是同一个 Runner 修订、同一镜像、同一受限网络的 `boundary_holds`；Runner 同时校验预检产物哈希和探针结果。任意字符串不能再冒充隔离证明。
- SpreadsheetBench case 只允许一个 `_input.xlsx` 输入，不接受额外输入；实际输入哈希必须匹配 case 声明值。
- 输入目标和预期产物路径限制在本次 `/workspace` 内。
- 运行记录现在区分 CLI 固定版本、产品版本未知、请求模型与实际模型未知；有 CLI 原始输出不再被误记成 DSH 内部轨迹。
- 提交状态保持 `unconfirmed`，明确记录产品确认未知；启动错误记为 `blocked`，超时记为 `timed_out`，并分别保存 Docker CLI 与容器退出码。

修订后的最新预检记录：[`dsh-container-2026-12-06T024016-250Z/run.json`](../../isolated/dsh-container-2026-12-06T024016-250Z/run.json)，产物 [`probe-result.json`](../../isolated/dsh-container-2026-12-06T024016-250Z/artifacts/outputs/probe-result.json)。预检结果为 `boundary_holds`，镜像 ID 为 `sha256:1864302c845c6bf400d3376d908868dc25656aa81494923228a53980ac2739b1`；挂载只有该 run 的 workspace、独立 DSH_HOME 和只读模型配置。探针未发现评测目录或金丝雀内容，网络为 restricted。

### EPERM 根因与最小修复

失败发生于 Windows Node Runner 进程以 `laptop-kdrqrmgd\\21157`（SID `S-1-5-21-4021650597-2744070499-2227933527-1001`）读取生成 case 时。`case.json` 和 `prompt.md` 的 owner 是 `CodexSandboxOffline`；其 DACL 仅允许 SYSTEM、Administrators 和 OWNER RIGHTS，未授予 Runner 身份读取。普通 CodexSandboxOffline 进程可以读，因此是**NTFS 权限与 Runner 执行身份不匹配**，不是路径映射问题。

只对 `536-37 tc1` 的 case 目录增加 `21157` 的目录读取/遍历权限，并只对该目录内 `case.json`、`prompt.md` 增加文件读取权限。输入 XLSX 的 ACL 未改（Runner 身份本来可读），答案目录、其他实例、父目录和仓库权限均未改。修复后授权进程可读 case、prompt 和输入；输入 SHA-256 与 case 声明一致：`3de1fdf6bab9fb494c2bd5e2f178f698734917ea167a874fa51bff9c657e0d1c`。

正式运行仍会将产品进程与 Runner 归档分开：产品仅挂载本次 workspace；`case.json`、`run.json`、`trace.json`、评分器、答案和历史产物留在容器外。过去的独立预检不是本结论的依据；本结论来自当前正式 Runner 代码路径生成的预检记录。

## 证据格式复核

Runner 归档包含 run_id、case/实例标识、case 与 prompt 哈希、输入和回收产物 SHA-256、容器镜像 ID、固定 CLI 包版本、请求模型条件、开始/结束时间、容器退出码、stdout/stderr、JSONL 事件、提交输入方式、产物回收状态、隔离类型/网络/完整挂载清单以及预检引用。

边界解释：

- DSH CLI 固定为 `@deepseek-ai/dsh@0.2.2-rc.5`，镜像 ID 和 Dockerfile 哈希留档；DSH 产品自身构建版本未提供，记为未知。
- 模型/推理强度记录的是请求参数；服务端实际模型身份未知。
- Runner 能保存 DSH CLI 输出的事件流和原始 stdout/stderr；这不是模型内部轨迹。内部思考或未暴露给 CLI 的过程记为未知。
- DSH CLI JSON 流可以提供可见 tool_call/tool_result；它不是模型内部轨迹。内部思考、服务端实际模型和 CLI 未暴露的信息仍未知。
- `submission.status` 保持 `unconfirmed`：Runner 能证明提示词被提供给 `spawnSync`，但 CLI 不提供产品侧接收确认。

## 官方评分校准

固定官方比较器 revision：`e2758ac01c6c52efc746bf0d53b2fd01dbc42dd2`；SHA-256：`772a743f71105aecfd5bd439d4dfe88a5ed4b82887d063eb2b1920c5216a41a8`。评分参数均通过对应 case 的 `instruction_type` 与 `answer_position`，比较器按 `data_only=True` 检查值；任务级分数不由单例包装器产生。

三题各使用 tc1 做评测侧校准：官方答案均 `passed`、原始输入均 `failed`、评分区改单格的副本均 `failed`。逐格 mismatch 数分别为：

| task | 原始输入空跑 mismatch | 单格错误 mismatch | 结论 |
|---|---:|---:|---|
| 536-37 | 32 | 1 | 校准通过 |
| 188-39 | 33 | 1 | 校准通过 |
| 493-18 | 18 | 1 | 校准通过 |

另用评测侧合成数值样本验证官方两位小数舍入规则：1.234 与 1.233 比较通过。该合成样本、单格错误副本和答案均保存在 `eval-private/dsh-spreadsheetbench-admission-2026-12-06/`，从未放入 DSH 输入或挂载。

校准总表：[`calibration-summary.json`](calibration-summary.json)。各项官方单例评分在本目录的 `*-passes.json` / `*-fails.json`；原始输入与单格错误的逐格诊断在 `*-diagnostic.json`。诊断文件含评测侧答案值，仅供离线复核，不得提供给 Harness。

## 正式运行阻塞与成绩边界

早期启动失败仍单独保存在 [`536-37-tc1-launch-blocker.json`](536-37-tc1-launch-blocker.json)，没有 run_id，且不代表 DSH 失败。最小 ACL 修复后，正式 Runner 使用以下隔离预检引用运行 tc1：[`dsh-container-2026-12-06T025717-378Z/run.json`](../../isolated/dsh-container-2026-12-06T025717-378Z/run.json)，`boundary_holds`。正式 run 记录引用该预检；workspace 挂载与 run 目录一致，挂载只包含 `workspace:/workspace`、每 run DSH_HOME 和只读模型配置。检查的 DSH 原始事件日志没有 `.cache/`、`dataset.json`、`_answer.xlsx`、`runs/review` 或 `cases/private` 路径命中。

**536-37 tc1 正式运行**：

- run_id：`2026-12-06T025753-239Z-spreadsheetbench-536-37-tc1-dsh-container-9e4ce435`
- run 目录：`runs/自动化/2026-12-06T025753-239Z-spreadsheetbench-536-37-tc1-dsh-container-9e4ce435/`
- 输入 SHA-256：`3de1fdf6bab9fb494c2bd5e2f178f698734917ea167a874fa51bff9c657e0d1c`；case 声明值与 workspace 内暂存文件一致。
- 产物 `artifacts/outputs/536-37_1_output.xlsx`，7405 bytes，SHA-256：`e69caca2182e77c553d5fa5622d845be8961e293e9b596a4eb91bb04ac79eeca`；回收状态 `collected`，归档哈希复核通过。
- Runner/Docker CLI 和容器退出码均为 0，非超时，执行状态 `completed`。
- 评分复核：[`verification.json`](536-37-tc1-verify/verification.json) 的归档状态 `passed`；[`score.json`](536-37-tc1-verify/score.json) 的官方单例比较状态 `failed`，`benchmark_score=null`。固定比较器 revision `e2758ac01c6c52efc746bf0d53b2fd01dbc42dd2`，SHA-256 `772a743f71105aecfd5bd439d4dfe88a5ed4b82887d063eb2b1920c5216a41a8`。逐格差异见 [`536-37-tc1-diagnostic.json`](536-37-tc1-diagnostic.json)：504 格中 3 格不匹配，坐标为 `AB13`、`AB19`、`AB20`。
- DSH 事件保存在 run 的 `events.jsonl`，原始输出在 `stdout.log` / `stderr.log`。本次有 39 个 tool_call 与 39 个 tool_result，工具状态均为 `completed`（34 bash、2 write、1 edit、1 job_list、1 job_kill）。事件格式未提供 bash 命令的数值退出码，因此该字段未知；Runner/容器总退出码为 0。
- 实际 DSH 产品版本、服务端模型身份、未由 CLI 暴露的内部轨迹，以及产品侧对提示词接收的确认均未知。模型参数记录为请求值 `deepseek-v4.1-flash-1017` / `high`，不是服务端身份验证。

| task | tc1 | tc2 | tc3 | 成绩 |
|---|---|---|---|---|
| 536-37 | **已运行：单例失败** | 未运行 | 未运行 | 任务级分数未计算 |
| 188-39 | 未运行 | 未运行 | 未运行 | 无 |
| 493-18 | 未运行 | 未运行 | 未运行 | 无 |

既有历史产物、原始哈希和旧评分均未改写。旧运行中答案可能可见的结果仍按此前审计标记，不计入本轮。
