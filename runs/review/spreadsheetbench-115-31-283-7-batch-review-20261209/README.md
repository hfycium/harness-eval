# SpreadsheetBench 115-31 / 283-7 批次与准入复核

复核日期：2026-12-09。范围：检查已准备的两题、各三实例题包和五个 Harness 的试跑前置条件；本次没有提交产品任务或触发模型请求。

## 题包核对

题包位于 `runs/isolated/spreadsheetbench-cross-harness-unified-prep-20261209/cases/`，固定数据 revision 为 `e2758ac01c6c52efc746bf0d53b2fd01dbc42dd2`，准备记录声明官方 evaluator SHA-256 为 `772a743f71105aecfd5bd439d4dfe88a5ed4b82887d063eb2b1920c5216a41a8`。

- `115-31` tc1–tc3、`283-7` tc1–tc3 共六份输入均存在且非空；逐份重算 SHA-256 与各自 `case.json.source_input_sha256` 一致。
- 每题三份提示除实例输出文件名外一致；提示中输出名与 `expected_artifacts` 一致。输出目录与输入名逐实例隔离。
- 六份 case 均指向同一固定数据 revision、对应评分区域及 evaluator-only 评分状态。case 目录只含 `case.json`、`prompt.md`、`input.xlsx`；未发现答案文件或答案内容。`answer_position` 是评分区域位置元数据，不是答案。
- 评分区域：115-31 为 `'CS'!B1:B8,'S'!B1:B8`；283-7 为 `'Result'!A1:C58`。

题包完整性复核通过。115-31 按选题记录作为基础操作对照，不应把简单题通过率解读成稳定区分能力。283-7 是 8×7 到 56 行的矩阵展开题；既有 Codex 3/3 和空跑/单格错误校准属于候选试跑与评分校准，不是五产品成绩。官方比较器按两位小数比较。

## 产品入口状态

| 产品入口 | 当前证据 | 本次复核结论 |
|---|---|---|
| Codex | 旧题包 Codex 单例试跑已完成；新统一 case 版本未在目标工作站逐例隔离预检 | 待目标环境对六个新 case 做无模型调用预检 |
| DSH | 有既有容器入口；新统一 case 版本未在目标工作站逐例隔离预检 | 待目标环境对六个新 case 做无模型调用预检 |
| 豆包工作 | 合成 CSV 上传/回收预检记录为通过；`Mac-Codex-豆包元宝-283-7执行单-20261209.md` 记载 283-7 tc1 已由用户运行并回收，而 `2026-12-09-mac-manual-preflight-handoff.md` 记载尚未提交 283-7 | 运行事实冲突；集中归档内未找到可对应的 tc1 产品产物和评分记录。先对账，不覆盖或重跑 tc1，不把它作为已评分成绩 |
| WorkBuddy | 合成文件附件上传预检未通过；未提交任务、无产品产物 | 阻塞。先修复/重新通过合成文件上传预检，不把它记为题目失败 |
| 元宝专家模式 | 本批 case/prompt/input 哈希不在已审查 Connector 白名单；隔离未验证 | 不满足同条件自动批次准入。若手工探索，须另标探索条件，不混入同批横向成绩 |

上述状态依据 [Mac 产品预检与交接记录](../../automation开发/验收记录/2026-12-09-mac-manual-preflight-handoff.md)、[283-7 执行单](../../automation开发/验收记录/Mac-Codex-豆包元宝-283-7执行单-20261209.md) 和[统一题包说明](../../isolated/spreadsheetbench-cross-harness-unified-prep-20261209/README.md)。

## 结论与下一步

**115-31 和 283-7 的输入/提示/case 包可进入产品准入阶段，但目前不满足五产品共同启动条件。**本次仅复核题包与记录，不执行产品任务。

1. 先对账豆包 283-7 tc1 的会话、产物路径和哈希；在此之前保留冲突状态，不重跑或评分替代物。
2. 在实际运行目标机对 Codex 与 DSH 的六份 case 做环境/隔离预检，并确认请求配置；本地静态检查不等于目标机准入。
3. WorkBuddy 需先恢复附件上传并通过合成文件往返；不能用失败的上传预检启动 benchmark 题。
4. 元宝需审查新 case 哈希及隔离条件，或明确将其作为单独手工探索条件。
5. SpreadsheetBench 批次 task-level 自动评分当前未接通；逐实例保存独立官方评分，按固定官方聚合规则在评测侧汇总。

来源文件：`runs/isolated/spreadsheetbench-cross-harness-unified-prep-20261209/README.md`；实例级输入哈希以六份 `case.json` 和对应 `input.xlsx` 为准。
