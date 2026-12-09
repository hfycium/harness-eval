# SpreadsheetBench 候选题与首个实例试跑记录（2026-12-06）

## 这条记录的范围

这份记录梳理新一轮 SpreadsheetBench 选题，不与 99-24、52292 的答案泄露调查和隔离后重测混为一谈。后两题属于旧结果复核；这里的候选是另一批准备比较的题。

## 候选题与单位

以下四个题号是初步候选，按题目内容、官方比较范围、输入与环境要求筛选；尚未表示五款产品都已准入，也尚未冻结为最终题组。

| 顺序 | 题号 | 任务内容 | 三个实例的评分区差异 | 评分范围 | 主要注意事项 |
|---|---|---|---|---|---|
| 1 | `536-37` | 拆分 A 列逗号分隔项，按标题归类；没有匹配项放入 No Listing | 32 / 32 / 32；空跑三例均失败 | `Results!A4:AB21`，504 格 | 不需公式重算；样本规模小于原题提到的 7000 多行 |
| 2 | `188-39`（已撤出） | 题面要求按地点填写符合职务条件的姓名、联系方式和邮箱，否则填 NA | 原始输入/答案比较区均有差异；tc3 有 3 格输入/答案冲突 | `result!B2:D12`，33 格 | 题面与表头/答案矛盾；tc3 的输入与标准答案在评分区 `B2:D2` 不一致，不纳入能力比较 |
| 3 | `44389` | 找每行大于 0 的最小值对应标题，并处理并列 | 6 / 6 / 6；空跑三例均失败 | `P2:P7`，6 格 | tc1 评分器官方答案正例校准通过（非产品成绩）；按缓存值评分，不做引擎重算 |
| 4 | `493-18` | 比较 A、F 两列，删除 A:C 中没有出现在 F 列的记录 | 12 / 6 / 12；空跑三例均失败 | `A1:F7`，42 格 | 不需公式重算；逻辑较直接，作为低环境补位 |

**题号和实例不是同一个单位。**`536-37` 是一道题；`tc1`、`tc2`、`tc3` 是这道题的三个不同输入实例。四道候选题共 12 个实例。若五款产品都完成全部实例，最多是 60 个“产品 × 实例”结果；这不是 60 道不同题。

## 536-37 tc1：流程试跑，不代表整题完成

仓库中已有 DSH 和 Codex 各一次容器运行，输入与提示词相同，均引用通过的容器隔离预检。DSH 的 case 文件曾因 ACL 不允许 Runner 用户读取而遇到 EPERM；只为该实例 case 目录及 `case.json`、`prompt.md` 增加了读取/遍历权限，随后完成运行并再次核验 `boundary_holds`。没有放宽父目录权限。

| 产品 | run_id | 运行与评分范围 | 官方单例结果 | 主要差异 |
|---|---|---|---|---|
| DSH | `2026-12-06T025753-239Z-spreadsheetbench-536-37-tc1-dsh-container-9e4ce435` | 容器完成，产物已回收；记录 scope 为 `single_test_case_smoke` | failed；`benchmark_score` 为 null | 504 格中 3 格不匹配：`AB13`、`AB19`、`AB20`。答案值前有空格（` TO, VR`），产物没有（`TO, VR`） |
| Codex | `2026-12-06T025740-889Z-spreadsheetbench-536-37-tc1-codex-container-6adc3510` | 容器完成，产物已回收；记录 scope 为单实例结果 | failed；`benchmark_score` 为 null | 同为 `AB13`、`AB19`、`AB20` 三格空格差异 |

两份记录分别为 [DSH run](../runs/自动化/2026-12-06T025753-239Z-spreadsheetbench-536-37-tc1-dsh-container-9e4ce435/run.json)、[DSH 评分](../runs/review/dsh-spreadsheetbench-admission-2026-12-06/536-37-tc1-verify/score.json)、[DSH 逐格诊断](../runs/review/dsh-spreadsheetbench-admission-2026-12-06/536-37-tc1-diagnostic.json)，以及 [Codex run](../runs/自动化/2026-12-06T025740-889Z-spreadsheetbench-536-37-tc1-codex-container-6adc3510/run.json)、[Codex 官方评分与诊断](../runs/review/codex-536-37-tc1-2026-12-06-official-score/official-score.json)。

这两次运行说明 DSH 和 Codex 的容器路径、产物回收与单例评分已经实际走通，也观察到同一实例上的空格差异；它们**不等于完成 `536-37` 的三实例评测**。此处先保留为流程试跑和单实例观察，不登记任务级 soft/hard 分，也不自动并入后续任务级聚合。是否复用这两个 tc1 产物，应在正式批次口径确定时明确记录。

过程证据仍有边界：DSH 的 39 组工具事件已归档，但 bash 命令数值退出码未知，提示词确认状态未知；Codex 保存了 94 个可见 CLI 事件（其中 32 次命令执行有回执），但没有内部模型轨迹，服务端实际模型身份未知。两者的分数都只是固定官方比较器对单个实例的结果。

### 凭据暴露及修复状态

Codex 的原始 CLI 日志显示，产品执行 `env | sort` 时读到了注入容器的旧 ChatAnywhere API 密钥，密钥值进入 Codex run 的原始日志。用户表示旧密钥已更换；值不复制到本记录或对话中。脱敏材料与暴露说明位于 `runs/review/codex-536-37-tc1-2026-12-06-official-score/process-review/`。

Codex Runner 已改为由 Docker 内网 API 中继持有新凭据：密钥通过 `docker exec` 的 stdin 交给中继进程，不进入 Codex 容器环境或命令行参数。最新不计分验证 `codex-container-2026-12-06T040529-419Z` 的结论为 `boundary_holds`，模型请求成功，Codex 主进程和命令进程都没有 `CHATANYWHERE_API_KEY` 变量；归档 74 个文件和 Runner 归档扫描均报告 0 命中。中继清理和专用网络清理通过。该验证不是正式题运行；服务端实际模型身份仍未知，且中继上游由应用代码固定、未另设内核级出站防火墙。记录见 [凭据隔离验证摘要](../runs/review/codex-credential-isolation-2026-12-06/validation-summary.json)。旧原始日志应限制访问，不传播未脱敏副本。

已对本次 DSH tc1 的 `stdout.log`、`stderr.log`、`events.jsonl`、`trace.json` 和 `run.json` 做不输出内容的扫描：产品日志中未命中当前密钥或密钥格式；`run.json`/`trace.json` 只记录了变量名。旧密钥是否曾进入该日志仍未知。DSH Runner 当前仍把凭据放进产品可读的 `CHATANYWHERE_API_KEY` 环境变量，需改用安全中继或等效方式。

## 当前状态与边界

- DSH 的四道候选题共 12 个实例已完成 case、prompt 和输入文件读取准备：12/12 可读，输入哈希均与 case 声明一致。536-37 tc1 ACL 沿用先前修复；其余 11 个实例仅对各自的 `case.json`、`prompt.md` 增加 Runner 身份的读取权限。没有修改父目录、输入、答案或评分材料。详见 [DSH case 读取与 44389 校准记录](../runs/review/dsh-spreadsheetbench-admission-2026-12-06/case-access-and-44389-preparation.md)。
- 四个候选任务的官方比较器校准均通过：答案通过、空跑和单格错误失败；44389 按官方缓存值规则校准，没有做电子表格引擎重算。
- 2026-12-06 新批次已完成候选前两题 `536-37`、`188-39` 的 12 次运行：DSH、Codex 各对三实例运行一次；均正常退出、产物已回收，固定官方比较器及任务聚合已完成。结果与证据索引见[前两题批次复核](../runs/review/spreadsheetbench-first-two-task-batch-2026-12-06/README.md)。
- 两款产品在 `536-37` 都是 tc1/tc2/tc3 官方 failed（soft/hard=0/0）。每例 504 格中只有 `AB13`、`AB19`、`AB20` 三格差一个前导空格，其余 501 格匹配；这是精确值评分造成的失败，不能描述成整份表没有完成。另按“文本值去除首尾空格、其余沿用官方比较”的本地参考规则计算，两款均为 3/3（soft/hard=1/1）；该事后诊断仅供理解差异，不代替官方分数，详见[空格放宽参考值](../runs/review/spreadsheetbench-first-two-task-batch-2026-12-06/536-37-whitespace-normalized-reference.json)。
- `188-39` 两款产品官方聚合均为 0/3，但题面要求姓名和 `NA`，工作表标题/答案要求职位和 `N/A`；更关键的是 tc3 输入 Ahmedabad 行对应 Sales Manager，官方答案却要求 Branch Manager 及联系人。tc3 的 `B2:D2` 三格无法从给定输入推出，因此整题撤出能力比较，旧官方分数仅留作机械比较记录，不重跑。核对依据见[批次复核](../runs/review/spreadsheetbench-first-two-task-batch-2026-12-06/README.md)与[准入记录](../runs/review/spreadsheetbench-first-two-task-batch-2026-12-06/188-39-admission.json)。
- 本批 DSH 使用 Runner SHA-256 `142b84a772550b8e451f3ccefcd9489843652aabeae27e0a101f9fae1fef823e` 和匹配预检 `dsh-container-2026-12-06T042857-827Z`；Codex 使用 Runner SHA-256 `a2bfd31f7f5f6022de4175a460793df31b24e3fdbac517132fcdc8c721e896b6` 和匹配预检 `codex-container-2026-12-06T040529-419Z`。DSH 正式 run 的凭据缺失布尔字段有记录逻辑错误，见批次复核说明；不要将字段中的 `false` 解读成密钥泄露。
- 99-24、52292 的隔离后重测是旧结果复核线，不计作这四道候选题的新增成绩。
- WorkBuddy、豆包工作、元宝的金丝雀预检都没有得到产品侧读权限结果：前两者队列任务未被领取，元宝只完成 staging；均为待验证。
- 适配器已能为该 SpreadsheetBench 样本集生成通用单输入 case；选择题目本身不等于五款产品准入，也不等于正式批次完成。

## 本记录采用的区分

1. **选题**：选择题号，如 `536-37`。
2. **实例运行**：运行某题的一个输入，如 `536-37 tc1`。
3. **流程试跑**：检查输入、隔离、产品启动、产物回收和单例评分是否连通；不宣称题目已测完。
4. **任务级结果**：同一题的三个实例均有可采信结果后，才计算该题的 soft/hard 分数。
5. **跨产品比较**：各产品需使用同一题、相同实例、可比运行条件，并达到对应隔离和证据要求；不能把不同条件下的单例分数直接排成名次。

## 2026-12-06 DSH 新题结果

本批 DSH 44389、493-18 各 tc1–tc3 全部运行完成并回收产物。官方比较与聚合：44389 机械结果 0/3（soft 0，hard 0），493-18 2/3（soft 2/3，hard 0）。44389 提示词要求多结果附加说明，官方答案没有该说明；因此官方精确字符串比较失败不能直接作为 DSH 能力失败。493-18 tc2 有 12/42 格不同，tc1、tc3 通过。493-18 输入与答案一致；44389 核心值可从输入得出，但多结果提示词和官方答案字符串格式有口径差异。188-39 保持撤出且未重跑。运行记录、哈希、逐格差异及证据边界见[DSH 批次证据](题目记录/spreadsheetbench-证据补全.md#2026-12-06-dsh-新题批次44389-493-18)。


