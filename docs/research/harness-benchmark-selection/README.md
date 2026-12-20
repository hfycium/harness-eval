# Harness Benchmark 选题研究（Worker3）

任务 ID：W3-BENCHMARK-RESEARCH-01。研究日期：2026-12-15。状态：研究与实验设计完成，**未启动任何被测产品、未提交任务、未调用真实模型 API、未修改原始运行/评分/产物/面板、未提交 Git**。

## 研究摘要与核心结论

1. **已有题库以终态评测为主。** SpreadsheetBench、TheAgentCompany 的多数题五产品全通过或只评产物；其真正增量在题面歧义、评分口径、交付边界与输入改写，适合作为 Baseline 与归因案例，不足以单独支撑 Harness 机制结论。
2. **TraceTrial 官方固定版本为 95 题、7 维度、40 机制节点**，本地 commit `6bd9524c7e89d4e6cc612d6f720abd24ccb44229`；上游 HEAD 另有 1 题不在论文 manifest 内。实测 783 个 Harness 评分项（326 个 rubric）与 556 个 Agent 评分项，说明其价值与成本都在过程证据。
3. **E6/E8/L6/C4/G2 的原描述基本准确但需限定**：E6 要求原生 2 秒 timeout 与同 call ID post-tool；L6 是 10 个 fixed turns 且含撤销型修订；C4 是原生新会话后的一次性事实保真；G2 是 file-vs-exec 双通道一致性，不是一般权限题；E8 已有本地改编证据但退出码受 shell 路径污染。
4. **最关键的既有发现**：E8 的 `23→1` 定位在 Windows PowerShell 命令工具路径，Runner 子进程透传正常。这证明评测链本身是混淆变量，必须在归因中单列。
5. **现成 Benchmark 的可用增量**：AppWorld（MCP + state-based 单测）、WorkArena/++（GUI 企业工作流）、WebArena、Terminal-Bench 2.0 + Harbor、τ-bench、AgentRetry 场景、HSA 单变量干预、CATCH 反事实配对、MCP-Injector 故障源、Judged Useless 终止控制。多数 tool-use/QA benchmark 实为模型能力榜，不进入主集。
6. **建议方案 B**：9 项优先准备（8 道候选实验 + 1 项 E8 既有证据复盘，不重跑），兼顾异常、验证、权限、状态四类机制与实施成本。当前无任何候选题达到 `ready_p0` 准入；P0 只是推荐优先级。

## 文件导航

| 文件 | 内容 |
|---|---|
| `01-existing-inventory.md` | 现有题库、选题标准、运行成果、排除依据与复用分类 |
| `02-tracetrial-analysis.md` | TraceTrial 来源/版本核验、七维度、评分机制、95 题逐题速览、重点题核验与准备状态 |
| `03-benchmark-landscape.md` | 其他 Benchmark 调研与独立筛选结论、前沿方法模块、数据冲突 |
| `04-selection-criteria.md` | 十项评价因素、硬门槛、P0/P1/P2/Baseline/Excluded 与准入状态分离 |
| `05-capability-coverage.md` | 十维度覆盖矩阵、重复测量、覆盖缺口 |
| `06-custom-experiment-design.md` | 12 项自主机制实验设计（通用协议 + P0 详细设计） |
| `07-priority-experiment-plans.md` | 10 道 P0 题的 15 项准备要素、A/B/C/D 四类执行路径 |
| `08-selection-recommendations.md` | 推荐清单、三套方案与需主对话裁决问题 |
| `references.md` | 论文、仓库、项目原始资料与版本引用 |
| `data/candidates.json` | 130 条结构化候选题库 |
| `data/candidates.csv` | 同库表格版 |
| `data/candidate.schema.json` | 字段语义与枚举规范 |
| `data/tracetrial-inventory.csv` | TraceTrial 95 题全量盘点（22 字段） |
| `data/capability-coverage.csv` | 能力与题目映射矩阵（275 行） |
| `tools/validate-candidates.py` | 只读校验脚本（ID、必填、枚举、来源、计数、JSON/CSV 一致） |
| `_working/` | 官方 manifest 快照、抽取/生成脚本、抽取的原始元数据、三份调研原始笔记；不属于交付结论。为避免再分发完整任务材料，未保留上游任务包副本，可用 `git -C .cache/tracetrial-upstream archive 6bd9524 Task \| tar -x -C _working/tracetrial-pinned` 重建只读快照 |

## 复算方式

```bash
cd docs/research/harness-benchmark-selection
python tools/validate-candidates.py
```

当前结果：`PASSED`（130 条候选、95 题 TraceTrial 全覆盖、275 行映射、JSON/CSV 一致）。环境未安装 `jsonschema`，校验器使用内置枚举规则并给出 WARN；其他检查全部执行。

## 边界与限制

- 能力维度为临时标签，不是 Worker2 的正式体系；结论出来后只重映射，不改事实。
- 未运行的题均为 `none_not_run`，不是失败；`interface_blocked` 不等于产品运行失败。
- 闭源产品内部机制不可见，结论限于黑盒可观察行为。
- 实际模型身份未确认，不宣称同模型对照条件成立。
- 上游许可、部分 benchmark 任务数与论文口径冲突处已在 `03` 与 `references.md` 显式标注 `unknown` 或冲突，不编造。
