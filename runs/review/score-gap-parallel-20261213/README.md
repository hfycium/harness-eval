# 评分缺口独立分流（2026-12-13）

范围：核对已有 Mac 批次产物的评分缺口；未运行产品、重评分或修改面板。现有证据为既有审查结果，本次未复算，不新增分数。

- SpreadsheetBench：原批次 25 个合格候选已有固定官方比较器单例结果，25/25 passed；候选非正式任务总分。逐例 run/session、产物哈希及评分路径见 `../mac-pending-batch-log-20261211/POST-RUN-REVIEW-20261211.md` 和同目录 run-log.csv。
- 58296：WorkBuddy tc1/tc2、豆包 tc1/tc3 四份保留未评分。既有合成校准及逐格诊断见 `../spreadsheetbench-58296-local-calibration-20261211/README.md`；真实重算、题意及公式等价仍未确定。tc2 输出 E4 与固定输入不同，须另查；不能将缓存比较当完整成绩。
- 股票分析豆包：local-0.1 CSV 结构失败；PPTX 与讲稿仅结构通过，视觉/语义未完成，不合成总分。逐项证据见 Mac 批次 post-run review。
- 报价：WorkBuddy local-0.3 条件结果 ambiguous，豆包两种规格解释均 failed；题面歧义未解决，不作为无条件正式分。证据见同一 post-run review。
- 中止、无产物及受污染项不计零分；未发现可在上述限制内安全追加的完整评分。面板应保持以上边界及 official null；具体记录以既有 evidence 为准。
