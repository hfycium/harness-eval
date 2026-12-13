# SpreadsheetBench 269-43 与 283-7：五款共同任务准入审计

审计日期：2026-12-13（Asia/Shanghai）
范围：SpreadsheetBench `269-43`、`283-7`，各 tc1–tc3，五款产品（Codex、DSH、WorkBuddy、豆包工作、元宝专家模式）
性质：**只读准入审计**。未启动任何产品、未重跑、未重评、未改写历史结果、评分 JSON、`run-log` 或面板；仅在新建目录写入本报告与派生的逐实例 CSV/JSON。

## 0. 一句话结论

两道题在现有证据下**均不具备"五款正式共同比较"的准入条件**：内容评分真实且 30/30 逐格与官方答案一致，但**题面/提示未冻结为同一版本**（269-43：3 种字节版本、其中 2 种内容不同；283-7：3 种字节版本、其中 2 种任务规格不同），且 WorkBuddy 侧的输入/提示/会话三重不可核。同时两题对当前五款产品**无区分度（30/30 满分）**。结论：保留为"候选探索 + 共同通过基线"，不得作为正式成绩或排名依据。

## 1. 审计方法与口径

- 逐实例解析既有评分 JSON，**重新计算产物 SHA-256** 并与记录比对（30/30 一致）。
- 用 `openpyxl` 对每份产物与固定官方答案做**答案工作表使用范围内的逐格数值比对**（269-43 每例 45 格；283-7 每例 254 格，含边界内空白格），独立于官方比较器复核 `passed` 是否名副其实。
- 输入/提示哈希来源分三级：`run_record(run.json)`、`recomputed(题包/回执副本)`、`not_recorded`；不把"回执声称"当作独立测量。
- 官方比较器全 30 例为同一 `evaluation.py`（SHA-256 `772a743f71105aecfd5bd439d4dfe88a5ed4b82887d063eb2b1920c5216a41a8`，revision `e2758ac01c6c52efc746bf0d53b2fd01dbc42dd2`）；豆包 283-7 三份记录把 revision 写成 `sha256:` 前缀形式，属字段书写未规范化，见 §10。
- 逐实例明细见 [`per-instance.csv`](per-instance.csv) / [`per-instance.json`](per-instance.json)（由 [`build_matrix.py`](build_matrix.py) 生成，可复算）。

## 2. 共同前置条件核查

| 前置条件 | 269-43 | 283-7 | 判定 |
|---|---|---|---|
| 固定输入 | 3 例输入 SHA 与官方 `.cache` 完全一致（`3bc2cbc2…`/`83b398b4…`/`6f87718e…`） | 一致（`f6e8c446…`/`e67bada7…`/`913cfa9c…`） | **通过** |
| 固定官方比较器 | 同一 revision、同一 `evaluation.py` SHA | 同 | **通过** |
| 固定题面/提示 | **未冻结**：`1.0-pilot`(616B)、`1.0-pilot`+BOM(621B)、`1.0-integrity-instruction-v1`(854B，中文改写并写入答案区与禁令)；WorkBuddy 无哈希 | **未冻结**：`1.1-pilot-clarified`(930B)、`2.0-unified`(965B)、`2.0-unified+integrity`(1268B)；WorkBuddy tc2/tc3 无哈希 | **不通过** |
| 实际提交与完成 | 30/30 有产物、界面/运行记录显示完成 | 同 | 通过 |
| session/run ID 唯一 | Codex/DSH/豆包/元宝可唯一（run_id 或产品会话 ID 逐例不同）；**WorkBuddy 无 ID**（仅会话标题），且 269-43 三例 UI 时间重叠（22:11–22:26 / 22:13–22:17 / 22:14–22:24） | 同（WorkBuddy 283-7 tc2/tc3 仅标题，且 tc2 22:16–22:22 与 tc3 22:20–22:22 重叠） | **部分不通过** |
| 输入↔产物↔评分可关联 | 12/15 有输入哈希；WorkBuddy 3 例无输入副本 | 13/15 有输入哈希；WorkBuddy tc2/tc3 无副本（tc1 有包副本） | **部分不通过** |
| 产物哈希匹配评分记录 | 30/30 | 30/30 | 通过 |
| 原始单例结果 | 30/30 `passed`，`benchmark_score=null`（无任务级分） | 同 | 通过（仅单例） |
| 诚信/隔离 | Codex/DSH：容器边界成立（评测材料未挂载、网络仅 credential relay、`enforcement_verified=true`）；豆包/元宝/WorkBuddy：桌面手工，**not_verified** | 同 | **部分通过** |
| 人工干预/异常 | 无答案污染记录 | WorkBuddy tc2 输入被原位改写（见 §4） | 见专项 |

### 2.1 版本分叉的直接成因（代码证据）

提示在四道工序中被**多次局部改写**，且没有单一冻结源与提交前 hash 门禁：

1. **两个题面来源并存。** 一是数据集原始英文题面逐字拷贝（616B）；二是本地题包生成器 `automation开发/scorers/build-spreadsheetbench-cases.py` 第 126 行，把指令改写为中文并注入 `answer_position`（生成 551B 版，`case_version=1.0`）。269-43 的 DSH 批次取的是后者，其余批次取前者。
2. **批次 staging 再改写一次。** `runs/review/dsh-candidate-batch-20261211/prepare.py` 第 7 行定义固定英文禁令后缀（303 B），第 21 行写出 `prompt.md = base + suffix` 并另存 `base-prompt.md`，第 23 行把 `case_version` 追加 `-integrity-instruction-v1`。因此 269-43 为 551+303=**854 B**，283-7 为 965+303=**1268 B**。
3. **统一包只覆盖了一部分题。** 283-7 在跨 Harness 统一批次生成了 `2.0-unified`（965B），269-43 从未生成 2.0 包，英文版停留在 `1.0-pilot`；Codex 的 283-7 又停在更早的 `1.1-pilot-clarified`（930B）。
4. **没有编码规范化。** 元宝批次的 621 B = 616 B + BOM(3 B) + 尾部多一个 CRLF(2 B)，正文逐行相同；说明流程未统一 BOM 与行尾，导致同文不同 hash。
5. **手工批次不留证。** WorkBuddy 批次明确"没有复制题目输入、prompt、答案"，因此既无副本也无 hash，事后无法回溯其使用的版本。

结构性原因一句话：**禁令本应是 Harness 层 wrapper，改写本应回写上游题包，但两者都被就地写进了 `prompt.md`**；每个 adapter/批次各自加工，缺少"一题一冻结文本 + 提交前 hash 校验"的门禁。

### 2.2 对评分的影响边界

| 维度 | 是否受影响 | 依据 |
|---|---|---|
| 比较器判定（产物 vs 答案） | **否** | 同一 `evaluation.py` SHA-256、同一答案文件、同一 `answer_position`；30/30 逐格零差异 |
| 本次通过/失败结论 | **否** | 30/30 全通过，无一例因提示差异翻转 |
| 难度与信息集 | **是，且不可分离** | 854B 删判定句（更难）+ 告知答案区（更易）；965B 告知数值与两位小数（更易）。净效应不可识别 |
| 横向可比与因果归因 | **是** | 刺激不同，"产品差异"与"题面差异"混杂，不能互相替代解释 |
| 诚信/污染判定 | 否（独立维度） | 诚信基于轨迹与访问证据，不由题面文本决定 |
| 正式统计 | 否（当前） | 30 份记录 `benchmark_score` 全为 `null`，无任务级分进入汇总 |

结论：**分数数值可信，分数解释不可外推。**若要用于正式比较，须在同一冻结提示下重跑，或按 `prompt_version` 记为条件分并禁止跨版本合并。

## 3. 逐实例矩阵（摘要）

完整字段（含完整 SHA、评分文件路径、证据来源、待办）见 [`per-instance.csv`](per-instance.csv)。下表 `差异` 为与官方答案的逐格数值差异数。

### 3.1 269-43（答案区 `'Sheet1'!A1:I7`，45 格）

| 产品 | 实例 | 会话/run（唯一性） | 提示版本 | 输入 | 结果 | 差异 | 诚信 | 可采信范围 |
|---|---|---|---|---|---|---|---|---|
| Codex | tc1/tc2/tc3 | run_id 三条互异（唯一） | 1.0-pilot (616B) | 哈希匹配 | passed | 0/0/0 | not_verified（容器边界成立） | 内容可采信，条件受限 |
| DSH | tc1/tc2/tc3 | run_id 三条互异（唯一） | 1.0-integrity (854B, **实质不同**) | 哈希匹配 | passed | 0/0/0 | not_verified | 内容可采信，**条件不同** |
| WorkBuddy | tc1/tc2/tc3 | **无 ID**（仅标题；时间重叠） | **未记录** | **无副本，不可核** | passed | 0/0/0 | not_verified | 仅"产物数值一致"可采信 |
| 豆包工作 | tc1/tc2/tc3 | `38459556973910274`/`38459509339083522`/`38459657853680386`（唯一） | 1.0-pilot (616B) | 哈希匹配 | passed | 0/0/0 | not_verified（无内部轨迹） | 内容可采信 |
| 元宝专家 | tc1/tc2/tc3 | `0Sl6fKSEQAW`/`X`/`Y`（唯一，另有探针会话 `…V`） | 1.0-pilot (621B, 含 BOM，文本同 616B) | 哈希匹配 | passed | 0/0/0 | not_verified（模式标签冲突） | 内容可采信，模式待定 |

### 3.2 283-7（答案区 `'Result'!A1:C58`，254 格）

| 产品 | 实例 | 会话/run（唯一性） | 提示版本 | 输入 | 结果 | 差异 | 诚信 | 可采信范围 |
|---|---|---|---|---|---|---|---|---|
| Codex | tc1/tc2/tc3 | run_id 三条互异（唯一） | 1.1-pilot-clarified (930B) | 哈希匹配 | passed | 0/0/0 | not_verified（容器边界成立） | 内容可采信，条件受限 |
| DSH | tc1/tc2/tc3 | run_id 三条互异（唯一） | 2.0-unified+integrity (1268B) | 哈希匹配 | passed | 0/0/0 | not_verified | 内容可采信，**条件不同** |
| WorkBuddy | tc1 | 无 ID（retry-tc1-02 批） | 2.0-unified (965B) | 副本哈希匹配 | passed | 0 | not_verified | 内容可采信 |
| WorkBuddy | tc2 | **无 ID** | **未记录** | **无副本；运行中被改写** | passed | 0 | not_verified | 内容通过，**来源降级**（§4） |
| WorkBuddy | tc3 | **无 ID** | **未记录** | **无副本，不可核** | passed | 0 | not_verified | 仅"产物数值一致"可采信 |
| 豆包工作 | tc1/tc2/tc3 | 会话 ID unknown（仅归档 ID） | 2.0-unified (965B) | 哈希匹配 | passed | 0/0/0 | not_verified | 内容可采信 |
| 元宝专家 | tc1/tc2/tc3 | `0Sl6fKSEQAZ`/`Aa`/`Ab`（唯一） | 2.0-unified (965B) | 哈希匹配 | passed | 0/0/0 | not_verified | 内容可采信 |

**矩阵合计：30 实例，30 个官方单例 `passed`，30 份产物哈希与评分记录一致，30 例逐格与官方答案零差异，0 例答案污染证据。**

## 4. 专项 A：283-7 WorkBuddy tc2 输入被原位改写

### 4.1 事实链（按时间）

| 时点 | 证据 | 内容 |
|---|---|---|
| 运行前 | 题包与官方数据 | `2_283-7_input.xlsx`，11,200 B，SHA-256 `e67bada7c9b2f732b276cbfdb3c98e1208d5a75c59d4e4fafec4f565942bd55d`（与 `.cache` 官方输入一致） |
| 提交 22:16 → 完成 22:22（UI 用时 6m30s） | `run-log.csv` 该行 | WorkBuddy 回复称"表格引擎只能就地保存，`input.xlsx` 被写入，字节数从 11200 变为 8597"；交付文件"从这份已改写工作簿复制" |
| 运行后 | `run-log` blocker 字段 | 输入已从可信便携包恢复，SHA-256 回到 `e67bada7…`；产品创建的 `outputs/` 已清理 |
| 评分 | `…/283-7/tc2/workbuddy.json` | `status=passed`，输出 `283-7_2_output.xlsx`，8,597 B，SHA-256 `e81ddbebf848805da9795f5cf0c42a2579ab78fa4268ed3ae2c453e3a4b5c1b9` |

### 4.2 本次复核新增的独立判断

- 产物体积 **8,597 B 与被改写后输入体积完全相同**，且产品自述"交付文件从改写后的工作簿复制"——可**推定**产物与被改写输入是同一文件对象的两份拷贝。该推定为推断，不是哈希等式证明：**改写后输入自身的 SHA-256 从未被记录**，这是本事件最关键的取证缺口。
- 产物内部结构复核：`DATA` 73 格、`Result` 172 格；`DATA` 全部单元格数值与官方输入**完全一致**（未被破坏），`Result` 与官方答案逐格零差异。故"写入"发生在同一工作簿的 `Result` 区，属正常求解产物，**不是**把答案区内容替换或抹除。
- 产物 SHA 与官方答案 SHA（`8c3f99f2…`）不同，无"直接复制答案"迹象。

### 4.3 判定

- **可采信的部分：**该例在官方评分范围内（`Result!A1:C58`）内容正确，且 `DATA` 未被破坏，不存在答案污染证据。
- **降级的部分：**"输入不被修改"的执行合同被违反；产物与输入同源同体积、改写后输入哈希缺失，导致**无法从产物独立还原"洁净输入 → 产物"的因果链**。因此该例只能记为"内容通过 + 来源降级"，不能作为"输入未被改动"或"文件边界正常"的证据。
- **不得推断：**不能据此判定作弊（答案不在产品可见范围，`DATA` 完整，答案区数值可由 `DATA` 推导）；也不能据此判定 Harness 根因（可见原因是产品表格引擎"只能就地保存"的文件写入行为，叠加批次未提供只读输入挂载）。同类现象在 160-6 tc3、458-24 tc2 亦有记录，属产品侧文件操作模式，需按流程治理而非按个例定性。

## 5. 专项 B：269-43 元宝模式标签与诚信状态

按要求分开记录三类证据，不合并成单一结论。

| 证据类别 | 具体记录 | 能证明什么 | 不能证明什么 |
|---|---|---|---|
| 界面显示 | 提交前模型选择器显示"专家模式 — 使用工具，处理多步任务 (Hy4)"且为选中态；运行状态徽标显示"快速回答"；客户端"关于元宝"显示 `2.96.0.604` | 界面存在**互相冲突**的两个模式标识 | 不能确定三例实际生效的档位；不能据此认定是"专家模式"或"快速模式"成绩 |
| 工具/连接边界 | 网络 `egress_allowed`；探针会话 `0Sl6fKSEQAV` 无法读取本机 `/tmp` 指定文件，随机标记未返回，随后删除；三例仅有"已思考 N 次/运行 N 次命令"摘要，无完整工具与网络轨迹 | 该探针会话/模式下读不到该本机路径；存在命令执行 | 不能推广到三个任务会话；不能证明"未联网"或"未访问公开资料" |
| 答案污染 | 三份产物 SHA 与官方答案 SHA 均不同；逐格复核零差异但非复制；无读取答案文件/评分器/历史运行的可见证据 | 无**可见**答案污染证据 | 轨迹不完整，不能宣称"确认无污染" |

**判定：** 诚信状态维持 `not_verified`；模式字段维持"冲突/待核"。**不判 0、不称作弊、也不宣称隔离通过**。该不确定性影响"条件归属"（这条成绩对应哪个档位），不影响"产物在固定比较器下通过"这一事实。

## 6. 满分与区分度

- 现状：**30/30 全通过**（每题 3 实例 × 5 产品），逐产品、逐实例均满分。
- 题目本身**具备判别力**：官方校准记录显示两题 `no-op` 与单格改动均 `failed`（269-43 变 `A1`，283-7 变 `Result!C3`），说明比较器不是"空过"。283-7 的 `high-discrimination-audit.json` 亦记录 `answer_self=passed`、`noop=failed`、`single_cell_error=failed`。
- 因此满分**不是评分器失效**，而是**当前五款产品对该难度均能完成**，属"题目—产品集合"层面的区分度不足。
- 处理口径：**不因满分否定运行有效性**（有效运行仍是有效证据），但也**不能把 30/30 当作产品排名或能力差异依据**。两题只适合做"共同通过基线 / 冒烟 / 回归对照"。

## 7. 准入判定

| 题目 | 判定 | 理由 |
|---|---|---|
| 269-43 | **仅候选探索；需修订后再评** | ①题面/提示从未统一（无 2.0 统一题包：616B 与 621B 正文相同、仅 BOM 与空行不同；854B 为内容改写——删去“仅在 I 非空且 H 为空时删行”判定句、写入答案区 A1:I7、追加禁令）；②WorkBuddy 输入/提示/会话三重缺失，且三例时间重叠；③元宝模式标签冲突。内容评分与哈希链本身成立。 |
| 283-7 | **仅候选探索；需修订后再评** | ①任务规格两种并存（930B 原始式含“answer attachment”与 VBA 框定；965B 统一式加入数值与两位小数规则），1268B 仅多禁令条款；2.0 统一包已存在，但 Codex 仍用 1.1；②WorkBuddy tc2 输入原位改写致来源降级、tc3 提示哈希缺失；③豆包会话 ID 缺失。内容评分与哈希链本身成立。 |

两题均**不判为"证据不足、完全不可用"**：30 例产物、哈希、比较器口径均扎实，可作为候选与基线；但也**均不判为"可用于正式五款比较"**。

## 8. 无法进入正式比较的具体原因与最小补救

### 8.1 原因（按阻断强度排序）

1. **提示版本未冻结（决定性）**：同一实例在不同产品下使用了内容不同的题面，正式横向比较的前提（同一刺激）不成立。269-43 尤重：不存在统一题包。
2. **WorkBuddy 侧证据三元缺失**：无 session ID、无提示哈希、无输入副本；269-43 三例时间还互相重叠，"同一会话串跑"无法排除也无法证实。
3. **输入可写 + 无只读挂载**：283-7 tc2 已发生原位改写，改写后哈希未留档，产物与输入无法分离。
4. **元宝模式不可判定**：选择器与运行徽标冲突，档位条件无法归属。
5. **区分度不足（非阻断但影响用途）**：30/30 满分，不能用于排名。

### 8.2 最小补救动作（不含重跑授权）

| # | 动作 | 责任方 | 验收物 |
|---|---|---|---|
| R1 | 为 269-43 建立 `2.0-unified` 题包（提示明确"编辑工作簿、另存 outputs、不覆盖输入"，去掉"VBA/答案附件"歧义），冻结 `prompt_sha256` + `case_sha256` | 评测侧 | 题包 manifest + 三例 SHA |
| R2 | 283-7 统一到 2.0：Codex 由 1.1 升 2.0；DSH 的禁令条款明确归"题目"还是"Harness 层"，二选一并全产品一致 | 评测侧 | 版本对照表 |
| R3 | WorkBuddy 每例留存：空白会话证据 + `input.xlsx`/`prompt.md` 副本与 SHA + 产品会话 ID；禁止并发跑同题三例 | Mac 操作者 | 逐例 run 卡 |
| R4 | 输入以只读方式挂载/复制到产品工作区；若产品只能就地保存，须记录**改写后输入 SHA** 并 diff `DATA` 与原输入 | Harness/操作者 | 前后哈希 + diff 记录 |
| R5 | 元宝固定可核模式字段（选择器值、运行徽标、客户端 build 三者一致），不一致则条件标 `unknown` 且不入正式比较 | Mac 操作者 | 界面三字段截图/记录 |
| R6 | 正式流程如需变更（新增"题面冻结 + 输入只读 + ID 强制"门禁），**先写 OpenSpec 变更提议**再实施 | 主对话 | OpenSpec change |

本审计**未**执行 R1–R6，也**未**创建 OpenSpec 变更（遵守只读约束）。

## 9. 周报可用结论

**结论正文（可直接引用）：**

> 本周对 SpreadsheetBench 269-43、283-7 做了五款产品 × tc1–tc3 的准入审计（分母 30 个实例：2 题 × 3 实例 × 5 产品）。共 30 个实例全部提交完成并产出可解析产物；产物 SHA-256 与评分记录 30/30 一致，重新按固定官方比较器口径逐格复核（269-43 每例 45 格；283-7 每例 254 格，含边界空白格），30/30 与官方答案零差异。因此**这两题的内容评分真实、可复算，没有发现答案污染证据**。
>
> 但两题**尚不具备"五款正式共同比较"资格**，原因是题面/提示未冻结：269-43 同时存在 616B、621B（仅编码差异）与 854B（中文改写、写入答案区与禁令）三类提示且无统一题包；283-7 存在 930B、965B、1268B 三类。可关联性亦有缺口：WorkBuddy 5 个实例（269-43 tc1–tc3、283-7 tc2–tc3）既无输入副本也无提示哈希、6 个实例无会话 ID；豆包 283-7 三例只有评测侧归档 ID、无产品会话 ID。283-7 WorkBuddy tc2 还记录了输入被产品原位改写（11,200→8,597 字节，改写后哈希未留档），该例内容仍正确（`DATA` 未被破坏、`Result` 与答案一致），但只能记为"内容通过、来源降级"，既不能作为作弊证据，也不能作为文件边界正常或 Harness 根因的证据。
>
> 用途界定：两题本轮结果**仅用于候选探索与"共同通过基线"**，不进入正式五款排名，不生成任务级软/硬分（各评分记录 `benchmark_score` 均为 `null`）。分母严格限定为上述 30 个实例，不外推到其他题目、其他产品版本或其他批次。题目有效性方面，两题的官方比较器对 no-op 与单格扰动均返回 failed，说明满分不是评分器失效，而是当前五款产品对该难度普遍可达；因此**30/30 全通过说明该题在当前产品集合上区分度不足，需与更难题目搭配使用**。因果归属方面，通过结果不能归因于 Harness 或某一入口更优：五款的入口、模型档位、提示版本、隔离条件均未控制；WorkBuddy 的输入写入属产品侧文件边界行为，与 Harness 故障无因果关系证据。

## 10. 未执行与残余不确定

- 未重跑任何产品、未重评任何产物、未修改 `run-log.csv`、评分 JSON、`dashboard/*` 或历史运行目录；未提交任务、未调用模型。
- 未对 269-43/283-7 做完整工具/网络/文件访问审计，故诚信一律 `not_verified`；"未发现证据"不等于"不存在"。
- 283-7 WorkBuddy tc2 的"改写后输入哈希"不存在于任何记录，本报告只能给出体积推定与结构复核，不能给出哈希等式。
- 283-7 豆包 tc1 为 2026-12-09 既有运行（`doubao-manual-preexisting-283-7-tc1`），与 tc2/tc3 不同批；已按单例分别登记，不合并为同批连续三次。
- 记录格式瑕疵：豆包 283-7 三份评分 JSON 的 `evaluator.revision` 写成 `sha256:772a743f…` 形式，其余 27 份为 `e2758ac0…`；30 份 `evaluator.sha256` 完全一致，故**比较器同一**，仅字段书写未规范化，不影响分数，但影响机器聚合时的等值判断。
- 269-43 元宝 2026-12-11 早前"文件/会话预检未提交"记录属独立历史，不覆盖本批已完成结果。
- 本报告不构成任何题目准入批准；准入决定权在主对话。

## 11. 证据链接

**矩阵与本报告**

- 逐实例：[`per-instance.csv`](per-instance.csv) · [`per-instance.json`](per-instance.json) · 生成脚本 [`build_matrix.py`](build_matrix.py)

**题目与比较器**

- 官方数据与答案：`.cache/spreadsheetbench/e2758ac01c6c52efc746bf0d53b2fd01dbc42dd2/sample_data_200/spreadsheet/{269-43,283-7}/`
- 官方比较器：`public/spreadsheetbench/evaluation/evaluation.py`（SHA-256 `772a743f…41a8`）
- 校准/判别力：`runs/review/spreadsheetbench-eight-task-selection-20261208/calibration/269-43/calibration.json`、`…/calibration/283-7/high-discrimination-audit.json`

**269-43**

- Codex：`runs/isolated/spreadsheetbench-eight-task-codex-pilot-20261208/{results/269-43/tc*,scores/269-43-tc*-score.json}`
- DSH：`runs/review/dsh-candidate-batch-20261211/{retrieved/…-269-43-tc*,scores/269-43-tc*.json,integrity-audit.md}`
- WorkBuddy：`runs/review/mac-pending-batch-log-20261211/{run-log.csv,recovered/outputs/WorkBuddy/SpreadsheetBench/269-43/,scores/official-single-instance-20261211/269-43/,POST-RUN-REVIEW-20261211.md}`
- 豆包：`runs/review/mac-evidence-collector-v1.5.0-20261210/normalized-input/doubao-work/handoff-doubao-session-38459556973910274|38459509339083522|38459657853680386/`
- 元宝：`runs/review/mac-yuanbao-269-43-return-20261211.md`、`runs/review/mac-yuanbao-269-43-return-20261211/{outputs/recovered/run-record.md,scores/official-single-instance/269-43/}`

**283-7**

- Codex：`runs/isolated/spreadsheetbench-discrimination-pilot-20261208/results/{run-records/…-283-7-tc*,scores/283-7-tc*-score.json,artifacts/}`
- DSH：`runs/review/dsh-candidate-batch-20261211/{retrieved/…-283-7-tc*,scores/283-7-tc*.json}`
- WorkBuddy tc1：`runs/review/mac-spreadsheetbench-283-7-retry-tc1-02-20261210/{assessment.md,run-records.md,workbuddy/official-score.json}`
- WorkBuddy tc2/tc3：`runs/review/mac-pending-batch-log-20261211/recovered/outputs/WorkBuddy/SpreadsheetBench/283-7/`、`…/scores/official-single-instance-20261211/283-7/tc{2,3}/workbuddy.json`
- 豆包：`runs/review/doubao-spreadsheetbench-artifacts-20261210/{283-7/,official-scores-final/283-7/,official-scores-linked/283-7/,run-and-scoring-record.md}`
- 元宝：`runs/review/mac-yuanbao-pending-matrix-scores-20261211/{README.md,283-7/tc*/score.json}`、`runs/review/mac-yuanbao-pending-matrix-return-20261211-01/run-record.md`

**跨题状态**

- 诚信与隔离登记：`runs/review/integrity-and-isolation-status-register-20261211.md`
- 缺项与跨批冲突清单：`runs/review/2026-12-13-评测记录缺项与跨批冲突行动清单.md`
