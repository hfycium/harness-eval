# 精确暂存方案（仅发布准备，不执行）

最终单文件范围及 SHA-256 见 `publish-manifest.csv` 和 `FINAL-RELEASE-20261220.md`，共 17 个文件。逐条暂存，不用目录通配符。

```powershell
Set-Location 'F:\大学\大三上\Harness评测-交付'
git add -- 'reports/weekly/2026-12-19.md'
git add -- 'runs/review/weekly-publication-audit-20261219/PUBLIC-EVIDENCE-INDEX.md'
git add -- 'runs/review/weekly-publication-audit-20261219/public-evidence/methodology-public.md'
git add -- 'runs/review/weekly-publication-audit-20261219/public-evidence/trace-scoring-public.md'
git add -- 'runs/review/weekly-publication-audit-20261219/public-evidence/493-18-public.md'
git add -- 'runs/review/weekly-publication-audit-20261219/public-evidence/weekly-evidence-addendum.md'
git add -- 'runs/review/weekly-publication-audit-20261219/public-evidence/ce-experiment-evidence.md'
git add -- 'runs/review/weekly-publication-audit-20261219/public-evidence/final-run-count-reconciliation.md'
git add -- 'runs/review/weekly-publication-audit-20261219/public-evidence/58296-independent-review-summary.md'
git add -- 'reports/analysis/2026-12-harness-comparison/stock-analysis-visual-review.md'
git add -- 'reports/analysis/2026-12-harness-comparison/stock-analysis-visual-evidence/codex-embedded.png'
git add -- 'reports/analysis/2026-12-harness-comparison/stock-analysis-visual-evidence/codex-slide.png'
git add -- 'reports/analysis/2026-12-harness-comparison/stock-analysis-visual-evidence/dsh-embedded.png'
git add -- 'reports/analysis/2026-12-harness-comparison/stock-analysis-visual-evidence/dsh-slide.png'
git add -- 'reports/analysis/2026-12-harness-comparison/stock-analysis-visual-evidence/doubao-embedded.png'
git add -- 'reports/analysis/2026-12-harness-comparison/stock-analysis-visual-evidence/doubao-slide.png'
git add -- 'reports/analysis/2026-12-harness-comparison/stock-analysis-visual-evidence/SHA256SUMS.md'
git diff --cached --name-only
git diff --cached --check
git diff --cached --stat
git commit -m "Publish 2026-12-19 weekly report and reviewed evidence"
```

本轮未运行上述暂存或提交命令。
