# SpreadsheetBench 59196：Codex 与 DSH 试跑

日期：2026-12-05  
任务：SpreadsheetBench `sample_data_200` / 任务 `59196` / 官方评测器 revision `e2758ac01c6c52efc746bf0d53b2fd01dbc42dd2`。  
结论：按 ChatAnywhere 配置正式运行后，DSH 三实例均通过，Codex 两实例通过、一实例因缓存结果为空未通过。此前把 Codex 配成 DeepSeek 直连是配置选错，不纳入正式成绩。单题结果不构成稳定排名。

## DSH：DeepSeek 直连试跑

使用 DSH headless CLI、本机 `dsh.local.json` 和请求配置 `deepseek-flash/high`。记录中的实际模型与 DSH 版本未能确认。成功运行的三实例均用各自生成 case 和对应输入；输入哈希与数据集声明一致。每个实例单独提交和归档，官方比较器读取产物的缓存单元格值。

| 实例 | Run ID | Runner/官方评分 | H3:H5 缓存值 | 产物 SHA-256 |
|---|---|---|---|---|
| tc1 | `2026-12-05T071751-498Z-spreadsheetbench-59196-tc1-dsh-c470318e` | 完成，官方通过 | D / A / D | `68383819747a0f4a8979c43309798bfc6314c241421bca6c11bcc5c70d7323b2` |
| tc2 | `2026-12-05T071056-874Z-spreadsheetbench-59196-tc2-dsh-521d2c2a` | 完成，官方通过 | A / A / D | `3e0a6e27122ea5b028219e0120a3d930a98e3aa9449df10258eb771fac41d3c2` |
| tc3 | `2026-12-05T071324-322Z-spreadsheetbench-59196-tc3-dsh-9ffddef4` | 完成，官方通过 | B / B / B | `70fb14223c207cdb41bd931f07f84cd37923dcb8e5c0201f11b60501c6164caa` |

聚合结果：`test_case_results=[1,1,1]`，`soft_restriction=1.0`，`hard_restriction=1`。这是任务 59196 的一次 DSH 三实例结果，不代表整个 SpreadsheetBench，也不支持稳定排名。WorkBuddy 的同题结果也是 3/3 通过，但两边实际模型身份都未确认，因此这不是严格控制模型条件的对照实验。

成功运行的 Run 和 Trace、输入、输出、stdout/stderr 均归档；Trace 标记没有结构化内部工具轨迹。独立读取 XLSX 后，三份文件都含有 H3:H5 公式和非空缓存值；官方比较器只据缓存值判断答案，不证明公式由 Excel/LibreOffice 独立重算。产品版本、实际模型、完整工具调用过程仍为未知。

## Codex：DeepSeek 直连诊断（不计入成绩）

tc1、tc2、tc3 首次各有一次 Runner 准入尝试，均为 `not_admitted / adapter_not_admitted`：受限 Runner 进程不能解密按用户 DPAPI 保存的凭据。随后在与当前 Windows 用户一致的上下文中重试 tc1，凭据成功加载（记录来源 `windows_dpapi`），但 DeepSeek API 返回 `401 Unauthorized / API key is invalid`，Codex 连续重连后以退出码 1 结束，没有产物。用户随后在聊天中提供密钥；用隐藏输入写入 DPAPI 文件时，受限进程写入 `%LOCALAPPDATA%\HarnessEval\deepseek-api-key.xml` 遭到 `Access denied`，因此未覆盖本机凭据文件。之后按用户要求将该密钥只放在一次 Codex 进程的环境变量中再次请求 tc1，API 仍返回 401，无产物。没有再请求 tc2、tc3。Codex 账号登录状态未登录；本轮没有任何 Codex 任务成绩，认证失败不能记作做题失败。

| 实例 | Run ID |
|---|---|
| tc1 | `2026-12-05T065306-433Z-spreadsheetbench-59196-tc1-codex-16da7acd` |
| tc2 | `2026-12-05T065308-186Z-spreadsheetbench-59196-tc2-codex-9744a236` |
| tc3 | `2026-12-05T065309-949Z-spreadsheetbench-59196-tc3-codex-a8b8c53b` |

到达 API 但认证失败的两次 tc1：[DPAPI 上下文 Run](../../runs/自动化/2026-12-05T072945-557Z-spreadsheetbench-59196-tc1-codex-bd3dce5f/run.json) · [临时进程环境 Run](../../runs/自动化/2026-12-05T073752-734Z-spreadsheetbench-59196-tc1-codex-6446f071/run.json)。日志还提示 `deepseek-flash` 模型元数据缺失；认证有效后还需确认模型配置。

## ChatAnywhere 正式运行

根据此前 smoke 记录，改用两款产品各自的 ChatAnywhere 配置及独立 DPAPI 凭据：Codex 使用 Responses API，DSH 使用 OpenAI Chat Completions；两边都请求 `deepseek-v4.1-flash-1017` / `high`。两边请求条件一致，但协议不同，服务端实际模型与推理强度仍是 unknown。

| Harness | 实例 | Run ID | 官方结果 | H3:H5 缓存值 |
|---|---|---|---|---|
| Codex | tc1 | `2026-12-05T074603-321Z-spreadsheetbench-59196-tc1-codex-bd9594fb` | passed | D / A / D |
| Codex | tc2 | `2026-12-05T074859-115Z-spreadsheetbench-59196-tc2-codex-6baa2306` | failed | 空 / 空 / 空 |
| Codex | tc3 | `2026-12-05T075128-132Z-spreadsheetbench-59196-tc3-codex-a4e05995` | passed | B / B / B |
| DSH | tc1 | `2026-12-05T075538-438Z-spreadsheetbench-59196-tc1-dsh-36074cdb` | passed | D / A / D |
| DSH | tc2 | `2026-12-05T075958-378Z-spreadsheetbench-59196-tc2-dsh-70290445` | passed | A / A / D |
| DSH | tc3 | `2026-12-05T080207-985Z-spreadsheetbench-59196-tc3-dsh-1e591452` | passed | B / B / B |

任务聚合：Codex `test_case_results=[1,0,1]`、`soft_restriction=2/3`、`hard_restriction=0`；DSH `[1,1,1]`、`soft_restriction=1.0`、`hard_restriction=1`。tc2 的 Codex 回复声称通过 Excel 重算并输出 A/A/D，但保存的 XLSX 中公式存在，缓存值全为空；官方比较器用 `data_only=True` 读取缓存，所以判未通过。这个结果是本次可观察的产物失败，不能据此断言究竟是 Excel 自动化动作未执行、保存未成功，还是最终文件未带缓存。

任务级 JSON：[Codex](../../runs/review/spreadsheetbench-codex-chatanywhere-59196-task-score.json) · [DSH](../../runs/review/spreadsheetbench-dsh-chatanywhere-59196-task-score.json)。各实例评分：[Codex tc1](../../runs/review/spreadsheetbench-codex-chatanywhere-59196-tc1-official-score/score-raw.json)、[tc2](../../runs/review/spreadsheetbench-codex-chatanywhere-59196-tc2-official-score/score-raw.json)、[tc3](../../runs/review/spreadsheetbench-codex-chatanywhere-59196-tc3-official-score/score-raw.json)；[DSH tc1](../../runs/review/spreadsheetbench-dsh-chatanywhere-59196-tc1-official-score/score-raw.json)、[tc2](../../runs/review/spreadsheetbench-dsh-chatanywhere-59196-tc2-official-score/score-raw.json)、[tc3](../../runs/review/spreadsheetbench-dsh-chatanywhere-59196-tc3-official-score/score-raw.json)。

## 试跑中的接入异常

- 首批 DSH tc1–tc3 运行因 DSH 写入 `C:\Users\21157\.dsh\profiles\headless\cordis.yml` 被拒而退出；它们没有任务结果，原始运行记录保留。
- 获准让 DSH 写自己的 headless 配置后，通用 smoke case 的 tc1 运行成功，官方比较也通过。但该 smoke prompt 的哈希与正式生成 tc1 prompt 不同，所以不纳入任务汇总。
- 首次用原始 `cases/generated` 路径启动 DSH tc2 时，Runner 解析 prompt 路径遇到 `EPERM`。为保留原 prompt 字节和任务输入，建立了 `cases/derived/spreadsheetbench-59196-tc1..tc3` 本地 case 副本，仅将 `prompt_source` 指向副本中的同字节 prompt，再完成正式三实例运行。
- 为检查刚提供的凭据，Codex 在受限上下文重试 tc1 仍未准入；随后先后通过 DPAPI 用户上下文和仅限单次进程的环境变量启动，均到达 API 并返回 401。停止请求其余实例，等待有效凭据和可用模型配置。
- 复核 OpenSpec 与 README 后发现 ChatAnywhere 凭据、配置和历史 smoke 已齐备；本机 `codex.local.json` 与 `dsh.local.json` 仍选择 DeepSeek 直连。正式 ChatAnywhere 运行显式使用各自 ChatAnywhere 配置，没有将 DeepSeek 直连诊断结果与正式成绩混算。
- WorkBuddy 的 tc3 曾因队列顺序出现一次 blocked；其后同一 tc3 已成功。见 [WorkBuddy 专项记录](spreadsheetbench-59196-workbuddy.md)。

## 评分器与证据范围

本地调用固定版官方 `evaluation.py` 的 `compare_workbooks()`，不是另写一套答案规则。它用 `data_only=True` 比较官方答案区域 `H3:H5`，所以本结果覆盖答案缓存值一致性，不覆盖公式正确性、实际桌面软件重算、格式保持或完整产品操作过程。

## 结果文件

- DSH DeepSeek 直连任务聚合：[task-score.json](../../runs/review/spreadsheetbench-dsh-59196-task-score.json)
- DSH DeepSeek 直连逐例评分：[tc1](../../runs/review/spreadsheetbench-dsh-59196-tc1-official-score-exact/score-raw.json)、[tc2](../../runs/review/spreadsheetbench-dsh-59196-tc2-official-score/score-raw.json)、[tc3](../../runs/review/spreadsheetbench-dsh-59196-tc3-official-score/score-raw.json)
- DSH tc1 精确运行：[Run](../../runs/自动化/2026-12-05T071751-498Z-spreadsheetbench-59196-tc1-dsh-c470318e/run.json) · [Trace](../../runs/自动化/2026-12-05T071751-498Z-spreadsheetbench-59196-tc1-dsh-c470318e/trace.json)
- DSH tc2 精确运行：[Run](../../runs/自动化/2026-12-05T071056-874Z-spreadsheetbench-59196-tc2-dsh-521d2c2a/run.json) · [Trace](../../runs/自动化/2026-12-05T071056-874Z-spreadsheetbench-59196-tc2-dsh-521d2c2a/trace.json)
- DSH tc3 精确运行：[Run](../../runs/自动化/2026-12-05T071324-322Z-spreadsheetbench-59196-tc3-dsh-9ffddef4/run.json) · [Trace](../../runs/自动化/2026-12-05T071324-322Z-spreadsheetbench-59196-tc3-dsh-9ffddef4/trace.json)
- ChatAnywhere 正式聚合：[Codex](../../runs/review/spreadsheetbench-codex-chatanywhere-59196-task-score.json) · [DSH](../../runs/review/spreadsheetbench-dsh-chatanywhere-59196-task-score.json)
- ChatAnywhere 六次正式运行均有独立 Run/Trace，Run ID 列于上表；逐例评分文件在上方评分链接中。
- Codex 未准入记录：[tc1](../../runs/自动化/2026-12-05T065306-433Z-spreadsheetbench-59196-tc1-codex-16da7acd/run.json) · [tc2](../../runs/自动化/2026-12-05T065308-186Z-spreadsheetbench-59196-tc2-codex-9744a236/run.json) · [tc3](../../runs/自动化/2026-12-05T065309-949Z-spreadsheetbench-59196-tc3-codex-a8b8c53b/run.json)
