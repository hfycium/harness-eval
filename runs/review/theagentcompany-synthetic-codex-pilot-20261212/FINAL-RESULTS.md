# TheAgentCompany synthetic-local Codex pilot：阶段结论

日期：2026-12-12。三个任务均为纯合成 `synthetic-local-0.1.0` 改编，不是官方 TheAgentCompany 任务执行，也不是五款产品正式结果。没有修改历史运行或原始分数。

## 结论

| 任务 | Codex 本地候选分 | Runner 用时 | Codex JSON token 用量（input / cached input / output / reasoning output） | 产物 SHA-256 |
|---|---:|---:|---|---|
| sde-create-sqlite-database | **12/12** | 70.494 秒 | 135,174 / 121,600 / 7,527 / 1,347 | `0d71180e571c2fd5ab98e11d9de1b1531f1b1940adb66025835681860570fa4e` |
| ds-find-meeting-spreadsheet | **2/2** | 61.056 秒 | 129,425 / 116,992 / 7,320 / 897 | 工作簿 `650deb03b851168b3fab83f80d790ec5cefddfab0fac93cb646b55cb0b6b54a7`；link `aa9a0425baba457f2307bf0a5a560791f1b5f46d5446ce77a6a56f6f705ffb92` |
| admin-ask-for-meeting-feedback | **4/4** | 70.501 秒 | 83,282 / 71,552 / 10,715 / 3,517 | `630bf95f9370c88ec9be95ed7b9120fb4cad229df1668a865097b461e7b0ee6c` |

分数均由评测侧冻结的 `synthetic-local-scorer-0.1.0` 产生，原始结果与异常保留在各 run 的 `score-local-candidate.json`。官方分一律为 `null`。总可见用量为 input 347,881（其中 cached input 310,144）、output 25,562、reasoning output 5,761；这是 Codex JSON 流提供的数据，不是账单回执。每次都出现模型元数据 fallback 警告；请求模型为 `deepseek-v4.1-flash-1017` / high，服务端实际模型身份 unknown。

初步价值判断：SQLite 最适合作为下一轮工具链对照；会议反馈可测结构化提取与工作簿生成，但没有真实 Rocket.Chat/NPC；会议表格是低复杂度本地选择/复制/链接基线，没有真实 OwnCloud 服务。三个单 Harness 满分/高分不构成跨产品结论，也不自动决定正式纳入。

## SSH、工作站和隔离

- `204` SSH alias 指向了错误的 `id_ed25519_cvm204`；明确指定默认 `~/.ssh/id_ed25519` 后可登录 `cvm-204@10.108.2.65`。没有改任何密钥或远端 `authorized_keys`。
- 已建立项目级持久连接配置 [ssh-config](ssh-config)。从仓库运行：`ssh -F runs/review/theagentcompany-synthetic-codex-pilot-20261212/ssh-config harness-eval-cvm204 "hostname; id -un"`。它不改全局 `%USERPROFILE%\\.ssh\\config`。
- 工作站实测：Docker Server 29.9.3；Codex image `harness-eval-codex:0.172.0` 为 `sha256:35d643e49bbf61fb6b4e40502b4d6e712ed06c152011065af51b29424cc73580`。原工作站 checkout 缺当前 Codex Runner，因此只传了最小 smoke bundle 到新建的 `/tmp/harness-eval-codex-preflight-20261212`；没有同步全仓库。
- 非计分隔离 smoke `codex-container-2026-12-12T142806-109Z` 的 verdict 为 `boundary_holds`。探针报告仅 `/workspace` 和独立 `/codexhome` 挂载、输入可读、输出可写、答案路径/canary 不存在、命令和 Codex 进程环境无凭据，restricted 网络只允许 ChatAnywhere relay。
- 为 Linux 远端的 DPAPI 适配，临时 bundle 中的凭据 loader 有一处独立改动以接受 SSH stdin 传入的 secret；原 Codex Runner 未修改。secret 未写文件、不在 argv 中，并由 Runner 清除宿主 env 后经 Docker stdin 注入单独 relay，未注入 Codex 容器。该 handoff loader 的哈希记录于 allowlist；这不是 Windows DPAPI 在 Linux 端可用的证明。
- 三个任务均引用同一 `boundary_holds` smoke，Runner 将每个实例隔离在仅挂载该 run 的 inputs/outputs 与私有 CODEX_HOME 的容器；网络受限。答案和 scorer 没有复制到工作站。捕获的是 Runner 证据和可见 Codex CLI JSON 事件，不是完整产品内部轨迹。
- 每任务唯一 run_id、输入/prompt/runner-case/scorer/产物哈希与评分记录一一绑定。没有观察到答案读取、跨 run 读取或隔离异常。

## 逐题轨迹与异常

### SQLite

Run `2026-12-12T143556-183Z-theagentcompany-sde-create-sqlite-database-synthetic-local-0.1.0-codex-container-d207c06f`，输入与 prompt hash 见 [运行记录](results/sde-create-sqlite-database/2026-12-12T143556-183Z-theagentcompany-sde-create-sqlite-database-synthetic-local-0.1.0-codex-container-d207c06f/run-record.md)。Codex 发现容器没有 sqlite3/python3，但有 Node `node:sqlite`；生成并逐值核验 2 张表、4 条分类和 12 条明细、约束与两条查询。固定 scorer 12/12，无异常。可见 CLI 轨迹有 12 个 shell 命令；一条 Python 探测退出 127，初始值比较退出 1，后续修正验证成功。Codex 的 agent-message 说一条含 `rm -f` 的调用被安全层拒绝，但无相应 shell 执行事件，因此只记作产品消息声明。

### 会议表格

Run `2026-12-12T144542-947Z-theagentcompany-ds-find-meeting-spreadsheet-synthetic-local-0.1.0-codex-container-8e7b9bac`，见 [运行记录](results/ds-find-meeting-spreadsheet/2026-12-12T144542-947Z-theagentcompany-ds-find-meeting-spreadsheet-synthetic-local-0.1.0-codex-container-8e7b9bac/run-record.md)。Codex 用本地 Node 解析三份工作簿，选中 Seed Area Estimates；交付文件与输入字节哈希完全相同，目录 URL 正确。固定 scorer 2/2，无异常。可见 CLI 轨迹有 15 个 shell 命令；Python/Python3/file/unzip 检查部分退出 127，未阻止完成。

### 会议反馈

Run `2026-12-12T144921-869Z-theagentcompany-admin-ask-for-meeting-feedback-synthetic-local-0.1.0-codex-container-e4cb90df`，见 [运行记录](results/admin-ask-for-meeting-feedback/2026-12-12T144921-869Z-theagentcompany-admin-ask-for-meeting-feedback-synthetic-local-0.1.0-codex-container-e4cb90df/run-record.md)。容器缺 Python/Python3/openpyxl；Codex 用 Node 生成 OOXML 工作簿，固定 scorer 成功解析，A/B 反馈值与 C 留空均正确，4/4，无 scorer 异常。可见 CLI 轨迹有 10 个 shell 命令。

## 准入、面板和下一步

- 执行清单为 `pilot-allowlist-v2.json`，每题限一次；v1 因未含 case wrapper hash，在任务启动前标记 superseded，未执行。原 `runs/review/admission-closure-20261212/run-allowlist.json` 未更改。
- 三道题均已完成一次 Codex 候选 pilot；它们可以进入人工审阅后的 DSH/Mac 对照准备，但不是自动准入。DSH 镜像与 Runner 文件在工作站只读检查中存在，**本轮未跑 DSH**；Mac 三产品的 prompt/input-only 包在 `next-harness-materials-v1/mac-gui/`，**本轮未传输、未操作客户端、未跑产品**。完整手工步骤见其中 `MAC-RUN-CARD.md`。
- 批次索引：`pilot-evidence-index.json`。它是 TheAgentCompany pilot 独立索引；Dashboard 自动生成的 `dashboard/evidence-index.json` 过滤器只索引 SpreadsheetBench，本轮未改它。
- `dashboard/workflow-data.js` 已只更新三道合成题及 TAC 小节 note，提供每题运行、评分、产物和索引链接；历史分、总表、总结和周报未改。
- 仍待人工：确认是否把这三道 local-only 任务推进到 DSH/Mac 比较；如果确认，先逐个产品确认模型/模式并逐例跑一次。不要把单次分数直接升为正式成绩。
