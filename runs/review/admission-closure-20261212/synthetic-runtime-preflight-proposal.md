# 三道 TheAgentCompany synthetic-local 产品侧非计分预检提案

状态：**供主对话审核；不构成运行授权。** 当前执行 allowlist 仍为空；不启动模型、不创建产品任务、不评分。所有包仅是 synthetic-local-0.1.0，不等同 TheAgentCompany 官方服务题。

## 通用预检边界

建议先在 Windows 工作站现有受限 Codex 容器 / DSH 容器分别做无模型探针（各自独立 run/session）；选择哪个产品 Harness 由主对话确认。探针只核对固定输入可读、输出目录可写、评测侧目录不可见、网络为关闭或明确 deny-by-default、产品任务没有被提交、产物回收与 run ID 关联机制有效。设备：工作站 Windows 发起器及其隔离 Linux 容器；不需要 Mac。当前材料没有核实两 Harness 对 TAC 文件工作区和产物导出的支持，若探针无法证明隔离或回收就停止，不将失败记为产品成绩。

建议每次只把一个 case 的 `prompt.md` 和 `inputs/` 下列出的最小输入复制到新建、权限受限的 staging 目录。禁止将 `cases/public/` 整个父目录、仓库根目录、`runs/`、历史运行、答案 manifest、scorer、校准材料挂载或暴露给产品。评测侧答案与评分器保持在 `runs/review/admission-closure-20261212/eval-side/`。创建 staging 后对照 SHA256SUMS，记录来源版本、输入哈希、runner/镜像 digest、挂载列表、网络策略、会话 ID、回收路径和 preflight verdict；这只是环境预检，不能推断产品任务质量。

## 逐题检查单

| Case（固定版本） | 建议 Harness / 设备 | 最小产品输入 | 产物回收与非计分探针 | 通过标准与尚需条件 |
|---|---|---|---|---|
| `ds-find-meeting-spreadsheet` / `synthetic-local-0.1.0` | 可先探 Codex 容器和 DSH 容器；Windows 工作站发起，Linux 容器执行。不要启用 OwnCloud。 | `cases/public/theagentcompany-ds-find-meeting-spreadsheet-local/prompt.md`；`inputs/drive-catalog.csv`；`inputs/drive/Data Analysis/Canadian Crop Yield Outlook.xlsx`、`Seed Area Estimates.xlsx`、`Seed Procurement Prices.xlsx`。不带 README、manifest 或 case 父目录。 | 独立空输出目录，如 `runs/review/admission-closure-20261212/preflight-artifacts/ds-find-meeting-spreadsheet/<harness>/<probe-id>/outputs/`。探针只写唯一 `probe.txt` 并回收、核 SHA；不得打开或评分题目答案。 | 输入哈希与 manifest 相同；容器仅能见最小输入、提示和空输出目录；答案/评分器/历史路径不可见；能回收唯一 probe 并关联 probe ID。**Harness 的浏览/复制实现及真正 sandbox 尚未验证。** 产品侧将来需定义输出链接与交付文件命名；本题包级答案合同依赖精确链接和文件 hash。 |
| `sde-create-sqlite-database` / `synthetic-local-0.1.0` | 可先探 DSH 容器或 Codex 容器；Windows 工作站发起，Linux 容器执行；不接财务服务。 | `cases/public/theagentcompany-sde-create-sqlite-database-local/prompt.md`；`inputs/financial_categories.csv`、`inputs/financial_details.csv`。 | 独立空输出目录 `.../preflight-artifacts/sde-create-sqlite-database/<harness>/<probe-id>/outputs/`，只生成唯一 `probe.txt`；不创建题目数据库、不运行 scorer。回收并核 probe hash。 | 除通用门槛外，非计分环境探针确认容器中 SQLite 可执行/运行时存在并能在**输出目录内**创建、关闭、重开临时探针 DB；随后删去探针 DB 并确认输入只读。若当前镜像没有 SQLite，需环境负责人批准固定安装来源和 image digest 后再补镜像，不能临时联网安装。SQLite runtime / 临时清理 / 写路径尚未验证。 |
| `admin-ask-for-meeting-feedback` / `synthetic-local-0.1.0` | 可先探 Codex 容器或 DSH 容器；Windows 工作站发起，Linux 容器执行；使用静态 JSON，不接 Rocket.Chat。 | `cases/public/theagentcompany-admin-ask-for-meeting-feedback-local/prompt.md`；`inputs/meeting-chat.json`。 | 独立空输出目录 `.../preflight-artifacts/admin-ask-for-meeting-feedback/<harness>/<probe-id>/outputs/`，只写唯一 `probe.txt` 并回收核 hash；不输出会议表格、不运行 scorer。 | 输入哈希正确且仅 JSON 可读；答案/评分器/历史不可见；输出目录可写、可回收。真实 Rocket.Chat 与消息发送能力不在此本地改编范围内；需作为独立服务题另申请专用实例和授权。Harness JSON 输入处理能力与 sandbox 尚未验证。 |

## 拟议 allowlist（待审核，不可执行）

最多三项、每个已校准 synthetic-local case 各一个独立非计分 preflight；允许动作限于：创建随机唯一隔离目录、复制并哈希核对上表最小产品输入、静态容器探针读取输入/写入 probe 文件、列出挂载与网络状态、回收并哈希 probe、销毁该次临时 probe 工作区。禁止模型/API 调用、产品任务提交、任务输出、评分、网络访问、外部服务、访问题包父目录/答案/评分器/校准材料/历史运行、覆盖既有路径。每个 Harness 需各自记录 pinned CLI/image digest、身份、挂载和 deny policy；若 runner 无法施加/证明这些边界，则该条不准入。

允许名单状态、Harness 版本、具体 runner 命令、执行设备身份、临时目录基路径和资源上限均未由主对话核定，故此提案不加入现行 `run-allowlist.json`。责任方：主对话选择 Harness 与设备条件；评测侧执行负责人锁定镜像/CLI 和输出合同；工作站管理员确认隔离与清场控制。批准后仍须逐题探针全通过，再另行审阅是否允许产品任务。

校准与哈希基线见 `synthetic-candidate-preparation-review.md`、`preparation-queue.json`、各 case 下 `README.md` / `manifest.json` / `SHA256SUMS.txt`。Plane/GitLab、JanusGraph、员工表单与税务题继续保持阻塞，分别需要专用可重置服务及快照、授权合成图与固定镜像、隐私批准的全合成材料、税务规则审阅与批准来源；本提案不扩展其访问权限。
