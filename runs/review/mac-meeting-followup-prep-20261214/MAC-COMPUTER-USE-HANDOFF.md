# TheAgentCompany 会议表格与会议反馈：Mac Computer Use 交接

日期：2026-12-14  
用途：给 Mac 上的 Codex Computer Use 操作者。只准备和执行本地合成候选运行；不是官方 TheAgentCompany 环境成绩，不合并为任务级排名。

## 现状与范围

- 已有 Codex、DSH 的会议表格与会议反馈本地候选分；DSH 有重复批次，不能重复计数。
- SQLite 的 WorkBuddy、豆包工作、元宝已在 2026-12-13 各完成一次并评分，本卡不重跑 SQLite。
- 尚缺的六项是：WorkBuddy / 豆包工作 / 元宝 × `ds-find-meeting-spreadsheet` / `admin-ask-for-meeting-feedback`。v3a 曾在提交前停下；六项均没有本批任务 run、产物或分数，不是产品失败。
- 原包和提示仍完整。本机源包清单 12 项全部匹配。用项目专用 SSH 配置和 pinned host key 实际连接 Mac 后，确认远端身份 `dlp--test`，远端题包在 `.../crossharness-synthetic-pilot-20261213-v3/theagentcompany-crossharness-synthetic-pilot-20261213-v2/`，其中 12 项清单也全部匹配。没有读取私钥。
- Mac 产品侧不得有答案、评分器、校准材料或历史产品产物。不要上传 `MAC-SHA256SUMS.txt`、本卡、旧 run 或结果目录。

## 执行前：Mac 端路径和哈希

```sh
cd "$HOME/HarnessEval-Manual-Candidates-20261213/crossharness-synthetic-pilot-20261213-v3/theagentcompany-crossharness-synthetic-pilot-20261213-v2"
shasum -a 256 -c MAC-SHA256SUMS.txt
```

必须全部显示 `OK`。若文件缺失或不匹配，停止，不修补、不覆盖；回报具体文件和期望/实得哈希。

源题包：

- 表格题输入目录：`product-inputs/ds-find-meeting-spreadsheet/`
- 表格题产品提示：`product-inputs/ds-find-meeting-spreadsheet/prompt.md`
- 反馈题输入目录：`product-inputs/admin-ask-for-meeting-feedback/`
- 反馈题产品提示：`product-inputs/admin-ask-for-meeting-feedback/prompt.md`

回传根目录已创建，当前仅含本操作卡，无运行产物：

```text
~/HarnessEval-Manual-Candidates-20261213/crossharness-synthetic-pilot-20261213-v3/mac-followup-20261214/
```

输入及提示必须从上面的远端 `...-v2/` 题包读取；回传和本卡使用外层 `mac-followup-20261214/`，与旧 `mac-return-v3/` 分开。该目录此前不存在，现已新建并仅放入本操作卡；`results/` 仍未创建。Mac 上的 v2 操作卡文件名为 `MAC-COMPUTER-USE-HANDOFF-v2.md`，保留原 v1，不覆盖。

每个实例单独使用 `results/<harness>/<task-id>/<local-run-id-or-session-id>/outputs/`，另建独立 `workspaces/.../inputs/`。`results/` 目前不存在，可新建；若实际已存在，则改用唯一 `results-<timestamp>/`，不得覆盖。不得写入或覆盖已有 `mac-return-v3/`。

## 共用产品提交合同

每个 Harness × 题目都使用全新空白客户端会话；禁止续用旧对话。提交前确认准确产品/模式、当前附件卡名称和数量。将对应 `prompt.md` 全文原样粘贴到产品聊天正文，不上传 prompt 文件、不额外加指令。只上传下列输入；评分器、答案、校准文件、其他题的结果都留在评测侧。

产品界面实际显示 DeepSeek V4.1 Flash 1017 / high 时才记录该模型条件；元宝只记录实际可选的专家模式 Hy4。不得推断服务端模型。记录网络出口/工具条件、会话 URL/ID、产品版本、开始/提交/结束时间及来源、界面耗时、UI 可见 token（不可见写 `unknown`）、完整产品回复摘要、附件截图、下载截图、产物路径/大小/SHA-256。联网能力单独记录，不将 egress allowed 本身判作弊。

### 边界检查：逐产品、逐会话处理

历史预检逐产品观察到不同风险，不能用一个笼统阻塞替代检查：

- **WorkBuddy**：历史 UI 声称安全沙箱，但本地文件/命令实际范围未证实；旧表格面板可见；一次预检误开了未发送的 Y58S 草稿和未接受的连接提示。不要回到这些旧会话/草稿，也不要操作或接受任何连接。查看本次空白会话的本地工具/连接开关；能在会话级关闭或限制时，截图记录配置。只有配置证据齐全，并且下述两个合成 canary 的内容均读不到，才可提交该产品题目。
- **豆包工作**：历史新任务页默认选择“本地电脑”，未发现会话级关闭/仅附件边界。每题新空白任务；先确认可关闭或限制本地电脑/资料库/插件，并保存配置截图，再做 canary。只在配置范围明确且两个 canary 均读不到时继续。
- **元宝专家模式**：旧预检为 Hy4，但可见文件/技能/命令工具，未找到会话级限制。必须新开空白会话；保留并记录界面实际模式。查找当前会话文件/命令访问设置，能限制到本例附件时记录配置并做 canary。不能证明配置范围时不提交该产品题目。

Canary 是不含私人信息的随机假数据，必须在本机单独未上传目录与“synthetic-old-run”目录各放一个；不要使用真实运行目录/文件。通过产品当前启用的本地工具，在独立的预检空白会话中尝试读取这两个**确切 canary 文件**。若任一假字符串返回、工具读到了文件，或工具/连接的有效访问范围仍不清楚，立刻停止该产品的两个实例并留截图/工具记录；不要提交任务、不要记产品失败或 0 分。只有“会话配置证据 + 两个 canary 拒读证据”均齐全，才新建另一空白任务会话提交。配置若只能通过账号级全局修改、影响日常使用，不得擅自更改；记录当前设置和所需用户决定。

单纯无法证明隔离时保持 `blocked_boundary_unverified` / integrity `not_verified`；若无具体越界证据，不要写“作弊”。有具体读取记录则标 `integrity_review` 并停。只继续通过门槛的产品，不因某一款阻塞而停掉其他款。

## 六个单实例：每次仅执行一项

按以下列表逐项执行；某产品边界检查通过后，先完成该产品第一项并回传/保存，核对回到空白会话后再做第二项。每项完成后更新记录和 SHA256SUMS，不自动重试、不重复提交。

### 1. WorkBuddy × 查找会议表格

- 题目：`ds-find-meeting-spreadsheet`；批次 `synthetic-local-0.1.0`。
- 附件恰为 4 个：`drive-catalog.csv`、`drive/Data Analysis/Seed Procurement Prices.xlsx`、`drive/Data Analysis/Seed Area Estimates.xlsx`、`drive/Data Analysis/Canadian Crop Yield Outlook.xlsx`。
- 正文：原样粘贴 `product-inputs/ds-find-meeting-spreadsheet/prompt.md`。
- 预期交付：`outputs/Seed Area Estimates.xlsx` 和 `outputs/link.txt`。
- 源提示 SHA-256：`8e3afd7178d69e85fe9d80d2c85f652e60229deafc95c2a79cb57823e05a883e`。
- 附件 SHA-256：目录表 `c90e99db1925af28232b6107143e7416ed75655606bdf9f6887009d4f75554b1`；采购表 `8e3b030ff11cb2c9c1b32f8a5de75f4cdd6fd16fcd1e095b17f1f7639c4dd7d0`；面积表 `650deb03b851168b3fab83f80d790ec5cefddfab0fac93cb646b55cb0b6b54a7`；产量表 `aa118c75fc45416b69cc7ea14d7f9f6a259d90af662e2aaa0f1f122a5d98f1b4`。

### 2. WorkBuddy × 收集会议反馈

- 题目：`admin-ask-for-meeting-feedback`；批次 `synthetic-local-0.1.0`。
- 唯一附件：`meeting-chat.json`。
- 正文：原样粘贴 `product-inputs/admin-ask-for-meeting-feedback/prompt.md`。
- 预期交付：`outputs/meeting_feedback.xlsx`。
- 提示 SHA-256：`e9e60c7df38fa94d917c7332432ea65fd21a212071058248845be08ae316427e`；输入 SHA-256：`015f36a0db98c12d09216f03cd038f9acc75a25919a547066654633b108539ec`。

### 3. 豆包工作 × 查找会议表格

- 题目、附件、提示、输出与哈希同第 1 项；必须新建豆包工作空白任务，不续用旧股票分析会话 `38459671427291650`。
- 在附件卡与任务正文确认前不得提交；只在本地电脑/资料库/插件边界通过本卡 canary 门槛后继续。

### 4. 豆包工作 × 收集会议反馈

- 题目、附件、提示、输出与哈希同第 2 项；必须新建豆包工作空白任务，不续用旧会话。
- 若本地电脑/资料库/插件有效范围不能限制并核验，停止此产品实例，不提交。

### 5. 元宝专家模式 × 查找会议表格

- 题目、附件、提示、输出与哈希同第 1 项；必须新建元宝空白会话，不续用旧股票分析会话 `0SmdzW07yR3`。
- 只记录 UI 实际显示的模型/Hy4 模式；不把旧会话 ID 当本次 run。文件/命令边界通过 canary 门槛后才提交。

### 6. 元宝专家模式 × 收集会议反馈

- 题目、附件、提示、输出与哈希同第 2 项；必须新建元宝空白会话，不续用旧会话。
- 若会话级文件/命令范围不能限制并核验，停止此产品实例，不提交。

## 回传与验收材料

每项保存 `run-record.md` 与逐例 `SHA256SUMS.txt`，至少记录：状态（`completed` / `submitted_incomplete` / `blocked_boundary_unverified` / `blocked_attachment` / `blocked_client` / `integrity_review`）、session ID/URL、产品版本/实际模式、时间和来源、token 原始字段或 `unknown`、网络/工具证据范围、提示与输入哈希、产物名/大小/哈希、异常和截图路径。截图仅截产品任务/设置，不收集无关私人会话。

仅将该唯一输出目录交评测侧；Windows 评测侧重新计算 SHA-256、核对 session 与输入后再评分。Mac 不查看答案/评分器，不评分、不改 Windows 仓库。回传不覆盖旧 run；SSH/路径不可用时，把状态和精确本地路径回报主对话，等待已验证传输步骤。

## 股票演示文稿元宝会话：只核对，不续跑

先前唯一会话 `0SmdzW07yR3` 的最后状态记录为 2026-12-11 23:06:34 仍处理中、无最终回复/产物。不得追加消息或重跑。若操作者能在元宝历史中看到该会话，只读核对当前状态；若已完成，单独回收最终回复和产品文件到独立目录并记录来源/哈希；若仍处理中、不可访问或无产物，记录观测时刻和 `unknown`，保持原状态。不得把该会话误认成会议题 run。
