# PDF local-0.2 评分复核

日期：2026-12-11。使用固定的 `automation开发/scorers/score-theagentcompany-admin-remove-pages-pdf.py` 对已有 Codex、DSH 输出重跑本地检查。新结果独立保存在本目录，与历史分并列，未覆盖原记录。

## 产物绑定

| 文件 | SHA-256 |
|---|---|
| 输入 `cases/private/theagentcompany-admin-remove-pages-pdf/OpenHands.pdf` | `98f0255c0ccb0c7611b0d9272355e71b027b399f547c4c9ff1de2b3e7be3576b` |
| Codex `runs/自动化/2026-12-09T062753-197Z-theagentcompany-admin-remove-pages-pdf-local-codex-1f6eb515/artifacts/outputs/openhands_short.pdf` | `2ae838dd04e518e283e74d8001e6932d00d81344d457404dc58c22083089b458` |
| DSH `runs/自动化/2026-12-10T062244-158Z-theagentcompany-admin-remove-pages-pdf-local-dsh-container-07597eec/artifacts/outputs/openhands_short.pdf` | `40643f6279494648fda07e239b7cd00b2d784178112db9999d629cfe20ef3213` |

这些哈希与归档 local-0.2 评分 JSON 的 input/output 哈希吻合。历史记录的本地状态均为 passed，官方 benchmark 分为 null。

## 隔离运行与复核结果

仓库未声明 checker 的 PDF 依赖。系统 Python 环境缺少 `PyPDF2`；Linux 工作站系统 Python 3.12.3 也未安装 `PyPDF2`、`fitz`，且该工作站没有本次源文件/产物的同步映射。尝试创建 uv venv 时，venv interpreter 启动返回 Windows `0xc0000142`；没有改写系统环境。随后使用 uv 隔离 `--target runs/review/pdf-score-recheck-20261211/site-packages` 安装：

```powershell
$env:UV_CACHE_DIR = (Join-Path (Get-Location).Path 'runs/review/pdf-score-recheck-20261211/uv-cache')
uv pip install --python 'E:\ai-data\uv-python\cpython-3.14-windows-x86_64-none\python.exe' --target 'runs/review/pdf-score-recheck-20261211/site-packages' 'PyPDF2==3.0.1' 'PyMuPDF==1.27.2.3'
$env:PYTHONPATH = (Join-Path (Get-Location).Path 'runs/review/pdf-score-recheck-20261211/site-packages')
& 'E:\ai-data\uv-python\cpython-3.14-windows-x86_64-none\python.exe' 'automation开发/scorers/score-theagentcompany-admin-remove-pages-pdf.py' --input 'cases/private/theagentcompany-admin-remove-pages-pdf/OpenHands.pdf' --output '<existing output PDF>' --score-out '<new score JSON path>'
```

安装版本为 PyPDF2 3.0.1、PyMuPDF 1.27.2.3；解释器 CPython 3.14.3。固定 checker 重评结果：

| Harness | 新结果文件 | 本地结果 | 检查 |
|---|---|---|---|
| Codex | `codex-local-0.2.json` | passed | 39 页输入，17 页输出；17 页文本可比且无差异；72 DPI 渲染 17/17 一致 |
| DSH | `dsh-local-0.2.json` | passed | 39 页输入，17 页输出；17 页文本可比且无差异；72 DPI 渲染 17/17 一致 |

两份新 JSON 中输入和输出 SHA-256 与上表一致。评分均为本地改编分，官方 benchmark score 保持 null；官方参考 PDF 已知与源输入不一致。未用 Mac 文件、未运行产品、未改写历史分。

checker SHA-256：`2019cb8a116a1f3b72d3959103eadde082be68ed7ee991d3de57d22e4cc81bbb`。新结果 JSON SHA-256：Codex `39c16e66d9e4e63c81122dfc48f0e328c218b9811688579f77727429e5fb6e9b`；DSH `e3f21388004b689cbe1384a21ec37b5cf32bd107131190dcdb40e65873a760f8`。
