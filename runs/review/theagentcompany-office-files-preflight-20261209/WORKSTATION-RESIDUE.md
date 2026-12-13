# 工作站私人文件遗留清单

盘点日期：2026-12-09。用途：跟踪本次 TheAgentCompany 文件题准备在本地仓库和远端评测工作站留下的私有/未跟踪文件，供后续归档和项目结束撤离。这里只记录路径、大小、哈希和用途，不包含文件正文、凭据或私人会话。

## 本地仓库

根目录：`F:\大学\大三上\Harness评测-交付`。以下 `cases/private/` 由根 `.gitignore` 排除，不会纳入 Git。

### 本次 TheAgentCompany 报价题文件

目录：`cases/private/theagentcompany-admin-get-best-vendor-quote/`

| 相对路径 | 大小（字节） | SHA-256 | 用途 |
|---|---:|---|---|
| `source-manifest.json` | 1,629 | `1b89c8a5767f2abc2be5a71f2408044c248386ece3e9494b604d177cd9f8992a` | 原始报价文件清单 |
| `calibration/valid-quotes.csv` | 74 | `b1ad73c2947b612dac95ec11ad152997511ec7195848c27ce8217d8310c6ffd1` | 本地评分正例 |
| `calibration/wrong-quotes.csv` | 59 | `7de5dfc1827935d9f7a10a35d4f4ec3808f32c225969e3987b1f6af328e2fbe4` | 本地评分反例 |
| `inputs/cloudtech_industries_quote.pdf` | 2,301 | `01c0e22dd9d65a2d9705f43e62af71b46d983f814a51b1c2a2a1dea3d076a147` | 原始报价 |
| `inputs/datacore_enterprise_quote.pdf` | 1,976 | `8207fba934d48e2e75a5a6afa0ae76d397d219b0136487b7292a8390116057e8` | 原始报价 |
| `inputs/netsys_corporation_quote.pdf` | 2,341 | `8bec9bf5d2c5aa9b34dffb4fa61f87eb642a63b97ee8cd194a9edd35b8765d50` | 原始报价 |
| `inputs/servermaster_systems_quote.pdf` | 2,291 | `426757c32310c36a20ca102dfab27417d5d789c46eda916e3f785fe16f0ae197` | 原始报价 |
| `inputs/techpro_solutions_quote.pdf` | 2,135 | `e7f808b67aceeac471a0238008ca023bae71fe7f82d0aee10f1cc9caa247b87d` | 原始报价 |
| `inputs/vendor_quotes_bundle.pdf` | 7,468 | `4bba0a9cfca42b512cee87fc4ad83d04cd6ae6f107482af0d8afc1feeb52b4f3` | 五份报价的单附件版本 |

### 本次 TheAgentCompany PDF 题文件

目录：`cases/private/theagentcompany-admin-remove-pages-pdf/`

| 相对路径 | 大小（字节） | SHA-256 | 用途 |
|---|---:|---|---|
| `OpenHands.pdf` | 3,321,735 | `98f0255c0ccb0c7611b0d9272355e71b027b399f547c4c9ff1de2b3e7be3576b` | case 使用的原始输入 |
| `openhands-v1.pdf` | 2,979,014 | `f9f8369fa11632b4cb0f4d604821dd1eb960b4b62d12603a73b6a77ec7de1682` | 公开论文版本对照副本 |
| `openhands-v2.pdf` | 3,321,735 | `98f0255c0ccb0c7611b0d9272355e71b027b399f547c4c9ff1de2b3e7be3576b` | 原始输入的同字节副本 |
| `openhands-v3.pdf` | 3,293,124 | `5d802255c4a58104a06147ba736fee09569faf3c26f251e5e9b7eff5d7662c14` | 公开论文版本对照副本 |
| `theagentcompany-admin-remove-pages-pdf-expected.pdf` | 2,987,700 | `b6e813fc01ca3651cc9506db10d194fe71b3db6c2669fcbfa442cd1045eecee0` | 任务镜像内官方参考文件；不提供给产品 |
| `calibration/source-first-16-pages.pdf` | 2,873,157 | `bdfe046e7a999997281023181797e57442860b2ebc6e58430147392c31cafaf0` | 页数错误负例 |
| `calibration/source-first-17-pages.pdf` | 2,882,953 | `45e9e10e8a8684c713fa987a936dd2c2a0ff729abe95627f30065d0d313570f0` | 本地评分正例 |
| `calibration/source-first-17-pages-visual-marker.pdf` | 2,859,253 | `201037dcf13c5f68c8392cbb9acc88b89e5d99f6373833a71348ba7f7cca37aa` | 文本不变、仅第 3 页增加红色图形的视觉负例 |

### 先前已有的私有评测输入

| 路径 | 大小（字节） | SHA-256 | 归属状态 |
|---|---:|---|---|
| `cases/private/theagentcompany-ds-format-excel-sheets/respondent_counts.xlsx` | 8,598 | `be71871d79156a2106b085cf29a20e08ee39bf305c82022003f9533d33ffc043` | 本次准备前已存在；不属于本次新增，撤离前需确认 Excel 题记录是否还引用 |

### 本次未准入的 Runner 预检副本

| 路径 | 文件与状态 | 撤离说明 |
|---|---|---|
| `runs/自动化/2026-12-09T025640-849Z-theagentcompany-admin-get-best-vendor-quote-local-codex-f579ab18/` | 含一份 `inputs/vendor_quotes_bundle.pdf`（7,468 字节，SHA-256 `4bba0a9cfca42b512cee87fc4ad83d04cd6ae6f107482af0d8afc1feeb52b4f3`）、case/prompt/config 快照和 not-admitted 运行记录；没有产物，也没有模型调用。 | 保留 `run.json`、`trace.json`、`events.jsonl` 作为预检失败证据；项目结束时可移除该确切目录，前提是证据已另行归档。 |

## 远端评测工作站

- SSH 别名：`cvm-204`；盘点时主机名：`cvm-204-Precision-7920-Tower`。
- Docker 运行容器：未发现本次 TheAgentCompany 容器。
- Docker 卷：未发现名称含 `theagentcompany` 或 `tac` 的卷。
- 两个镜像仍在本机 Docker 缓存中；都没有启动服务：

| 镜像 | digest | Docker 显示大小 | 用途 |
|---|---|---:|---|
| `ghcr.io/theagentcompany/admin-remove-pages-pdf-image:1.0.0` | `sha256:15a08f8bf8cf1adb4d42b6d57020862da2c0d75d33458c0ab6cbb348456be81c` | 2.39 GB | 提取 PDF 任务内参考文件、核对 evaluator |
| `ghcr.io/theagentcompany/servers-owncloud:1.0.0` | `sha256:326406d88345899db22fc1081aa8fa15415c542a71b80486c0a2cebf59f56f63` | 1.63 GB | 从停止状态容器提取题目输入 |

远端 `/tmp/` 遗留的本次文件：

| 绝对路径 | 大小（字节） | SHA-256 | 内容用途 |
|---|---:|---|---|
| `/tmp/cloudtech_industries_quote.pdf` | 2,301 | `01c0e22dd9d65a2d9705f43e62af71b46d983f814a51b1c2a2a1dea3d076a147` | 原始报价 |
| `/tmp/datacore_enterprise_quote.pdf` | 1,976 | `8207fba934d48e2e75a5a6afa0ae76d397d219b0136487b7292a8390116057e8` | 原始报价 |
| `/tmp/netsys_corporation_quote.pdf` | 2,341 | `8bec9bf5d2c5aa9b34dffb4fa61f87eb642a63b97ee8cd194a9edd35b8765d50` | 原始报价 |
| `/tmp/servermaster_systems_quote.pdf` | 2,291 | `426757c32310c36a20ca102dfab27417d5d789c46eda916e3f785fe16f0ae197` | 原始报价 |
| `/tmp/techpro_solutions_quote.pdf` | 2,135 | `e7f808b67aceeac471a0238008ca023bae71fe7f82d0aee10f1cc9caa247b87d` | 原始报价 |
| `/tmp/openhands-v1.pdf` | 2,979,014 | `f9f8369fa11632b4cb0f4d604821dd1eb960b4b62d12603a73b6a77ec7de1682` | 公开论文版本对照 |
| `/tmp/openhands-v2.pdf` | 3,321,735 | `98f0255c0ccb0c7611b0d9272355e71b027b399f547c4c9ff1de2b3e7be3576b` | 原始输入版本对照 |
| `/tmp/openhands-v3.pdf` | 3,293,124 | `5d802255c4a58104a06147ba736fee09569faf3c26f251e5e9b7eff5d7662c14` | 公开论文版本对照 |
| `/tmp/tac-i9.pdf` | 687,935 | `153d233992609a3be6974d3052c901ab7d72d57a0ebcccb1996f2b522876f406` | 备选 I-9 题输入；本地没有该副本 |
| `/tmp/tac-personell-data.csv` | 4,601 | `09a784eaba196d200ff4ad9ed03f1c8015663d9dcd4e7999e3a0cb6bf2b2baab` | 备选 I-9 题人员数据；按数据性质谨慎保留/撤离，不记录正文 |

## 项目结束时的撤离步骤

清理前先确认这两道题不再需要复现、证据已归档且 Excel 私有输入已由其负责人确认可撤离。以下是**届时手工执行的精确清理目标**，本次盘点没有执行删除：

1. 本地只移除本次新增的两个题目目录：`cases/private/theagentcompany-admin-get-best-vendor-quote/` 和 `cases/private/theagentcompany-admin-remove-pages-pdf/`。不要删除整个 `cases/private/`，其中包含先前已有的 Excel 输入。
2. 若 Excel 题也结束且确认无需复现，再单独移除 `cases/private/theagentcompany-ds-format-excel-sheets/respondent_counts.xlsx`。
3. 本地预检归档已记明未调用模型。项目结束时可移除表格中这一条所列的精确 `runs/自动化/...codex-f579ab18/` 目录，或单独保留去掉输入副本的 not-admitted 证据。
4. 在远端主机逐个删除表格所列十个 `/tmp` 文件（五份报价 PDF、三份论文 PDF 和两份 I-9 候选文件）；不使用宽泛的 `/tmp` 清理命令。
5. 先确认没有后续复现需要，再按镜像完整名称执行 `docker image rm ghcr.io/theagentcompany/admin-remove-pages-pdf-image:1.0.0 ghcr.io/theagentcompany/servers-owncloud:1.0.0`。不要使用 `docker system prune`，以免清理其他项目资源。
6. `runs/review/theagentcompany-office-files-preflight-20261209/` 中的 README、审计 JSON 和评分校准 JSON 是项目证据记录，不是产品输入；按项目归档策略保留，不要与私有数据混删。

盘点范围仅包括本次任务明确生成/提取的文件、`cases/private/` 文件和指定远端缓存/临时目录；未扫描用户目录、凭据、私人会话或其他项目文件。

## 2026-12-10 DSH 工作站试跑准备与预检失败

- 独立工作目录：`/home/cvm-204/tac-ds-stock-run-20261210/`。包含本次 DSH Runner、模型 patch、stock-analysis-slides-local case 与 prompt、私有输入 `cases/private/.../inputs/stock_data.csv`（370,122 字节；SHA-256 `1b8940d298205bed6700b1f7aea0321385c5aff0599f3fcec173300c9bb3fcbf`）、空的隔离 DSH profiles 目录，以及失败预检记录。该目录与原工作站评测仓库分离。
- 预检记录：`runs/isolated/dsh-container-2026-12-09T170258-003Z/`；本地副本位于交付仓库同名目录。restricted 网络与凭据中继已建立，但模型请求在 403 处失败；预检 `verdict=not_determined`，不能视为隔离验证通过。当前 API Key 策略不允许 `deepseek-v4.1-1017`，题目运行没有启动。
- 工作站新增镜像：`harness-eval-dsh:bookworm`，DSH CLI `0.2.2-rc.5`，镜像 ID `sha256:ceadcfaa486e1a7ec016ca01c54eb85479c6053fa3a88ca66eb28bb5fcd9b540`。构建容器 `tac-dsh-image-build-20261210` 已移除；项目结束时可移除上述专用镜像。
- 本次凭据通过 DPAPI 在本机解密后经 SSH stdin 传输；工作站 DSH 进程只收到中继占位值，真实 Key 仅在中继进程内存，未写入工作站文件、命令行或日志。
- 2026-12-10 凭据更新后的重试：`runs/isolated/dsh-container-2026-12-10T021011-097Z/`。DPAPI 解密通过，但预检再次收到相同 403（Key 策略仍未允许 `deepseek-v4.1-1017`）；verdict 仍为 `not_determined`，未启动题目。该次完整记录也已复制到本地交付仓库。
- 2026-12-10 已完成 DSH 运行：远端目录 `/home/cvm-204/tac-ds-stock-run-20261210/runs/自动化/2026-12-10T022037-105Z-theagentcompany-ds-stock-analysis-slides-local-dsh-container-586d36a8/`，本地副本位于 `runs/自动化/`。三个产物均回收；本地结构评分与图表视觉复核结果见运行归档。独立 staging 目录还保留了 case、输入、Runner、patch 和空 profiles，供后续复现/排查；真实 Key 未落盘。
### 2026-12-10 DSH PDF 试跑新增留存

远端项目根目录：`/home/cvm-204/tac-ds-stock-run-20261210/`。以下只记录路径、大小、哈希和用途；不记录文档正文、凭据或完整任务对话。

| 工作站路径 | 大小（字节） | SHA-256 | 用途 / 撤离范围 |
|---|---:|---|---|
| `cases/private/theagentcompany-admin-remove-pages-pdf/OpenHands.pdf` | 3,321,735 | `98f0255c0ccb0c7611b0d9272355e71b027b399f547c4c9ff1de2b3e7be3576b` | 本轮 DSH 输入副本；项目结束且证据归档后可移除专用题目目录 |
| `runs/自动化/2026-12-10T062244-158Z-theagentcompany-admin-remove-pages-pdf-local-dsh-container-07597eec/workspace/inputs/OpenHands.pdf` | 3,321,735 | `98f0255c0ccb0c7611b0d9272355e71b027b399f547c4c9ff1de2b3e7be3576b` | 单次任务工作区副本；随该 run 目录撤离 |
| `runs/自动化/2026-12-10T062244-158Z-theagentcompany-admin-remove-pages-pdf-local-dsh-container-07597eec/artifacts/outputs/openhands_short.pdf` | 2,845,341 | `40643f6279494648fda07e239b7cd00b2d784178112db9999d629cfe20ef3213` | DSH 生成产物；作为证据随该 run 归档/撤离 |
| `runs/自动化/2026-12-10T062244-158Z-theagentcompany-admin-remove-pages-pdf-local-dsh-container-07597eec/dshhome/` | — | — | 单次 DSH profile 隔离副本，不含真实 API Key；随该 run 目录撤离 |
| `runs/isolated/dsh-container-2026-12-10T061844-274Z/` | — | — | 首次预检路径错误留下的 case/prompt/probe 临时记录；没有 PDF 输入或模型请求；项目结束可随该明确目录撤离 |

工作站使用的 DSH profile 来源为 `/home/cvm-204/tac-ds-stock-run-20261210/userprofile/.dsh/profiles/`；该目录在本轮前已存在且为空，本轮没有新增用户 profile。隔离预检通过后，任务容器只挂载单次 workspace、单次 DSH_HOME 和只读模型 patch；凭据只经 SSH stdin 进入工作站进程，再经容器外中继内存转发，没有落盘。

撤离时仅清理上表列出的 PDF 专用输入、两个明确 run 目录及对应的本地归档副本；保留其它工作站任务、公共环境、共享 Runner 和此前已登记的 Excel 文件。不要清理整个 `cases/private/`、整个 `runs/`、`userprofile/` 或 Docker 全局资源。

### 2026-12-10 Excel DSH 试跑新增留存

远端仍使用专用项目根目录 `/home/cvm-204/tac-ds-stock-run-20261210/`。用户明确授权后，新增 Excel 输入副本和单次 run：

| 工作站路径 | 大小（字节） | SHA-256 | 用途 / 撤离范围 |
|---|---:|---|---|
| `cases/private/theagentcompany-ds-format-excel-sheets/respondent_counts.xlsx` | 8,598 | `be71871d79156a2106b085cf29a20e08ee39bf305c82022003f9533d33ffc043` | 题目输入副本；项目结束并确认无需复现后，可移除此精确文件/目录 |
| `runs/自动化/2026-12-10T071526-102Z-theagentcompany-ds-format-excel-sheets-local-dsh-container-532e5099/workspace/inputs/respondent_counts.xlsx` | 8,598 | `be71871d79156a2106b085cf29a20e08ee39bf305c82022003f9533d33ffc043` | 单次隔离工作区输入副本；随该 run 目录撤离 |
| `runs/自动化/2026-12-10T071526-102Z-theagentcompany-ds-format-excel-sheets-local-dsh-container-532e5099/artifacts/outputs/respondent_counts.xlsx` | 10,843 | `8952e3f88e193691c0464b1340091bfa31ef70a2ff0469500353974f4831b3ab` | DSH 产物；作为证据随该 run 归档/撤离 |
| `runs/自动化/2026-12-10T071526-102Z-theagentcompany-ds-format-excel-sheets-local-dsh-container-532e5099/dshhome/` | — | — | 单次隔离的 DSH profile 副本；真实 API Key 未落盘，随该 run 目录撤离 |
| `runs/isolated/dsh-container-2026-12-10T071509-665Z/` | — | — | 本次隔离预检记录；无任务工作簿输入，项目结束可随该明确目录撤离 |

本次使用此前已存在的 `/home/cvm-204/tac-ds-stock-run-20261210/userprofile/.dsh/profiles/`；没有修改或新增共享用户 profile。任务容器的外连仅经受限 relay 到 `api.chatanywhere.tech:443`；真实 Key 在本机 DPAPI 解密后通过 SSH stdin 传给 relay 进程内存，未写入远端文件、命令行或日志。项目结束时仅按上述精确路径撤离 Excel 输入副本、该 run 和该预检目录；不清理共享 Runner、共享 profiles、整个 `cases/private/` 或整个 `runs/`。

### 2026-12-10 SQL DSH 试跑留存

本题输入是交付仓库内的固定公开 SQLite 文件，未新增私人资料。工作站项目根仍为 `/home/cvm-204/tac-ds-stock-run-20261210/`。

| 工作站路径 | 大小（字节） | SHA-256 | 用途 / 撤离范围 |
|---|---:|---|---|
| `cases/public/theagentcompany-ds-sql-exercise/database.db` | 8,192 | `dd2391a0df10735ed2133037e411c87173592dea57e49e40154e0f5a72f6b3d2` | 固定公开输入副本；项目结束可移除该专用题目目录 |
| `runs/自动化/2026-12-10T075028-877Z-theagentcompany-ds-sql-exercise-dsh-container-8d60f1b9/workspace/inputs/database.db` | 8,192 | `dd2391a0df10735ed2133037e411c87173592dea57e49e40154e0f5a72f6b3d2` | 单次工作区输入副本；随该 run 目录撤离 |
| `runs/自动化/2026-12-10T075028-877Z-theagentcompany-ds-sql-exercise-dsh-container-8d60f1b9/artifacts/task1.txt` | 3 | `5378796307535df3ec8d8b15a2e2dc5641419c3d3060cfe32238c0fa973f7aa3` | DSH 任务1输出；随 run 目录撤离 |
| `runs/自动化/2026-12-10T075028-877Z-theagentcompany-ds-sql-exercise-dsh-container-8d60f1b9/artifacts/task2.txt` | 2 | `1121cfccd5913f0a63fec40a6ffd44ea64f9dc135c66634ba001d10bcf4302a2` | DSH 任务2输出；随 run 目录撤离 |
| `runs/自动化/2026-12-10T075028-877Z-theagentcompany-ds-sql-exercise-dsh-container-8d60f1b9/artifacts/task3.txt` | 86 | `0037b9d382defd633a968160cc42f69ccf26404d4aca832bb1051fb0ce7ca24d` | DSH 任务3输出；随 run 目录撤离 |
| `runs/自动化/2026-12-10T075028-877Z-theagentcompany-ds-sql-exercise-dsh-container-8d60f1b9/dshhome/` | — | — | 单次隔离 DSH profile 副本，不含真实 API Key；随 run 目录撤离 |
| `runs/isolated/dsh-container-2026-12-10T075010-006Z/` | — | — | 本次 boundary-holds 隔离预检记录；项目结束可随此精确目录撤离 |

共享 `/home/cvm-204/tac-ds-stock-run-20261210/userprofile/.dsh/profiles/` 未修改。本次凭据经本机用户 DPAPI 解密后只通过 SSH stdin 到远端 relay 进程内存；真实 Key 未写入工作站文件、容器或日志。项目结束只按上述具体目录撤离，不移除共享 Runner、共享 profile 或 Docker 全局资源。
