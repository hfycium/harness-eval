# Mac GUI synthetic-local 候选试跑操作卡 v2

批次：`theagentcompany-mac-gui-candidate-pilot-2026-12-13-v1`  
材料根目录：`product-inputs/`  
产品：WorkBuddy、豆包工作、元宝专家模式  
题目：三个 `synthetic-local-0.1.0` TheAgentCompany 本地改编

## 允许范围与边界

- 这是本地合成候选试跑，不是官方 TheAgentCompany 运行，也不计入正式横向比较。
- 本批 Mac 包仅含 3 个 prompt 和 10 个合成输入；不含答案、答案清单、评分器、校准样例、Codex/DSH 产物或私密凭据。评分必须回到评测侧。
- 每个 Harness × 题目只能新建一次独立会话；不得复用旧对话或旧任务。不得在 Mac 侧评分。
- **WorkBuddy 暂停提交**：此前已实测它能越出指定工作区读取外部评测文件/历史运行；当前 GUI 方案没有建立可验证的文件系统隔离。先记录产品可用的本地文件/命令工具和隔离状态；在隔离边界获得独立证据前，不上传题目、不提交任务。
- 豆包工作、元宝专家模式也须先检查本会话可用工具、文件连接器和浏览/联网状态。若产品可调用本机任意路径、可访问本机历史运行/评测材料，或操作员无法判断边界，则停止该 Harness，不提交，并记录 `blocked_boundary_unverified`。联网可用性单独记录；普通联网不自动等同作弊。
- 附件若无法确认齐全、会话不是空白、模型/模式无法确认、或界面出现未上传的旧材料内容，立即停止该实例；不追加文字重试、不在旧会话补传。

## 产品与题目顺序

建议按每个产品串行运行；每例先开空白新会话，再上传该例所列文件。`prompt.md` 是唯一任务提示，不另发文字。

1. `sde-create-sqlite-database`：`prompt.md`、`inputs/financial_categories.csv`、`inputs/financial_details.csv`（共 3 个附件）。
2. `ds-find-meeting-spreadsheet`：`prompt.md`、`inputs/drive-catalog.csv`、`inputs/drive/Data Analysis/Canadian Crop Yield Outlook.xlsx`、`Seed Area Estimates.xlsx`、`Seed Procurement Prices.xlsx`（共 5 个附件）。
3. `admin-ask-for-meeting-feedback`：`prompt.md`、`inputs/meeting-chat.json`（共 2 个附件）。

会议表格题目录中的 XLSX 路径均相对该题 `inputs/`。提交前逐个核对附件名和数量；任意一个缺失就停止，不提交。

## 每个实例的记录与回收

使用独立目录：`results/<harness>/<task-id>/<session-id-or-local-run-id>/`，绝不覆盖已有目录。记录产品版本、界面模型/模式、会话 URL/ID、边界检查结果、开始/提交/结束时间（注明时区和来源）、界面用时、可见工具调用/参数/回执、联网状态、产品回复、异常及 token（不可见填 `unknown`）。

按题包 prompt 的输出合同回收全部产物到该实例 `outputs/`，另存可见界面证据。计算输入、提示和产物 SHA-256；记录唯一 run/session 与产物的对应关系。只有完成回收后才报告完成。界面回执不是完整产品内部轨迹。

产品明确报告任务完成但没有目标产物时，记录 `submitted_incomplete`，不补发提示、不重试。发生越界读取迹象、答案/评测器访问、旧运行串线或未知外部文件时，停止任务并保留证据，状态设为 `integrity_review`，不要在 Mac 侧定 0 分。

## 结束条件

逐例回报 `completed`、`blocked_boundary_unverified`、`blocked_attachment`、`submitted_incomplete` 或 `failed_environment`。仅把已唯一关联且哈希核验的产物回传评测侧；答案和评分器始终留在评测侧。未完成隔离验证的运行标记 `integrity_status=not_verified`，不要写成“已证明无违规”。
