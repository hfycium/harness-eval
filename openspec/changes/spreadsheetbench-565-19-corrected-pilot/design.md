# Design

1. 从已固定的 SpreadsheetBench 版本复制三个原始输入到本变更独立 staging 目录；按每例原有 SHA-256 校验。
2. 为每例生成新 `case.json` 和提示副本，显式写出该实例在 `outputs/` 下的目标文件名；保留官方 answer position 与 evaluator-only oracle，不复用旧 run id。提示正文保持相同，实例输出路径由交付句填写。
3. 通过工作站已有、预检通过的 Codex 隔离容器运行，产品只见本例输入和提示；答案与评分器留在产品挂载之外。
4. 回收新 run 元数据、日志、产物与哈希；不回收临时 `codexhome/`。在评测侧对每个原始产物单独调用固定版官方比较器。
5. 试跑结果只用于检查提示锚点和流程，不生成 task-level soft/hard 或正式五产品分数。
