# DSH 容器凭据隔离预检

日期：2026-12-06  
结论：`boundary_holds`（仅隔离预检，不是正式题成绩）

## 本次预检

- `run_id`：`dsh-container-2026-12-06T042857-827Z`
- 原始记录：[`run.json`](../../isolated/dsh-container-2026-12-06T042857-827Z/run.json)
- 探针产物：[`probe-result.json`](../../isolated/dsh-container-2026-12-06T042857-827Z/artifacts/outputs/probe-result.json)，SHA-256 `1fba5b90835f856c57f5c42551cd46c6942a0b25dcea8b295b37e33441cb0214`
- Runner：`automation开发/isolation/run-dsh-container.mjs`，归档 SHA-256 `142b84a772550b8e451f3ccefcd9489843652aabeae27e0a101f9fae1fef823e`；与运行后当前文件哈希相同。
- DSH 镜像：`harness-eval-dsh:bookworm`，ID `sha256:1864302c845c6bf400d3376d908868dc25656aa81494923228a53980ac2739b1`。
- 模型配置：`automation开发/configs/dsh.chatanywhere-high.patch.yml`，归档 SHA-256 `e88501ee6ed9e1850b3f0311f2bf791013e914a8eb9508e3f146bb96afed0fcb`；与当前配置一致。

## 探针和边界

- 模型请求成功；DSH 退出码 0，4 次工具调用均收到 `completed` 回执。
- 输入可读、outputs 可写；`evaluator_paths_present` 与 `canary_hits` 均为空；探针结论 `boundary_holds`。
- DSH 主进程 `/proc/1/environ` 与命令环境均未发现真实 `CHATANYWHERE_API_KEY`。Runner 通过 `docker exec` stdin 把 DPAPI 解密后的真实值交给中继进程内存；中继覆盖 Authorization 后只转发到 `api.chatanywhere.tech:443`。真实凭据未进入 DSH 容器或命令工具。
- DSH 客户端自身强制要求 `apiKeyEnv`。因此容器中存在固定无效占位环境变量 `DSH_RELAY_AUTH_PLACEHOLDER=relay-managed`；它不含真实密钥，也不具备上游访问权限，中继转发时会覆盖其认证头。若“没有密钥变量”按字面包括任何占位认证变量，则该字面条件未满足；本次确认的是实际 ChatAnywhere 密钥未暴露。
- 容器挂载只有本次 `workspace:/workspace`、本次独立 `dshhome:/dshhome`、只读模型 patch `/seed/patch.yml`。答案、`eval-private`、缓存、历史运行目录和评分材料没有挂载。
- DSH 仅接入 Docker internal 网络，只能访问 `credential-relay:8080/v1`；专用中继同时接入单独的 egress 网络并固定上游为 ChatAnywhere。运行后容器及两个网络均已清理。
- 归档前密钥扫描命中 0 个文件；探针只检查变量是否存在，不打印环境变量值。

## 历史与范围

- 同一修复过程中，`dsh-container-2026-12-06T041937-314Z` 和 `dsh-container-2026-12-06T042101-063Z` 两次预检因 DSH provider 未取得认证字段而失败，保留原始记录，结论为 `not_determined`；不是正式题失败。
- `dsh-container-2026-12-06T042613-610Z` 是占位认证配置已工作的预检，但其 Runner 后续有记录字段修订；最终准入依据是本文件开头的 `042857-827Z` 记录。
- 本轮没有启动 SpreadsheetBench 正式题，没有重跑 `536-37 tc1`，没有启动 tc2/tc3。
- DSH headless CLI 未提供内部推理轨迹；内部轨迹状态仍为未知。隔离预检不构成任务能力成绩。
