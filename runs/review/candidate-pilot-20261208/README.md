# SpreadsheetBench 选题与 Codex 工作站试跑

日期：2026-12-08（记录时间以运行 JSON 的 UTC 时间为准）

## 结论

- **首题：115-31。** 三个实例的题面、输入、参考答案与评分范围一致；参考答案通过，三个原始输入空跑均失败，三个单格错误均失败；Codex 三例均通过官方单例比较器，三个产物都被 Runner 正常回收。
- **第二题：160-6。** 三个实例与评分范围一致；参考答案通过，三个原始输入空跑均失败，三个单格错误均失败；Codex 的三个原始文件都通过官方单例比较器。tc2、tc3 输出名保留了题面里的 `${i}`，Runner 因只寻找逐例固定文件名而未自动回收；正式评测前需按实例展开文件名，或让接收器按实际产物名收集。
- **备选：58296（公式题，尚未试跑）。** 三个实例参考答案通过、空跑失败、单格错误失败；不同于两道已试跑的表级操作。官方比较读取公式缓存、不触发重算，正式准入前须确认五款产品文件保存/重算能力是否可比。
- **13894 不推荐。** 三例参考答案和单格错误校准符合预期，但 tc1 原始输入空跑已通过，区分力不足。
- 其他初筛题在题面/答案/评分范围复核阶段暴露明显风险，详见下文；这些题没有进入完整的三实例空跑与单格错误校准。

所有试跑仅用于选题和流程验证，**不计入五款产品正式比较**。由于 OpenAI 登录返回 403 `Country, region, or territory not supported`，实际六次 Codex 运行均使用用户随后授权的 ChatAnywhere 条件，而非 OpenAI 账号。

## 数据、评分与题目检查

固定数据修订：`e2758ac01c6c52efc746bf0d53b2fd01dbc42dd2`（SpreadsheetBench sample_data_200）。官方比较器版本同为该 revision，文件 SHA-256：`772a743f71105aecfd5bd439d4dfe88a5ed4b82887d063eb2b1920c5216a41a8`。官方比较器比较题目指定区域的单元格值，不比较格式，也不独立触发 Excel/LibreOffice 重算；公式缓存值可能影响公式题判分。

| 题号 | 操作与范围 | 三实例题面/输入/答案/范围核对 | 原始输入空跑 | 正确答案 / 单格错误 | 结论 |
|---|---|---|---|---|---|
| **115-31** | 从 `CS` 的括号中提取州代码写入 `S`，括号去除且保留 `CS`；`'CS'!B1:B8,'S'!B1:B8`，16 格 | 三例一致，低环境依赖；仅需 xlsx 读写 | tc1/2/3 均失败 | 三例答案均通过；对 `CS!B2` 单格改错均失败 | 首题；简单的跨表搬运/清理任务，目标明确、文件交付容易。无公式缓存问题。 |
| **160-6** | 删除 `SH` 工作表数据中的空白行并上移剩余行；`'SH'!A6:L11`，72 格 | 三例一致，低环境依赖；操作范围清楚。题面源文提到 VBA，但交付评测要求是修改工作簿；正式提示应明确要求提交修改后的文件 | tc1/2/3 均失败 | 三例答案均通过；对 `SH!A6` 单格改错均失败 | 第二题；比 115-31 多行结构整理更复杂。存在 `${i}` 输出名占位符，正式评测需逐实例替换为明确文件名。 |
| **58296** | 用 `SUMIFS` 和 `Table13[Amount]` / `Table13[Date]` 按月汇总；`G4:G11`，8 格 | 三例范围、公式结构一致；每例答案均在 G4:G11 提供 8 个公式及缓存结果；难度中等，环境依赖低 | tc1/2/3 均失败 | 三例答案均通过；仅改 `G4` 的缓存值后，评分区唯有 G4 不同且单格错误均失败 | 备选，补充公式/结构化引用类型。官方比较器只比较缓存值，不核验公式文本，也不重算；不同产品的保存缓存策略可能影响比较。完整校准见 [`calibration/58296/calibration.json`](calibration/58296/calibration.json)。 |
| **13894** | 生成 K3:K10 唯一标识公式/结果 | 三例目标一致；公式缓存可影响官方比较 | tc1 **通过**；tc2/3 失败 | 三例答案通过；单格错误均失败 | 不推荐为备选：tc1 空跑通过，不能稳定区分是否完成任务。 |
| 110-6 | VBA/宏类题 | 答案评分目标为 `'Calculation'!DO14:DO330`，与题面要求的 VBA 代码交付不一致 | 未做空跑校准 | 未做单格校准 | 题面与评分目标明显冲突，排除。 |
| 142-32 | 多表 reconciliation 操作 | 题目表名与参考答案中的目标表名不一致 | 未做空跑校准 | 未做单格校准 | 题面/答案目标不一致，排除。 |
| 44389 | 公式/结果生成 | 题面要求 multiple results，参考答案只含表头；官方比较读取公式缓存值，不检查公式重算 | 已有证据仅覆盖 tc1，不能外推三例 | 历史证据只覆盖 tc1 | 题面与答案风险及缓存依赖，排除。 |
| 536-37 | 表格结果生成 | 范围较大；历史 Codex/DSH 产物仅有三格空白/空格差异 | 已有证据显示空跑失败，完整三例校准未做 | 历史结果因精确值比较失败 | 对格式化空白过敏，正式解释结果困难，排除。 |
| 493-18 | 表格整理 | 上周已完成五款产品的各三实例比较 | 本次未重复 | 本次未重复 | 不作为新增题。 |
| 188-39 | 表格操作 | 已发现输入与答案冲突 | 未继续 | 未继续 | 撤出候选。 |

筛题目录中的固定版本输入哈希与答案哈希清单见 `../isolated/spreadsheetbench-openai-workstation-prep-20261208/candidate-audit/manifest-candidates.json`。对题面/答案本身已明显冲突的题，不用不匹配的答案做“空跑通过/失败”解释，也没有修改官方答案或比较器。

## 评分校准结果

官方比较器在 115-31、160-6 与 58296 的每个实例上均执行三种检查：

1. 参考答案对自身比较：通过。
2. 原始输入直接评分：三个实例全部失败。
3. 在官方答案评分范围内修改一个数据格：三个实例全部失败。115-31 修改 `CS!B2`；160-6 修改 `SH!A6`；58296 修改 `G4`。

13894 的 tc1 原始输入通过，tc2/tc3 失败；参考答案均通过，单格错误均失败。逐实例官方评分 JSON 在 [`scores/`](scores/)；115-31/160-6 校准脚本和错误样例位于隔离准备目录 `../isolated/spreadsheetbench-openai-workstation-prep-20261208/candidate-audit/`，58296 本地补充校准 JSON 和错误样例位于 [`calibration/58296/`](calibration/58296/)。答案留在评测侧或固定版本缓存，不在 Codex 容器中。

单实例记录的 `benchmark_score` 为 `null`，因为它不是完整 task-level 聚合分数；本记录使用逐例官方 `passed/failed` 和 `3/3` 通过率汇报，不将试跑合并成正式成绩。

## Codex 试运行

### 运行条件

- Codex CLI `0.172.0`，镜像 `harness-eval-codex:0.172.0`，Linux 容器；镜像基于 Debian Bookworm slim，Node `22.15.0`。Windows 本地 Docker 不可用，实际运行在 `cvm-204@10.108.2.65` 工作站。
- 评测侧 Python venv 使用 `openpyxl 3.1.5`、`numpy 2.5.5`、`tqdm 4.70.1`；官方 evaluator 和答案只在工作站评测侧加载。Docker daemon 全局代理配置没有改动。
- 请求配置：ChatAnywhere，requested model `deepseek-v4.1-flash-1017`，reasoning `high`，Responses API；容器调用 relay `http://credential-relay:8080/v1`，上游 `https://api.chatanywhere.tech/v1`。
- 日志每例均有“model metadata not found, fallback metadata”提示，但请求完成并产生输出。服务端实际模型身份 **unknown**；配置只证明请求模型名，不能证明服务端最终路由。没有独立 token 计费字段；以下 token 数来自 Codex `turn.completed` 事件。
- 本次只能看到 Codex CLI JSON 事件和 shell 命令，不存在服务端内部推理轨迹；归档中的 `internal_trace_available=false`。token 数是 CLI 事件可见用量，不等于账单确认用量。
- 凭据由本机 Windows DPAPI 凭据加载器解封至进程内存，经 SSH stdin 送到工作站；工作站 runner 再经 `docker exec` stdin 将凭据交给隔离 relay 进程内存。没有凭据写入仓库、命令行参数、Codex 容器环境或运行产物。来源和注入状态记录为 `windows_dpapi → workstation_environment → relay process memory`。
- 预检 `codex-container-2026-12-08T065005-266Z` verdict=`boundary_holds`。每次运行仅挂载该 run 的 `workspace/` 与空的专属 `CODEX_HOME`；答案和评分器留在容器外。Codex 容器只连内网 relay，relay 仅连 `api.chatanywhere.tech:443`。隔离预检和每次 `run.json` 一起归档。
- 运行容器未预装 Python、npm、`unzip` 或 xlsx 包。Codex 的可见命令轨迹先尝试缺失工具，之后用 Node/OOXML 处理 xlsx；部分实例尝试 apt 安装也因网络 DNS 受限失败。该限制对结果产生了绕行和耗时，但六次模型请求均成功。
- 以下输入、提示、stdout、events、trace、run.json 和产物均在 `../isolated/spreadsheetbench-openai-workstation-prep-20261208/results/<run-id>/`；完整运行也保存在工作站 `/home/cvm-204/spreadsheetbench-eval/runs/自动化/<run-id>/`。答案/评分材料不在这些 run 目录中。

首次工作站启动在 runner 解析派生 `case.json` 时遇到 UTF-8 BOM，错误为 `SyntaxError: Unexpected token BOM in JSON at position 0`，未启动 Codex、未生成运行目录。仅工作站候选副本中的六个 `case.json` 去掉 BOM 后重新执行隔离预检；预检通过后才开始上述六个有效请求。原始固定数据、答案及仓库共享 Runner 未改。

### 逐例结果

Token 结构为 `input / cached input / output / reasoning output`；可见工具数为 Codex `command_execution` 事件数。官方单例分数只表示对应实例目标范围的值是否匹配。

| 题号/实例 | 官方结果 | Codex 可见动作与差异 | 时长 | Token | 可见命令 | 回收 |
|---|---|---|---:|---:|---:|---|
| 115-31 tc1 | passed | `S!B2:B8 = KA, TN, UP, DL, BR, HR, TS`；保留 `CS`；官方范围与答案一致 | 102.6s | 152015 / 138112 / 11774 / 5095 | 13 | 收到 `115-31_1_output.xlsx` |
| 115-31 tc2 | passed | `S!B2:B8 = TS, TN, UP, DL, BR, HR, TS`；官方范围与答案一致 | 208.1s | 250623 / 232832 / 14900 / 6833 | 17 | 收到 `115-31_2_output.xlsx` |
| 115-31 tc3 | passed | `S!B2:B8 = TS, KA, HR, DL, BR, HR, TS`；官方范围与答案一致 | 120.9s | 135935 / 123776 / 10776 / 3391 | 16 | 收到 `115-31_3_output.xlsx` |
| 160-6 tc1 | passed | 删除 `SH` 空白行，原 12–14 行上移至 6–8 行；官方范围与答案一致 | 194.3s | 221580 / 195200 / 19041 / 9707 | 21 | 收到 `160-6_1_output.xlsx` |
| 160-6 tc2 | passed | 删除第 6–11 行空白，数据上移；官方比较原样评分通过 | 160.5s | 198019 / 162560 / 16561 / 7999 | 19 | 产品写出字面文件名 `160-6_${i}_output.xlsx`；Runner 查找 `160-6_2_output.xlsx` 而标成 missing。未重命名内容，直接用原始文件路径在评测侧评分通过。 |
| 160-6 tc3 | passed | 删除空白行，报告第 6–8 行保留连续数据；官方范围与答案一致 | 176.6s | 361247 / 305152 / 19141 / 6367 | 23 | 同样输出字面 `${i}` 名，Runner 标成 missing；评测侧以原始文件评分通过。 |

160-6 三例都把原第 12–14 行数据上移到第 6–8 行，A6:A8 分别为 `KL73992, KL73993, KL73994`（tc1）、`KL73992, KL73993, A`（tc2）、`KL73992, KL73993, A`（tc3）；A9:L11 为空。没有实例出现评分区内容差异：官方指定范围均与答案一致。160-6 tc2/tc3 的问题是 Runner 文件名约定与题面占位符不一致，不是评分不通过。`115-31` 和 `160-6` 的六份单例评分 JSON 已复制到本目录 `scores/`；输出工作簿仍保留在逐例隔离 run 目录。

## 建议进入正式评测前准备

1. 优先正式评测 115-31；如排期只允许两题，再加 160-6。
2. 160-6 正式提示按实例分别写死 `outputs/160-6_1_output.xlsx`、`..._2...`、`..._3...`，避免 `${i}` 被原样保留；五款产品必须收到相同的逐实例提示和输出约定。题面同时明确要提交修改后的工作簿，避免只返回 VBA 代码。
3. 58296 可作第三题备选以增加公式类操作；正式纳入前先验证产品导出的公式缓存值，并把重算规则作为共同流程固定下来。若不能保证可比重算，先不纳入。
4. Codex 试跑当前使用 ChatAnywhere 请求，不是 OpenAI 账号，不计入比较。后续五款产品按项目计划统一使用 ChatAnywhere DeepSeek 条件；服务端实际模型身份与 token 计费信息仍需从服务端日志或账单另行确认。
5. Codex 镜像缺少 xlsx 工具链且 fallback model metadata 有警告；正式评测前应决定是否保留这套轻量环境作为产品边界，或准备统一的本地 xlsx 操作工具。不要把本次试跑通过率当成产品排名。

## 文件边界

本次只新增 `runs/review/candidate-pilot-20261208/` 与 `runs/isolated/spreadsheetbench-openai-workstation-prep-20261208/` 内记录/运行材料。没有修改总看板、评测总结、周报、共享 Runner 或 WorkBuddy Connector。工作站答案仅在评测侧 `eval-private/`，未回传到产品可访问 run。
