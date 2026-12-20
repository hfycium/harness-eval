# W4 最终公开交付检查与发布方案

核查日期为 2026-12-20。以下 16 个文件构成本次公开范围。早期暂存建议仅作历史记录。校验文件为同目录的 `FINAL-PUBLIC-SHA256SUMS.txt`，随此方案留在本地。

## 核查结果

- 运行身份 CSV 与 JSON 的 29 个 ID 一致，CSV 内无重复。Codex 15 次全部完整，DSH 14 次中 13 次完整、1 次快照阶段中断。原对照 27 次加 V1 整改对照 2 次。26 次是漏计 Codex E7 的旧快照，旧表中的 18 是非空 ID 数。旧结果不进入本次发布。账本内实有文件引用均可读取，unknown 标签保持原义。
- 正式周报、入口及公开附录的最终统计一致。V1 原始环境与整改后分别记录。第 5.4 节的 31 项主体绑定、27/27 校准、部分盲态、官方分为空及暂不冻结结论与公开摘要和原复核对应。第 5.5 节的三款 16 页及主要视觉异常与复核页相符。
- 原定六张 PNG 均逐张目视检查，六个源候选的 SHA-256 都与原图片清单一致。DSH 整页仍露出 Confidential 字样，因此排除。其异常仍可直接见公开嵌入图。其余五张入列，PNG 无附加尾字节，两个文本块仅记录 Matplotlib 软件信息。公开图哈希页仅列这五张。
- 发布页采用独立视觉公开副本，正式周报和索引仅调整该证据的链接。24 条相对链接（包括图片和校验页）全部指向本清单的现有文件。
- 对候选逐文件读取、检查 UTF-8 与发布范围并扫描凭据、内部地址、私人路径。包含的是结果和判据摘要。内部身份 CSV/JSON 有真实运行标识和原件引用，D13/V1 内部材料涉及会话标识。独立复核原目录包含公式逐格结果、工作簿和运行环境，均保留在内部。无 CSV 或 JSON 入列。原视觉页及原图片清单保留，公开使用经审查副本。
- 当前本地 HEAD 与远端 main 同为 `e360702f4cf73643ad36da99909df5842dc08c70`。16 个候选均未跟踪、均不在该分支树。仓库忽略规则无命中，用户级 ignore 未获读取权限。远端文件链接目前存在 404 风险，发送前需按下列清单复验。

## 精确文件与校验

| 文件 | 字节 | 本地相对链接数 |
|---|---:|---:|
| `reports/weekly/2026-12-19.md` | 23671 | 4 |
| `runs/review/weekly-publication-audit-20261219/PUBLIC-EVIDENCE-INDEX.md` | 2195 | 8 |
| `runs/review/weekly-publication-audit-20261219/public-evidence/weekly-evidence-addendum.md` | 2524 | 0 |
| `runs/review/weekly-publication-audit-20261219/public-evidence/methodology-public.md` | 1879 | 0 |
| `runs/review/weekly-publication-audit-20261219/public-evidence/trace-scoring-public.md` | 1633 | 0 |
| `runs/review/weekly-publication-audit-20261219/public-evidence/493-18-public.md` | 1104 | 0 |
| `runs/review/weekly-publication-audit-20261219/public-evidence/final-run-count-reconciliation.md` | 1550 | 0 |
| `runs/review/weekly-publication-audit-20261219/public-evidence/58296-independent-review-summary.md` | 2027 | 0 |
| `runs/review/weekly-publication-audit-20261219/public-evidence/ce-experiment-evidence.md` | 737 | 1 |
| `reports/analysis/2026-12-harness-comparison/stock-analysis-visual-review-public.md` | 6597 | 6 |
| `reports/analysis/2026-12-harness-comparison/stock-analysis-visual-evidence/PUBLIC-SHA256SUMS.md` | 573 | 5 |
| `reports/analysis/2026-12-harness-comparison/stock-analysis-visual-evidence/codex-embedded.png` | 165633 | 0 |
| `reports/analysis/2026-12-harness-comparison/stock-analysis-visual-evidence/codex-slide.png` | 202019 | 0 |
| `reports/analysis/2026-12-harness-comparison/stock-analysis-visual-evidence/dsh-embedded.png` | 38972 | 0 |
| `reports/analysis/2026-12-harness-comparison/stock-analysis-visual-evidence/doubao-embedded.png` | 71306 | 0 |
| `reports/analysis/2026-12-harness-comparison/stock-analysis-visual-evidence/doubao-slide.png` | 118100 | 0 |

## 暂存与提交命令

执行前核对清单 SHA-256。以下命令检查既有索引及暂存集合，提交命令留待获得发布授权后执行。

```powershell
$paths = @(
  'reports/weekly/2026-12-19.md',
  'runs/review/weekly-publication-audit-20261219/PUBLIC-EVIDENCE-INDEX.md',
  'runs/review/weekly-publication-audit-20261219/public-evidence/weekly-evidence-addendum.md',
  'runs/review/weekly-publication-audit-20261219/public-evidence/methodology-public.md',
  'runs/review/weekly-publication-audit-20261219/public-evidence/trace-scoring-public.md',
  'runs/review/weekly-publication-audit-20261219/public-evidence/493-18-public.md',
  'runs/review/weekly-publication-audit-20261219/public-evidence/final-run-count-reconciliation.md',
  'runs/review/weekly-publication-audit-20261219/public-evidence/58296-independent-review-summary.md',
  'runs/review/weekly-publication-audit-20261219/public-evidence/ce-experiment-evidence.md',
  'reports/analysis/2026-12-harness-comparison/stock-analysis-visual-review-public.md',
  'reports/analysis/2026-12-harness-comparison/stock-analysis-visual-evidence/PUBLIC-SHA256SUMS.md',
  'reports/analysis/2026-12-harness-comparison/stock-analysis-visual-evidence/codex-embedded.png',
  'reports/analysis/2026-12-harness-comparison/stock-analysis-visual-evidence/codex-slide.png',
  'reports/analysis/2026-12-harness-comparison/stock-analysis-visual-evidence/dsh-embedded.png',
  'reports/analysis/2026-12-harness-comparison/stock-analysis-visual-evidence/doubao-embedded.png',
  'reports/analysis/2026-12-harness-comparison/stock-analysis-visual-evidence/doubao-slide.png'
)
if (@(git diff --cached --name-only).Count) { throw '索引中已有文件，请先核对' }
git add -- $paths
if ($LASTEXITCODE -ne 0) { throw '暂存失败' }
if (Compare-Object ($paths | Sort-Object) (@(git diff --cached --name-only) | Sort-Object)) { throw '暂存范围与清单不同' }
git diff --cached --check
if ($LASTEXITCODE -ne 0) { throw '差异检查失败' }
git diff --cached --stat
git commit -m "Publish Harness evaluation weekly report for 2026-12-19"
```

## 发布后 URL 验收

先确认目标提交已到达远端 main，再以导师同等访问权限打开以下 URL。周报与入口应显示 Markdown 正文，所有图片应能直接渲染。随后从周报点进证据索引并检查所有内链和嵌入图片。

- [2026-12-19.md](https://github.com/hfycium/harness-eval/blob/main/reports/weekly/2026-12-19.md)
- [PUBLIC-EVIDENCE-INDEX.md](https://github.com/hfycium/harness-eval/blob/main/runs/review/weekly-publication-audit-20261219/PUBLIC-EVIDENCE-INDEX.md)
- [weekly-evidence-addendum.md](https://github.com/hfycium/harness-eval/blob/main/runs/review/weekly-publication-audit-20261219/public-evidence/weekly-evidence-addendum.md)
- [methodology-public.md](https://github.com/hfycium/harness-eval/blob/main/runs/review/weekly-publication-audit-20261219/public-evidence/methodology-public.md)
- [trace-scoring-public.md](https://github.com/hfycium/harness-eval/blob/main/runs/review/weekly-publication-audit-20261219/public-evidence/trace-scoring-public.md)
- [493-18-public.md](https://github.com/hfycium/harness-eval/blob/main/runs/review/weekly-publication-audit-20261219/public-evidence/493-18-public.md)
- [final-run-count-reconciliation.md](https://github.com/hfycium/harness-eval/blob/main/runs/review/weekly-publication-audit-20261219/public-evidence/final-run-count-reconciliation.md)
- [58296-independent-review-summary.md](https://github.com/hfycium/harness-eval/blob/main/runs/review/weekly-publication-audit-20261219/public-evidence/58296-independent-review-summary.md)
- [ce-experiment-evidence.md](https://github.com/hfycium/harness-eval/blob/main/runs/review/weekly-publication-audit-20261219/public-evidence/ce-experiment-evidence.md)
- [stock-analysis-visual-review-public.md](https://github.com/hfycium/harness-eval/blob/main/reports/analysis/2026-12-harness-comparison/stock-analysis-visual-review-public.md)
- [PUBLIC-SHA256SUMS.md](https://github.com/hfycium/harness-eval/blob/main/reports/analysis/2026-12-harness-comparison/stock-analysis-visual-evidence/PUBLIC-SHA256SUMS.md)
- [codex-embedded.png](https://github.com/hfycium/harness-eval/blob/main/reports/analysis/2026-12-harness-comparison/stock-analysis-visual-evidence/codex-embedded.png)
- [codex-slide.png](https://github.com/hfycium/harness-eval/blob/main/reports/analysis/2026-12-harness-comparison/stock-analysis-visual-evidence/codex-slide.png)
- [dsh-embedded.png](https://github.com/hfycium/harness-eval/blob/main/reports/analysis/2026-12-harness-comparison/stock-analysis-visual-evidence/dsh-embedded.png)
- [doubao-embedded.png](https://github.com/hfycium/harness-eval/blob/main/reports/analysis/2026-12-harness-comparison/stock-analysis-visual-evidence/doubao-embedded.png)
- [doubao-slide.png](https://github.com/hfycium/harness-eval/blob/main/reports/analysis/2026-12-harness-comparison/stock-analysis-visual-evidence/doubao-slide.png)