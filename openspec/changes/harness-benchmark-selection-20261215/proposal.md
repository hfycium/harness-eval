# Harness Benchmark 选题专项研究

## Why

项目已有评测结果多为终态通过或评分口径争议，难以解释 Harness 在结果中的作用。需要把已有题库、TraceTrial 官方 95 题、其他 Benchmark 和自主机制实验统一为可追溯的候选题库，并给出可执行的筛选标准与首批准备方案，供主对话决策。Worker2 并行研究能力体系，本 change 只使用临时标签，不冻结正式维度。

## What Changes

- 新增独立研究档案 `docs/research/harness-benchmark-selection/`，包含现有题库盘点、TraceTrial 全量核验、Benchmark 景观、选题标准、能力覆盖、自主实验设计、首批准备方案和推荐方案。
- 新增机器可读候选题库 `data/candidates.json` / `candidates.csv` / `candidate.schema.json`、`data/tracetrial-inventory.csv`、`data/capability-coverage.csv` 与只读校验脚本 `tools/validate-candidates.py`。
- 明确区分推荐优先级与执行准入状态；未运行、接口不支持、无法观察内部机制均单独记录，不写为失败。
- 不启动被测产品、不提交任务、不调用真实模型 API、不修改原始运行/评分/产物/面板/流程 Skill/共享 Runner、不提交 Git。

## Impact

仅新增研究目录与独立 OpenSpec Change；与 Worker1/Worker2 工作文件无重叠。结论需主对话验收；P0 推荐不构成运行授权。上游版本冲突与许可未知项在文档中显式标注，不进入正式评分规范。
