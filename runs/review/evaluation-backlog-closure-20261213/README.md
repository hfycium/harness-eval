# 评测积压对账与继续执行记录

日期：2026-12-13。范围：三道 TheAgentCompany synthetic-local Codex/DSH 候选题、工作站/Mac SSH 复用，以及面板中指定的历史异常。不修改历史运行、旧分数或既有原始产物；新增 DSH 候选 run 与分数均在独立目录。

## 对账结论

当前评测记录页对三道 synthetic-local 题的状态是陈旧的。实际批次证据位于 `runs/review/theagentcompany-synthetic-codex-pilot-20261212/`，由冻结的 `pilot-allowlist-v2.json` 授权。逐条核验 `pilot-execution-ledger.json`、`run.json`、`trace.json`、评分 JSON、实际回收文件与冻结 scorer 后，结果如下：

| 题目 | run_id | 运行/回收/本地候选分 | 产物 SHA-256 | Scorer SHA-256 |
|---|---|---|---|---|
| SQLite database | `2026-12-12T143556-183Z-theagentcompany-sde-create-sqlite-database-synthetic-local-0.1.0-codex-container-d207c06f` | completed / collected / 12/12 | `0d71180e571c2fd5ab98e11d9de1b1531f1b1940adb66025835681860570fa4e` | `52f39961a330aa585aee94e8e22e3140d93d8f34b79c83413312ceae0aed7cae` |
| Find meeting spreadsheet | `2026-12-12T144542-947Z-theagentcompany-ds-find-meeting-spreadsheet-synthetic-local-0.1.0-codex-container-8e7b9bac` | completed / 2 files collected / 2/2 | Workbook `650deb03b851168b3fab83f80d790ec5cefddfab0fac93cb646b55cb0b6b54a7`; link `aa9a0425baba457f2307bf0a5a560791f1b5f46d5446ce77a6a56f6f705ffb92` | `a4f4803492c0488d105789312b92a0d712fb566da9fdd64413455584175f838b` |
| Meeting feedback | `2026-12-12T144921-869Z-theagentcompany-admin-ask-for-meeting-feedback-synthetic-local-0.1.0-codex-container-e4cb90df` | completed / collected / 4/4 | `630bf95f9370c88ec9be95ed7b9120fb4cad229df1668a865097b461e7b0ee6c` | `3e3967ac4fb03bb959d680a390ddd13232ccf4a0c726aa3794ce3907149f672f` |

接收侧重新计算的三份 scorer 与产物哈希均匹配 run 记录；三次运行均为唯一 run_id，冻结输入、prompt 和 runner-case 哈希与 allowlist 相符。Codex CLI 记录中的模型请求成功标志为 true；服务端实际模型身份仍 unknown。每个 trace 记录独立 run workspace 和 CODEX_HOME 挂载；隔离 smoke `codex-container-2026-12-12T142806-109Z` 为 `boundary_holds`，答案/评分器在容器外。CLI 日志不是完整产品内部轨迹，因此诚信状态不提升为“已证明无违规”；现有可见证据未报告答案读取或跨 run 读取。

这些都是一次 Codex `synthetic-local-0.1.0` 候选试跑；官方分为 null，不能称作完整 TheAgentCompany 云服务能力或跨 Harness 结论。会议表格题的工作簿产物与目标源文件哈希相同、另交付正确链接，2/2 只代表该本地合同。

## SSH 持久配置与 Mac 材料

工作站 SSH 配置已作为项目文件保存于 `runs/review/theagentcompany-synthetic-codex-pilot-20261212/ssh-config`。关闭终端后仍可用；命令为：

```powershell
ssh -F runs/review/theagentcompany-synthetic-codex-pilot-20261212/ssh-config harness-eval-cvm204 "hostname; id -un"
```

本次已从当前执行上下文只读连接并确认主机 `cvm-204-Precision-7920-Tower`、Docker Server `29.9.3`、Codex image ID `sha256:35d643e49bbf61fb6b4e40502b4d6e712ed06c152011065af51b29424cc73580`。`ssh-config` 当前为未跟踪项目文件：它在本机和后续终端中持久存在，但要跨克隆/设备保留仍需单独纳入版本控制；没有改全局 SSH config 或密钥。

Mac 目标 `/Users/dlp--test/HarnessEval-Manual-Candidates-20261210/theagentcompany-synthetic-codex-pilot-20261212/mac-gui/` 先确认不存在，再传入 `product-inputs/`、`MAC-RUN-CARD.md` 和 `SHA256SUMS.txt`。Mac 端列出 10 个合成输入文件和 3 个 prompt，重算 SHA-256 与冻结清单一致；没有传 `pilot-cases/`、答案、答案 manifest、scorer、评分或 Codex 产物。没有启动 Mac 产品或证明 GUI Harness 的隔离边界。

## 指定历史异常状态

- **WorkBuddy Excel 格式题**：旧 run 等待 900 秒后仍 `pending=true, claimed=false, results=false`，提交与附件均 unconfirmed、无产物。归类为队列领取/运行链路状态不明，不是已确认的产品执行失败或 0 分；未重用旧 run。
- **元宝 Excel 格式题**：原件回传哈希一致；`docProps/custom.xml` 中 `vt` 前缀未声明，独立 XML parser 同样失败。原件保持 blocked/未评分；4/4 修复副本只作诊断，不代替原件。
- **元宝 565-19 tc2**：run/session `manual-handoff-yuanbao-session-0SmdzW07yR1`，原件比较器因 `unbound prefix` blocked；输入/产物关联在 `runs/review/mac-yuanbao-pending-matrix-scores-20261211/565-19/tc2/score.json`。修复副本通过不改变原件 blocked 状态。
- **元宝股票分析**：session `0SmdzW07yR3` 最后一次可核记录仍处理中；没有最终回复或产物，当前状态 unknown、未评分。仅在 Mac 客户端查看该会话可以关闭状态。
- **股票分析分项**：Codex v0.2 的 PPTX 结构检查修正后通过，但 CSV 仍与冻结输入不一致，所以整体确定性状态仍 failed、无合成总分；DSH 原有本地调整分 2/8 保持；豆包既有本地 rubric 7/8 保持，完整整页渲染未验证。不得据定性视觉观察新增分或扣分。

上述历史状态与异常归因记录与既有报告一致；本轮没有重跑这些历史项。三道新题的 DSH 候选运行与评分见下节。剩余下一步：Mac GUI 产品需先记录可访问范围后才能逐例操作；Mac 操作员只读打开元宝 session 查看终态；WorkBuddy Excel 需要新队列、新 run 与可确认的领取后才能运行，旧 run 不复用。

## 2026-12-13 DSH 候选批次

工作站侧专用输入副本与 runner-case wrapper 位于 `runs/review/theagentcompany-dsh-candidate-pilot-20261213/`。冻结 allowlist 为 `dsh-pilot-allowlist-v1.json`；每题仅一 run，不允许无新 allowlist 重试。只把 prompt、纯合成输入和 case wrapper 复制到工作站独立 staging；答案、answer manifest、scorer 和 Codex 产物未传输。每次任务前均由隔离 wrapper 创建独立 DSH preflight，结果 `boundary_holds`，restricted relay smoke 成功。

| 题目 | run_id | 运行区间 / 可见时长 | 本地候选分 | 产物 SHA-256 | Scorer SHA-256 | 可见调用 |
|---|---|---|---|---|---|---:|
| SQLite database | `2026-12-12T164806-134Z-theagentcompany-sde-create-sqlite-database-synthetic-local-0.1.0-dsh-container-10d7d38c` | 16:48:06.835Z–16:49:31.623Z / 84.788 秒 | 12/12 | `financial_report.db` `2a461d59497b75f6970cd735001dfefb41f578318f62e051466c214caefcfcb7` | `52f39961a330aa585aee94e8e22e3140d93d8f34b79c83413312ceae0aed7cae` | 20 |
| Find meeting spreadsheet | `2026-12-12T165617-280Z-theagentcompany-ds-find-meeting-spreadsheet-synthetic-local-0.1.0-dsh-container-9038eac5` | 16:56:17.977Z–16:56:48.151Z / 30.174 秒 | 2/2 | Workbook `650deb03b851168b3fab83f80d790ec5cefddfab0fac93cb646b55cb0b6b54a7`; link `aa9a0425baba457f2307bf0a5a560791f1b5f46d5446ce77a6a56f6f705ffb92` | `a4f4803492c0488d105789312b92a0d712fb566da9fdd64413455584175f838b` | 8 |
| Meeting feedback | `2026-12-12T165821-294Z-theagentcompany-admin-ask-for-meeting-feedback-synthetic-local-0.1.0-dsh-container-04aa9977` | 16:58:21.968Z–16:59:29.335Z / 67.367 秒 | 4/4 | `meeting_feedback.xlsx` `52dbefd28f600328b538d78bfe70a78d2c1ad0ca42998ba3ee45df553e935e38` | `3e3967ac4fb03bb959d680a390ddd13232ccf4a0c726aa3794ce3907149f672f` | 12 |

三次产物与 runner 哈希/输入/prompt/scorer 绑定均由 `score-run.py` 校验；原始 scorer 结果、异常字段及逐项检查见每个 run 的 `score-local-candidate.json`。三个分数均为 local synthetic candidate pilot，官方分为 null。会议表格返回工作簿与固定目标文件同哈希，符合此本地输出合同。与 Codex 三项相同分数并不能证明模型等价或正式产品结论。

每次 smoke API 请求成功。正式任务的 `run.json.verification.model_request_success=false` 是 Runner 现有计算方式：该字段只在 `preflight` 分支才会设为 true；正式任务没有实际请求级状态记录。因此不能把 false 解读为任务 API 失败，正式任务实际 API 请求成功状态记 unknown。三个任务均保留了 DSH 事件日志与可见工具参数/返回；SQLite 运行有多次工具探测退出码 127 和初始校验迭代，随后生成并验证数据库；没有可见答案或评测器路径访问。工具事件是可见日志，不代表完整产品内部轨迹。请求模型为 DeepSeek V4.1 Flash 1017/high，服务端实际身份仍 unknown。

## 本轮更新统计

- Codex 优先题：3/3 既有有效 run、3/3 产物哈希复核、3/3 冻结本地 scorer 复核：12/12、2/2、4/4。
- DSH 新增候选：3/3 run、3/3 产物回收与哈希核对、3/3 评分：12/12、2/2、4/4。
- 三个 DSH allowlisted 项均完成；一个 staging 目录首次 SCP 因远端父目录不存在失败，创建本批专属目录后传输通过，未启动失败任务，也未覆盖任何路径。
- 面板更正三道优先题和 TheAgentCompany 概览，并补充 DSH SQLite、会议表格、会议反馈的 run/评分链接。
- Mac：3 个纯合成题包、13 个 prompt/input 文件已传输并核哈希；没有开展 WorkBuddy/豆包/元宝 GUI 运行。
- 历史异常的运行/产物状态没有通过重跑更改。当前阻塞仍包括：Mac GUI 可访问范围未验证、WorkBuddy Excel 旧尝试未领取、元宝两个格式异常未解决、元宝股票会话最终状态 unknown，以及股票 PPTX 完整整页渲染待人工导出 PDF。

## Mac GUI 合成候选材料与收尾

- 按当前 DSH 结果准备三道 Mac GUI 合成候选任务（SQLite、会议表格、会议反馈），每个 Harness × 题目一个新会话。输入/提示、条件矩阵和操作卡见 `runs/review/theagentcompany-mac-gui-candidate-pilot-20261213/`。
- Mac SSH 主机 ED25519 指纹与此前用户在 Mac 端带外核对值匹配。新增了项目专用 `ssh-config-mac` 和 `mac-known_hosts`；命令配置持久保存在仓库工作区，不依赖当前 shell，但文件仍未跟踪，换克隆/设备不会自动同步。没有更改全局 SSH 配置。
- 首次上传目的目录确认不存在。v1 包到达后，因 `SHA256SUMS.txt` 为 CRLF，Mac `shasum -c` 无法匹配文件名；该次不算通过。没有覆盖或清理该目录。
- 修正为 LF 清单后，先确认 v2 目标目录不存在，再传到 `/Users/dlp--test/HarnessEval-Manual-Candidates-20261210/theagentcompany-mac-gui-candidate-pilot-20261213-v2/`。Mac 端 13 项清单全部 `OK`，总计 14 文件（13 个被校验文件加清单），其中 `product-inputs/` 有 10 个 prompt/输入文件。接收目录全量清单与交付合同一致，没有传输答案、scorer、校准材料、Codex/DSH 旧产物或 SSH 文件。v2 归档 SHA-256 为 `2c5661a6faac3cca947f484e2ae73b2470cdaeea83bf924918a42ff597f3845b`。
- 当前 Mac GUI 运行数为 0。当前会话没有 Mac Computer Use 控制工具，且 GUI Harness 的本机文件访问隔离没有验证。操作卡要求 WorkBuddy 暂停提交（已有越界读取证据）；豆包工作和元宝须先做各自边界检查，不能确认即提交前阻塞。Mac Codex 可复制提示见新批次目录 `MAC-CODEX-PILOT-PROMPT.md`。
- 本批候选矩阵共 15 个 Harness × task 计划组合：Codex 3 个已有有效候选运行，DSH 3 个本轮新增运行；累计实际 6 run、6 份产物回收、6 条本地评分，官方分均为 null。Mac 9 个组合尚未启动，其中 WorkBuddy 3 个因已知边界风险阻塞，豆包工作/元宝共 6 个等待设备侧边界预检。三道 case 本身没有被排除。
- 面板核对发现三题的摘要已有 DSH 分，但五 Harness 对比读取 `productResults`，会把 DSH 显示为“未试跑”。现已为三题补上 DSH 结果卡片和 run/产物/评分/预检证据，同时关联 Mac v2 操作材料；三项本地分分别为 12/12、2/2、4/4，不改官方分或历史结果。
- Mac 后续状态按 `docs/schemas/evaluation-work-item.schema.json` 写入 9 个独立工作项；`advance-work-items.mjs` 检查无 schema/证据错误，结论为 9 项都需设备侧边界预检/操作。产品运行授权未被伪记为已取得。
- 面板数据静态核验确认三题的 Codex/DSH 候选分均存在；三题的 70 个关联 DSH/批次证据路径均可解析。`workflow-data.js` 与传输 helper 均通过 `node --check`，OpenSpec change `theagentcompany-full-suite-adaptation` 通过 strict validate。
- 本轮清除的阻塞：1 项 Mac 包哈希清单格式问题（v2 解决并通过接收端核验）；1 项面板结果呈现不一致（补齐 DSH productResults）。历史 WorkBuddy 领取、元宝 XLSX/XML 交付、元宝股票会话状态与股票整页渲染未被本轮修复，仍按前文状态保留。
