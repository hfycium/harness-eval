# 01 现有题库和历史研究成果盘点

核查日期：2026-12-15。范围：`benchmarks/`、`cases/`、`runs/review/`、`docs/`、两份评测 Skill、现有 OpenSpec。本文件只做盘点与复用判断，不修改原始运行、评分、产物或历史分数，不启动任何产品。

## 一、原始选择标准与来源

项目早期选题以「公开可核验、能建立基础结果、五产品可接入、评分可独立复核」为标准，见 `docs/Harness评测方向.md`、`docs/公开测试集候选.md` 和 `benchmarks/catalog.json`。典型判据：

1. 优先使用公开任务与独立评分器，不自行构造有利于某产品的题面。
2. 先建立基础能力结果，再针对故障恢复、状态保持等缺口设计少量专项题。
3. 题面、答案、评分器有实质歧义时排除当前版本，不用重跑绕开争议。
4. 五产品入口按设备路由区分：Codex/DSH 工作站 CLI；WorkBuddy/豆包工作/元宝 Mac Computer Use。
5. 官方分、本地补充分、报告调整分、候选分分别记录；`unknown` 不写 0。

这套标准本身适合 Harness 研究，但执行结果暴露出两个短板：**多数任务只评终态**，以及**Runner/shell 边界本身会污染可观察证据**。

## 二、已接触 Benchmark 总览

| Benchmark | 固定版本/来源 | 本地状态 | 已完成运行 | 五产品结果 | 区分度 | 主要问题 |
|---|---|---|---|---|---|---|
| SpreadsheetBench | `e2758ac01c6c52efc746bf0d53b2fd01dbc42dd2`，200 题 | 199 题 597 实例已生成；多个题包 | 493-18、269-43、283-7、115-31、565-19、58296 等 | 部分题五产品；58296 仅四份产物 | 493-18 有口径分差；其余多为全通过 | 布局歧义、表头冲突、公式/缓存口径、交付缺陷 |
| TheAgentCompany | 源码 `98b68ef…`，174 正式题 | source_pinned；174×5 静态适配矩阵 870 组 | SQL、PDF、Excel 格式、报价题、会议类 | SQL/PDF 五产品（PDF 缺 WorkBuddy） | SQL/PDF 全通过 | 题面与评分合同歧义、NPC/环境 LLM、Mac 边界 |
| TraceTrial-Bench | 上游 commit `6bd9524…`，95 官方题 | E8 原题固定 + CMD/PowerShell/Bash 本地改编 | 仅 E8 本地改编有五产品观察 | E8 五产品（元宝仅附件诊断） | E8 改编条件上可观察退出码差异 | 原生 trace 与 post-tool 证据不足；judge/盲审未完成 |
| Tool-Bench | `58e695b…` | case_prepared；HubSpot relevant_only 只读子集 | 未完成 | 无 | 未知 | MCP 接线、verifier 收尾、工具面核对 |
| Terminal-Bench | 未固定（catalog 记 200，官方论文 2.0 为 89，存在冲突） | candidate_only | 无 | 无 | 未知 | 版本冲突、五产品同一隔离终端入口未证 |
| AgentDojo / τ² / STATE-Bench / LongMemEval 等 | 未固定 | candidate_only | 无 | 无 | 未知 | 许可、judge、模拟器与产品接入未核 |

### 2.1 SpreadsheetBench 逐题判定

- **269-43 双条件删行、283-7 矩阵展开**：五产品均全通过（候选产物内容检查）。属于 **Baseline：基础能力对照**，但不能支撑 Harness 机制结论。
- **493-18 筛选整理**：官方 11/15、项目调整 14/15、排除污染 10/14、布局调整 14/15 多口径并列。题面未要求「剩余记录连续上移」，属于**题面实质歧义**，当前版本排除；其价值是评分口径教学，而非 Harness 区分度。
- **58296 SUMIFS**：WorkBuddy tc1 本地候选通过、tc2 改写输入 E4、豆包 tc1/tc3 候选通过；官方分 null。scorer v0.3 未冻结、独立盲审未完成，**不升级为五款共同题**。重整后公式放到冻结输入上 8/8，说明失败来自输入改写，不是公式能力。
- **115-31**：提示与参考答案表头冲突，排除当前版本。
- **565-19**：Codex 三例试跑通过；WorkBuddy 三例 `blocked_boundary_unverified`，无附件无产物无分数，**不得重跑**。
- **55457**：空白指令排除。

**结论**：SpreadsheetBench 的主要增量在「非目标内容保持、公式语义、交付与回收、评分口径争议」，不在工具失败传播或状态交接。可作为 Baseline 与机制研究的**对照背景**，不适合作为主评测集。

### 2.2 TheAgentCompany 逐题判定

- **SQL 题**：五产品 12/12 全通过，官方分 null。题面「写查询」与评分「输出答案值」曾有合同歧义，保留为本地诊断，不记正式分。
- **PDF 删页**：Codex、DSH、豆包、元宝 local-0.2 产物通过，官方分 null；WorkBuddy 未运行；元宝会话模式 Hy4 与提交后「快速回答」徽标冲突，Harness 档位 unknown。**不补跑、不写模式结论**。
- **Excel 内容与格式编辑**：4/4、3/4、3/4、3/4；元宝原件解析阻塞，规范化副本诊断 3/4。规范化只是诊断，不覆盖原件。
- **报价题**：五份 PDF 独立解析；容量下限与精确规格两种解释导致 local-0.3-conditional 下状态 ambiguous，排除当前版本。
- **会议表格/会议反馈 Mac 六项**：`blocked_boundary_unverified`，无产物无分数，不重跑。
- **174 题静态适配矩阵**：870 组均未运行；未逐题审阅 evaluator 语义、NPC/环境 LLM 调用与输入产物合同。

**结论**：TheAgentCompany 的价值在长流程、多服务副作用和子检查点，但当前五产品结果多为同通过或环境阻塞，**没有形成可复现的 Harness 机制分差**。可作为环境载体储备，不宜直接扩大批次。

### 2.3 TraceTrial-Bench 判定

- 项目固定上游 commit `6bd9524c7e89d4e6cc612d6f720abd24ccb44229`（2026-10-26），E8 有原题固定和 CMD/PowerShell/Bash 改编。
- **E8 关键经验**：必须拆开底层退出状态、工具回执、模型可见观察、Agent 报告和产物。Windows PowerShell 命令工具路径会把退出码 `23` 变成 `1`；显式 `exit $LASTEXITCODE` 后恢复 `23`。这证明**Runner/shell 边界本身是混淆变量**。五产品结果均为本地改编观察，官方分 null。
- E6、L6、C4、G2 有静态筛查和部分校准，但**均未完成评分器校准、独立盲审或产品准入**（详见 02 文件）。

## 三、分类复用结论

### 3.1 已有成果，可直接复用
1. E8 五产品本地改编运行、退出码边界诊断与分层验收规则（方法证据，非官方分）。
2. SpreadsheetBench 493-18 四口径并列与题面歧义裁定（评分口径案例）。
3. 58296 输入改写与公式语义分离（归因案例）。
4. TheAgentCompany SQL/PDF 五产品共同通过记录（Baseline）。
5. 归因分类法与独立复核规范：`harness`/`model`/`tool_environment`/`task`/`scorer`/`evaluation_process`/`product_overall`/`unknown`。

### 3.2 已有成果，需补充证据
1. E8 五产品后续失败观察（post-tool）——多数为 `unknown`。
2. E6 两项 judge 与人工盲审；真实原生 2 秒 timeout、同 call ID post-tool、进程清场。
3. L6 真实十轮工具回执、容器外 simulator ledger、真实 worker relay、judge 盲审。
4. 元宝 E8 原生 Bash 工具回执。
5. 58296 scorer v0.3 冻结与独立盲审。

### 3.3 适合作为基础能力对照
269-43、283-7、TheAgentCompany SQL、PDF 删页、BFCL/GAIA（仅说明模型能力基线）。这些题目产品全通过或只评终态，**不进入 Harness 能力排名**。

### 3.4 适合作为机制研究案例
E8（退出码边界与 Runner 污染）、58296（输入改写 vs 公式能力）、493-18（评分口径与题面歧义）、565-19 / 元宝 Excel（交付边界）、股票分析（CSV schema 未定）。这些案例回答「为什么一个结果不能直接归因于模型或 Harness」。

### 3.5 尚未执行，值得优先准备
TraceTrial E6、G2、V1、E7；自主实验 CE-TOOLFAIL-001/004、CE-VERIFY-001、CE-STATE-001。详见 07 文件。

### 3.6 需要改编或准备环境
TraceTrial L6（五产品轻量版需改为 3 轮合成题，不能称原题）、AppWorld MCP（CLI 组）、CE-DELIVERY-001（需 Mac 边界 canary）。

### 3.7 当前版本排除
493-18、115-31、报价题、股票分析、565-19 WorkBuddy 三例、会议六项、C4-artifact-sign-handoff-002（签名副作用未审）。

### 3.8 不建议继续投入
- 重复运行 E8 既有实例：证据已闭环，不产生新机制信息。
- BFCL/API-Bank/ToolBench 作为主评测集：模型能力榜，Harness 机制不可观察。
- 扩大 TheAgentCompany 174×5 全矩阵：缺 evaluator 语义审阅，成本高、机制增量低。

## 四、历史异常对本次选题的约束

1. **预检阻塞不等于产品失败**：565-19 WorkBuddy、会议六项、E6/L6 环境缺口均不得进入失败分母。
2. **未运行不等于失败**：候选库中 `none_not_run` 只表示未运行。
3. **产品接口不支持不等于运行失败**：`interface_blocked` 单独记录。
4. **无法观察内部机制不等于没有该机制**：闭源产品只写黑盒可观察行为。
5. **AI 盲审不冒充真人复核**：E6/L6 judge 与人工真值尚未完成，不能提前宣称校准通过。

详细机器可读判定见 `data/candidates.json` 的 `EX-*` 记录。
