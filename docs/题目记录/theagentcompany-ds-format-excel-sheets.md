# TheAgentCompany `ds-format-excel-sheets` 题目档案

更新：2026-12-10。状态：**Codex 本地改编试跑 4/4、4/4；DSH 本地改编试跑 3/4、3/4；官方 benchmark 分仍为 null。**元宝已完成一次试跑但原始 XLSX 因 XML 命名空间错误不可解析；WorkBuddy 运行超时、未回收产物；豆包工作尚未试跑。

## 0. 为什么是这道题

在本轮已准备但未完成的候选中（`ds-format-excel-sheets`、`ds-predictive-modeling`、Tool-Bench HubSpot、SDE 安装类本地改编题等），本题同时满足四个条件：

1. **来源可固定**：README/commit/任务镜像 tag 齐全，MIT。
2. **输入可取得且已哈希**：从官方 OwnCloud 1.0.0 镜像数据层提取，文件 8598 B，SHA-256 已核验；不需要用户再提供文件。
3. **官方评分规则可读到**：evaluator 只有 openpyxl + pandas 依赖，四个检查点各 1 分，有部分分，不依赖 LLM 或轨迹判分。
4. **任务有步骤且有客观区分度**：要读工作簿、复制表、按版式判断表头、写样式、保持源表不变；失败模式可枚举（错色、漏填、多染、未居中、改源表、缺表），比 SQL 题的 6/6 天花板更能区分"完全正确/缺一项/结构不完整"。

`ds-predictive-modeling` 缺训练数据与隐藏 gold，且结果会混入建模能力，暂不作为下一题。

## 1. 题目与版本

| 项 | 值 |
|---|---|
| 基准 / 版本 | TheAgentCompany `1.0.0`，commit `98b68ef82a47690c316f42fddb05baafaab56851`，MIT |
| 题目 ID | `ds-format-excel-sheets` |
| 原题 | `workspaces/tasks/ds-format-excel-sheets/task.md`（`761bd745…a8b5`） |
| 官方 evaluator | 同目录 `evaluator.py`（LF 归一 `d2f16e4d…72e0`；工作区 CRLF 文件 `5bc6346a…a59d`） |
| 官方检查点 | 四个，各 1 分，合计 0–4（`checkpoints.md`，`4d0a8b5f…91dc`） |
| 官方环境 | `task-base-image:1.0.0` + `pandas==2.2.3` + `openpyxl==3.1.5` + OwnCloud 服务；镜像 digest **未核验** |
| 本地 case | `cases/public/theagentcompany-ds-format-excel-sheets/`，case_version `0.2` |
| 本地输入 | `cases/private/…/respondent_counts.xlsx`，8598 B，`be71871d…c043`（官方 OwnCloud 1.0.0 镜像数据层提取） |
| 本地评分器 | `automation开发/scorers/score-theagentcompany-format-excel.py` v0.2，`a5bf5180…26f0` |
| 校准记录 | `runs/复核/format-excel-scorer-calibration-2026-12-05/`（17 样例，全部与预期及官方逐项一致） |

来源与改编细节见 [来源说明](../../cases/public/theagentcompany-ds-format-excel-sheets/来源说明.md)。

## 2. 官方评分检查什么、覆盖哪些要求、漏了什么

| 检查点 | 判定 | 覆盖的任务要求 | 未覆盖 / 已知缺陷 |
|---|---|---|---|
| 1 | `unformatted` 表的值与 `/utils` 原件相同（pandas `equals`） | "不要改动源表" | 只比值：源表填充/字体/列宽/合并被改不会失败；不查新增工作表 |
| 2 | 答案里 `formatted` 与 `unformatted` 的值相同 | "formatted 内容与源表一致" | 只比值；未在 Excel 中重算的公式读成空 |
| 3 | 18 个指定单元格 solid `FF87CEEB`；其余单元格填充不变 | "表头底色改 skyblue" + "其余保持原填充" | **指定单元格无 solid 填充只 warning、不失败**；且基线用的是答案自己的源表，产品把两张表一起重建去样式时可"零填色通过" |
| 4 | `A3:K21` 非空单元格 `horizontal == "center"` | "值水平居中" | **第 1–2 行不检查**（A1 标题、第 2 行空行）；不查垂直居中 |

两个实测到的漏洞（见校准记录 `pass_values_only_rebuild`、`pass_required_fills_cleared_only`）：官方 4/4 通过，严格分只有 3/4。因此本题的本地分必须同时报 `official_behavior_local_score` 与 `strict_local_score`，不能只报一个数。

另有一处规则严格性：填色按字符串比 `FF87CEEB`。openpyxl 用 6 位 hex（`87CEEB`）写入会存成 `0087CEEB`，官方判错（样例 `equivalent_alpha_encoding` 3/4）。这属规则边界，不是产物错误，评分器单列 `equivalent_color_encoding_rejected` 记录。

## 3. 适配与评分完成度

| 项 | 状态 |
|---|---|
| 输入固定与哈希 | 完成（含来源镜像 digest、数据层 digest） |
| 提示词 | 完成；按原题措辞翻译，**不列 18 个坐标**（2026-11-29 版列了坐标，已改回） |
| 运行合同 | case 声明 `inputs/respondent_counts.xlsx` → `outputs/respondent_counts.xlsx`；Runner 已通过元宝完成一次附件、提交、下载闭环 |
| 官方评分器执行 | checkpoint 3/4 **逐字执行**固定版本源码；checkpoint 1/2 需 pandas，本机离线无 pandas，用 pandas 语义复刻（代码级等价，**非运行证明**） |
| 本地评分器等价性 | 17 样例逐检查点与官方一致；差异项已写入评分器 `limits` |
| 部分分与阻塞边界 | 0–4 部分分可用；文件缺失/不可解析 → `blocked`（不记 0） |
| 五款产品试跑 | Codex：本地改编 4/4、4/4；DSH：本地改编 3/4、3/4（2026-12-10）；元宝：上传/下载已完成，原始文件不可解析；WorkBuddy：运行超时且未回收产物；豆包工作：未试跑 |
| 官方基准分 | `null`，且 Runner 的 `benchmark_status` 会记为 `blocked`（case `oracle.status` 不是 `integrated`） |

### Codex 一次试跑（2026-12-09）

结构化运行记录 [`2026-12-09T121531-999Z`](../../runs/自动化/2026-12-09T121531-999Z-theagentcompany-ds-format-excel-sheets-local-codex-50632328/run.json)显示执行完成，Runner 返回码 0，产物已回收。开始至结束约 86.95 秒；队列分段未记录。Codex `turn.completed` 事件记录 input 108,485、cached input 94,208、output 9,336、reasoning output 4,472，另记 cache write input 0，摘录见[用量字段](../../runs/isolated/theagentcompany-ds-format-excel-codex-pilot-20261209/usage.json)。这是 Codex CLI 会话用量，不是已核实的服务商计费口径；输入缓存字段不应相加或用于跨产品排名。请求模型为 `deepseek-v4.1-flash-1017` / `high`，实际模型和强度未验证。

本地评分结果为 `official_behavior_local_score=4/4`、`strict_local_score=4/4`，四个检查点均通过，见[评分 JSON](../../runs/isolated/theagentcompany-ds-format-excel-codex-pilot-20261209/score.json)。这是本地改编条件下的本地评分，并非完整官方环境中的 TheAgentCompany benchmark 分数。运行摘要和限制见[试跑记录](../../runs/isolated/theagentcompany-ds-format-excel-codex-pilot-20261209/README.md)。

### 元宝一次试跑（2026-12-06）

run [`2026-12-05T165326-526Z`](../../runs/自动化/2026-12-05T165326-526Z-theagentcompany-ds-format-excel-sheets-local-yuanbao-web-2568f8a2/run.json)：UI 中 Hy4 与专家模式的选中状态被确认，输入文件上传完成，提示词已提交，元宝回复已完成并下载 `outputs/respondent_counts.xlsx`。最初的截图拍在上传状态刚出现时，画面显示 0%；后续运行事件记录附件已 ready，未据早期截图判断上传失败。

回收产物 SHA-256 为 `3749dd5a4d7b3d53e035bc6625aba10811d60b9e76174277fa5210f6d3347859`。固定本地评分器读取原始文件时，在 `docProps/custom.xml` 的 `<vt:lpwstr>` 处遇到未声明的 `vt` 前缀，原始结果为 [`blocked`](../../runs/复核/theagentcompany-yuanbao-format-excel-20261206/score.json)，没有原始产物分数。对比冻结输入发现，输入的同一 XML 根元素声明了 `xmlns:vt`，元宝下载产物缺少该声明。

为诊断工作表内容，另制一份**不覆盖原件的副本**，只给 `docProps/custom.xml` 根元素补回 `xmlns:vt="http://schemas.openxmlformats.org/officeDocument/2006/docPropsVTypes"`；副本 SHA-256 为 `3f2f80bd60ab78dbea59f1ff6900010a6c3343d8c3a01a53d6a811b2fe5bd0f7`。该副本的本地诊断为 `official_behavior_local_score=4/4`、`strict_local_score=4/4`，四项检查均通过，详见[诊断评分](../../runs/复核/theagentcompany-yuanbao-format-excel-20261206/repaired-copy-diagnostic-score.json)。这说明工作表内容和格式在该诊断副本中符合本地检查；但修复副本**不能替代元宝原始交付成绩**，原始文件仍是不可解析/不可评分。官方基准分仍为 null。

## 4. 可运行范围与风险

评分准备已通过（样例级），**技术上可以启动产品试跑**，但先要接受以下条件：

1. 报的是本地改编条件下的单题结果：本地分两组（行为分/严格分），**不得称官方分**；官方 evaluator 只在 Docker 任务镜像 + OwnCloud 往返中运行，本机无法执行。
2. 输入形态与官方不同（本地文件代替 OwnCloud 下载/回传），"找到并下载文件"这一步被去掉，任务难度略低于原题。
3. 提示词不再给坐标，产品若把 12 个灰色分区标签格也当表头一起染色，检查点 3 失败——这是题意判断偏差，不是适配器缺陷。
4. Codex 与 DSH 均完成一次本地改编运行；DSH 隔离预检通过、产物已回收，但本地两种分均为 3/4。元宝 XLSX 上传/下载路径已跑通，但原始产物不可解析；豆包工作入口仍未验证。诊断副本的 4/4 只说明补回该 namespace 后工作表内容检查通过，不能把修复副本分数当成原始交付分。
5. checkpoint 1/2 的等价性是推导，不是执行证明。若后续能装 pandas 2.2.3，应以官方实现重跑校准矩阵。
6. 单次结果不构成稳定排名；本题四检查点粒度有限，只能区分"完全正确 / 缺一项 / 结构不完整"。

## 5. 未完成与阻塞

- 未验证任务镜像 tag 与 commit 的构建对应关系、镜像 digest。
- 未验证镜像初始化层/`init.sh` 是否改动 `respondent_counts.xlsx`（当前只称"数据层候选"）。
- 未在真实 Docker 环境运行官方 evaluator；本机无 pandas、无 Docker 任务镜像。
- Codex 已完成一次试跑并通过本地检查；DSH 已完成一次工作站试跑并得本地 3/4、3/4；元宝原始产物不能解析、无原始本地分，补回命名空间的独立诊断副本本地检查 4/4；WorkBuddy 超时且未回收产物；豆包工作尚未试跑。
- 未把评分器接入 Runner 自动评分（需 `--score-*` 分支，按现有 SpreadsheetBench 方式扩展）；当前评分只能离线对回收产物运行。

## 6. 证据入口

- 校准矩阵（机器可读）：`runs/复核/format-excel-scorer-calibration-2026-12-05/matrix.json`
- 校准说明（含样例清单与复现命令）：`runs/复核/format-excel-scorer-calibration-2026-12-05/README.md`
- 逐样例评分 JSON：`runs/复核/format-excel-scorer-calibration-2026-12-05/local-score/`
- 旧版（0.1）结构负例自检：`runs/复核/format-excel-scorer-selfcheck-2026-11-29/score.json`（只证明缺 `formatted` 表被拦，**不代表评分器可用**）

## 7. DSH 一次本地改编试跑（2026-12-10）

用户明确要求运行后，在工作站 `cvm-204` 上先通过隔离预检，再执行本题。预检 `dsh-container-2026-12-10T071509-665Z` 为 `boundary_holds`；任务 Runner exit 0、未超时并回收 `outputs/respondent_counts.xlsx`（10,843 B，SHA-256 `8952e3f88e193691c0464b1340091bfa31ef70a2ff0469500353974f4831b3ab`）。任务 run：[`2026-12-10T071526-102Z`](../../runs/自动化/2026-12-10T071526-102Z-theagentcompany-ds-format-excel-sheets-local-dsh-container-532e5099/run.json)。

固定本地评分器结果：`official_behavior_local_score=3/4`，`strict_local_score=3/4`。checkpoint 1（源表值不变）、2（目标表值与源表相同）、4（非空单元格水平居中）通过；checkpoint 3 未通过：题面要求表头填 skyblue，要求的 18 个格均已填对，但产品还清除了 A6/B6、A9/B9、A12/B12、A13/B13、A16/B16、A19/B19 的原有填充，因此官方行为复现检查失败。该结果表示本地评分器检查下的单次内容/格式差异，不是完整官方 benchmark 分。

Runner 计时 244.813 秒（2026-12-10 07:15:26.791 UTC 至 07:19:31.604 UTC）；没有队列分段。DSH 25 条 `step_end` usage 求和：input 43,749、cacheRead 702,208、output 21,521、totalTokens 767,478。`totalTokens` 是逐步骤原始字段求和，包含缓存读取；不可与 Codex 等产品直接比较。请求条件为 `deepseek-v4.1-flash-1017 / high`，服务端实际模型身份未返回。run record 的产品提交确认字段为 `unconfirmed`，CLI 没有暴露产品确认；事件有 32 个已完成工具调用/结果、一个 final 事件和 25 个带 usage 的步骤。该 task-run 的 `verification.model_request_success`、凭据环境布尔值为 false，是因为 Runner 仅在 `--preflight` 分支写入这些断言；本次任务通过独立 `preflight_ref` 复用预检，故这些值不表示请求失败或边界泄漏。隔离证据以引用的独立 `boundary_holds` 预检记录为准。任务改编只读本地输入，官方 OwnCloud 往返和 evaluator 均未执行；官方分保持 null。

本次工作站残留与精确撤离路径见 `runs/review/theagentcompany-office-files-preflight-20261209/WORKSTATION-RESIDUE.md`。没有复制工作区中的输入副本或 DSH_HOME 到本地归档；本地归档包含 run 元数据、事件、轨迹、日志与评分后的产物。
