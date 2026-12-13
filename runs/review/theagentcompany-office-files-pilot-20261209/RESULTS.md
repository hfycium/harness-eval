# TheAgentCompany 文件题试跑结果

日期：2026-12-09。范围：`admin-get-best-vendor-quote` 与 `admin-remove-pages-pdf` 两道本地改编题，五款产品。正式 TheAgentCompany benchmark score 均为 `null`；本地改编结果不能代表完整模拟公司环境成绩。

## 有效模型试跑

| 产品 / 题目 | 运行 | 结果 | 产物与用量 |
|---|---|---|---|
| Codex / 报价筛选 | [run](../../自动化/2026-12-09T060041-108Z-theagentcompany-admin-get-best-vendor-quote-local-codex-c623a510/run.json) | 进程完成，退出码 0；CSV 已回收。按实际题面阈值，CloudTech Industries（$12,799.99）和 TechPro Solutions（$12,499.99）符合条件。既有本地评分器要求 NetSys Corporation 和 DataCore Enterprise，与题面阈值冲突，因此自动器 `failed` 不能当作有效能力分。 | [CSV](../../自动化/2026-12-09T060041-108Z-theagentcompany-admin-get-best-vendor-quote-local-codex-c623a510/artifacts/outputs/valid-quotes.csv)，80 B。约 83 秒。Codex stdout 用量：输入 174,772（缓存输入 164,224）、输出 2,727、推理输出 918。 |
| Codex / PDF 截取 | [run](../../自动化/2026-12-09T062753-197Z-theagentcompany-admin-remove-pages-pdf-local-codex-1f6eb515/run.json) | 进程完成，退出码 0；本地评分 `passed`。输出 17 页，与输入前 17 页文本和 72 DPI 渲染逐页一致。官方参考比较器因已知文件差异未使用。 | [PDF](../../自动化/2026-12-09T062753-197Z-theagentcompany-admin-remove-pages-pdf-local-codex-1f6eb515/artifacts/outputs/openhands_short.pdf)，2,670,457 B。约 95 秒。Codex stdout 用量：输入 144,548（缓存输入 127,104）、输出 5,890、推理输出 2,733。 |

模型请求均请求 `deepseek-v4.1-flash-1017` / `high`，运行记录没有确认实际生效模型。用量来自 Codex `stdout.log` 的 turn usage 事件，不在 Runner 的 `run.json` token 字段内。

本地评分证据：[PDF 本地评分](codex-admin-remove-pages-pdf-score.json)；[报价评分器原始结果](codex-admin-get-best-vendor-quote-checker-result.json)。报价评分器检查 CSV 表头和行数均通过，但 `rows_match=false`；该结果与题面要求冲突，待复核 prompt/oracle 后再决定正式分数。

## 阻塞尝试与未运行项

| 产品 | 状态 | 原因 |
|---|---|---|
| DSH / 两题 | 阻塞，不能算产品试跑结果 | 两次原生 `dsh-headless` 启动均在模型请求前以 `MISSING_CREDENTIAL` 退出：DSH profile 期望 `DSH_RELAY_AUTH_PLACEHOLDER`，当前没有专用中继凭据。未生成产物或 token。仓库规定正式 DSH 测试使用 `automation开发/isolation/run-dsh-container.mjs`；本次执行上下文没有可用的本机 Docker（镜像/隔离预检也未能按正式入口复用）。两次失败运行：[报价](../../自动化/2026-12-09T063153-036Z-theagentcompany-admin-get-best-vendor-quote-local-dsh-59b6e578/run.json)、[PDF](../../自动化/2026-12-09T063220-486Z-theagentcompany-admin-remove-pages-pdf-local-dsh-864d8e5e/run.json)。 |
| WorkBuddy / 两题 | 未运行 | 当前用户环境没有配置 `HARNESS_EVAL_WORKBUDDY_QUEUE_ROOT`、`HARNESS_EVAL_WORKBUDDY_ROOT`；Connector 队列和文件回收不可用。 |
| 豆包工作 / 两题 | 未运行 | 当前用户环境没有配置豆包 Connector 的 queue/workspace 根；产品侧连接和文件回收未验证。 |
| 元宝专家模式 / 两题 | 未运行 | `YUANBAO_PROBE_PROFILE` 未配置；现有适配器也不接受这两个 case/prompt/input 的 allowlist 哈希及 PDF/CSV 产物合同。 |

截至此记录，五款产品 × 两道题共 10 个组合中，只有 Codex 的两个组合完成有效模型请求并产出文件；DSH 的两个组合在凭据预检之后、模型请求之前退出；WorkBuddy、豆包、元宝各两题均未启动。

## 运行条件

- DSH 配置模板中的 `credential_transport` 字段会被 Runner 的敏感字段守卫拒绝。本记录目录的 `dsh-chatanywhere-sanitized-config.json` 是移除该未被适配器使用字段的无密钥副本；即使绕过模板错误，DSH profile 的 relay placeholder 仍缺失。
- 本记录不包含 API 凭据、私人会话或产品账号信息。

## 2026-12-10 DSH PDF 新运行补录

此前两次 DSH PDF 启动在凭据/隔离预检阶段退出，没有发出任务请求。本日改由已准备的评测工作站执行；第一次预检发现 `USERPROFILE` 默认指向 Windows 路径，尚未发出任务请求。显式使用工作站项目内已登记的独立 `userprofile` 后，隔离预检 `boundary_holds`，DSH 运行 exit 0，耗时 14 分 37.888 秒并回收 `openhands_short.pdf`。

本地评分通过：输出 17 页，提取文本与 72-DPI 渲染均与源输入前 17 页匹配。官方比较器因参考 PDF 第 3 页与源输入冲突未使用，因此官方 benchmark 分仍为 `null`。请求条件为 `deepseek-v4.1-flash-1017 / high`；实际服务端模型身份未知。82 个 step_end usage 记录求和为 input 117,057、cacheRead 4,413,312、output 51,379、totalTokens 4,581,748；DSH totalTokens 含缓存读取，不与其他产品直接比较。

本次运行与评分证据：`runs/自动化/2026-12-10T062244-158Z-theagentcompany-admin-remove-pages-pdf-local-dsh-container-07597eec/`。工作站新增留存文件及项目结束撤离路径见本目录的 `WORKSTATION-RESIDUE.md`。

## 2026-12-10 报价评分冲突核对与 Excel DSH 结果补录

报价题：逐份对照题面四项硬件/保修门槛和五份源 PDF 后，符合者是 CloudTech Industries（$12,799.99）、DataCore Enterprise（$11,999.99）、TechPro Solutions（$12,499.99）；NetSys 核心数和保修不足，ServerMaster RAM 和保修不足。原 `local-0.1` 硬编码名单错误。已改评分器为 `local-0.2`，旧评分 JSON 保留不覆盖；Codex CSV 缺 DataCore，校正评分为 `failed / csv_content_mismatch`，无官方 benchmark 分。逐项证据和方法见 `vendor-quote-scoring-audit-2026-12-10.md`。

Excel DSH：用户明确授权后在工作站运行，隔离预检 `boundary_holds`，Runner exit 0、4 分 4.813 秒并回收 XLSX。官方行为复现分与严格补充分均为 3/4。源表值、目标表值及水平居中通过；skyblue 项失败是因为原有 A6/B6、A9/B9、A12/B12、A13/B13、A16/B16、A19/B19 填充被清除。不是官方 benchmark 分，官方分为 null。25 条 `step_end` 的 input 43,749、cacheRead 702,208、output 21,521、totalTokens 767,478（含缓存读取）。请求值 `deepseek-v4.1-flash-1017 / high`；服务端实际模型未知，run record 的产品确认字段为 unconfirmed。task-run 中 verification 布尔值为 false 是因为 Runner 只在独立 `--preflight` 分支写入这些断言；边界以已通过的独立预检记录判断，false 不代表请求失败或泄漏。运行目录：`runs/自动化/2026-12-10T071526-102Z-theagentcompany-ds-format-excel-sheets-local-dsh-container-532e5099/`。工作站留存及撤离路径已追加到 `WORKSTATION-RESIDUE.md`。
