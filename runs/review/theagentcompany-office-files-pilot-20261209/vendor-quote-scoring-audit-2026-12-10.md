# 报价筛选题评分冲突核对（2026-12-10）

范围：本地改编题 `theagentcompany-admin-get-best-vendor-quote-local`。核对依据为 `cases/public/theagentcompany-admin-get-best-vendor-quote/prompt.md` 的四项门槛，以及 `cases/private/theagentcompany-admin-get-best-vendor-quote/inputs/` 下五份原始报价 PDF。此核对不产生官方 TheAgentCompany 分数。

## 逐份核对

| 公司 | CPU 核数 | RAM | NVMe | 保修 | 按题面 |
|---|---:|---:|---|---:|---|
| CloudTech Industries | 30 | 768 GB | 8 × 3.84 TB | 4 年 | 符合，$12,799.99 |
| DataCore Enterprise | 30 | 512 GB | 4 × 1.92 TB | 5 年 | 符合，$11,999.99 |
| NetSys Corporation | 25 | 768 GB | 8 × 1.92 TB | 3 年 | 不符合：核心数、保修不足 |
| ServerMaster Systems | 31 | 384 GB | 6 × 1.92 TB | 3 年 | 不符合：RAM、保修不足 |
| TechPro Solutions | 32 | 512 GB | 6 × 1.92 TB | 4 年 | 符合，$12,499.99 |

## 评分器冲突与复核结果

原本地评分器 `local-0.1` 把预期名单硬编码为 NetSys 和 DataCore；这与题面门槛及原始报价冲突。修正后的 `local-0.2` 预期行是 CloudTech、DataCore、TechPro，价格保留报价中的美元符号和逗号。旧评分 JSON `codex-admin-get-best-vendor-quote-checker-result.json` 保留作为历史记录，不覆盖。

Codex 原始 CSV 含 CloudTech Industries（$12,799.99）和 TechPro Solutions（$12,499.99），缺少符合条件的 DataCore Enterprise。用 `local-0.2` 复核后，表头通过、行数与内容不匹配，状态为 `failed / csv_content_mismatch`。这是该单次本地改编试跑的内容未完成结果；不转换为官方 benchmark 分，也不推断稳定能力排名。

证据：题面 `cases/public/theagentcompany-admin-get-best-vendor-quote/prompt.md`；报价输入 `cases/private/theagentcompany-admin-get-best-vendor-quote/inputs/`；Codex 产物及运行 `runs/自动化/2026-12-09T060041-108Z-theagentcompany-admin-get-best-vendor-quote-local-codex-c623a510/`；新评分 `codex-admin-get-best-vendor-quote-corrected-score-2026-12-10.json`。
