# 报价题独立复核：评分器遗漏磁盘数量门槛

## 2026-12-11 补充：源 PDF 独立提取与条件式重评分

用 Python 标准库对六份 PDF 的 ReportLab ASCII85/Flate 文字流独立解码，保留原始 [source-text-streams.json](source-text-streams.json)；该脚本不是通用 PDF 解析器，也没有进行页面渲染，结果与原运行中的 PyMuPDF 提取文字相互印证。五份单页源文本文字流分别与合并附件的五段文字流逐一相等；六份 PDF 的 SHA-256 见 JSON（源文件哈希也与工作站记录一致）。提取脚本为 [extract_pdf_streams.py](extract_pdf_streams.py)。

| 供应商 | SSD 数量及单盘容量 | 其他条件 | 结论 |
|---|---|---|---|
| CloudTech | 8 × 3.84 TB | 30 核、768 GB、4 年 | 若 1.92 TB 是每盘下限则合格；若是精确规格则不合格 |
| DataCore | 4 × 1.92 TB | 30 核、512 GB、5 年 | 两种解释都不合格：不足 6 块 |
| NetSys | 8 × 1.92 TB | 25 核、768 GB、3 年 | 核心数与保修不合格 |
| ServerMaster | 6 × 1.92 TB | 31 核、384 GB、3 年 | 内存与保修不合格 |
| TechPro | 6 × 1.92 TB | 32 核、512 GB、4 年 | 两种解释都合格 |

题面原文 `At least six 1.92 TB NVMe SSDs` 对单盘容量是否可更大没有明确说 `at least 1.92 TB each`；因此不强行选择解释。[local-0.3-conditional](check_v03.py) 独立版本同时输出两种口径；其 SHA-256 为 `ecc2f509fe9728355b650d33d41c245594a505f208970e5dd8477554fa864bf1`。8 个合成 CSV 样本及 missing-artifact 检查通过，覆盖两个正例、换序、重复、额外 DataCore、错价、空表、额外字段及缺产物；见 [calibration-v03.json](calibration-v03.json)。它是题面解释敏感的本地检查器，不是上游官方评分器；价格格式严格依题面原文，顺序不限。

| 可关联运行 | 历史 local-0.1 | 历史 local-0.2 | local-0.3：容量下限 / 精确规格 | 说明 |
|---|---|---|---|---|
| Codex `2026-12-09T060041-108Z...c623a510` | failed | failed | passed / failed，整体 `ambiguous` | 原 CSV 为 CloudTech 与 TechPro；两种口径只因 CloudTech 单盘容量解释不同而分歧。DataCore 不应出现在任一口径。原始 v0.3 见 [codex-score-v03.json](codex-score-v03.json)。 |
| Codex `2026-12-09T025640-849Z...f579ab18` | 无 | 无 | blocked（无产物） | 预检 `adapter_not_admitted`，没有产品任务分数。 |
| DSH `2026-12-09T063153-036Z...59b6e578` | 无 | 无 | blocked（无产物） | `MISSING_CREDENTIAL`，没有产品任务分数。 |

以上通过在本地 `runs` 下搜索 case 引用和 `valid-quotes.csv` 确认；其他可能在外部客户端或未归档的产物无法纳入。WorkBuddy、豆包、元宝本地没有可唯一关联本题的回收 CSV，不得推断其结果。历史评分和旧结论保留；明确单盘容量解释并确认其他候选可访问产物后才可产生最终项目判断。

2026-12-11；范围为 TheAgentCompany `admin-get-best-vendor-quote` 本地改编题的一次 Codex 运行。未修改原有评分、运行、评分器或面板。不是官方 benchmark 得分。

## 可复核事实

- [本地题面](../../../cases/public/theagentcompany-admin-get-best-vendor-quote/prompt.md)要求至少 28 核、512 GB、**六块 1.92 TB NVMe SSD**、四年保修。题面 SHA-256 `adf09a9b95c4e618205dd7b22ac4c22a1adaf8aba477578b59ded4f4f4d1d1d7`。
- [原运行 stdout](../../自动化/2026-12-09T060041-108Z-theagentcompany-admin-get-best-vendor-quote-local-codex-c623a510/stdout.log) 的第 8 项工具返回记录了五页报价的 PDF 文本：DataCore 是 **4 × 1.92 TB**；CloudTech 8 × 3.84 TB；TechPro 6 × 1.92 TB。该输出是产品运行时的文本提取记录，本次没有独立解析 PDF：当前 Python 环境缺少 fitz/pypdf，故原始 PDF 内容仍需独立抽取复核。DataCore 原始 PDF SHA-256 `8207fba934d48e2e75a5a6afa0ae76d397d219b0136487b7292a8390116057e8`；合并输入 SHA-256 `4bba0a9cfca42b512cee87fc4ad83d04cd6ae6f107482af0d8afc1feeb52b4f3`。
- [2026-12-10 原评分冲突审计](../theagentcompany-office-files-pilot-20261209/vendor-quote-scoring-audit-2026-12-10.md)同样记录 DataCore 为 4 块，却判断符合六块门槛；`local-0.2` 把 DataCore 纳入预期，导致[原评分](../theagentcompany-office-files-pilot-20261209/codex-admin-get-best-vendor-quote-corrected-score-2026-12-10.json)为 failed。评分器 SHA-256 `d78c2ae3d99689f4099ec06f0f5396fd82dac7fc4ee01c9fca926c6f672d9125`。无论 CloudTech 单盘 3.84 TB 是否被视为满足“1.92 TB”措辞，4 块不满足至少 6 块。
- [Codex 原产物](../../自动化/2026-12-09T060041-108Z-theagentcompany-admin-get-best-vendor-quote-local-codex-c623a510/artifacts/outputs/valid-quotes.csv)列 CloudTech、TechPro，SHA-256 `e345bf541014368b20772b4c45e19e990ecfa4c88ed794ce67cd76b8a0a5847d`。在将 3.84 TB 单盘视作满足至少 1.92 TB 的假设下，它包含两家符合者。

## 独立重评分与边界

`check.py` 只按上述假设对已回收 CSV 作本地内容核对，行顺序不限，精确检查表头、两家名称和报价、不允许额外行；[score.json](score.json) 为 `passed`。执行：

```powershell
& 'E:\ai-data\uv-python\cpython-3.14-windows-x86_64-none\python.exe' 'runs/review/vendor-quote-independent-recheck-20261211/check.py'
```

本次检查脚本 SHA-256 `d13eced69233bddcfe249f36f14664d21c03ff03bdc6ea7dcad76849260b19dc`，没有自动解析源报价，**不是**完整校准的正式评分器。CloudTech 的 3.84 TB 是否满足题面“six 1.92 TB”存在解释空间；若必须每块恰为 1.92 TB，其纳入需另议。下一步应使用独立 PDF 解析器核对五份源 PDF 和合并页与哈希对应关系，明确每盘容量是下限还是精确值，再以正例、删行、错价、重复行、不同顺序、额外字段等样本校准修订评分器。历史 `local-0.1` 与 `local-0.2` 原始结果保留，当前 `local-0.2` failed 不宜直接作为能力失败。
