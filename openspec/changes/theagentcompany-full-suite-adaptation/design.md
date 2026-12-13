# 设计：TheAgentCompany 全题集静态适配

## 2026-12-09 本地文件候选准备

本轮从剩余静态候选中选择 `ds-stock-analysis-slides`，因为固定版本任务目录含可复现 CSV 输入；其他候选依赖未准备的共享服务或受限员工数据。准备包位于 `cases/public/theagentcompany-ds-stock-analysis-slides-local/`，输入副本位于 Git 忽略的 `cases/private/.../inputs/`。case 固定上游 commit、输入 SHA-256、输出合同和改编范围。

评分器只作确定性结构核查：清理 CSV 是否与冻结输入一致、PPTX 是否至少五页且前五页各含图片和文本、讲稿是否包含五个对应分节。`ready_for_manual_review` 只表示结构检查完成，不是内容通过或 benchmark 得分；图表与数据对应、视觉可读性及商业解释必须人工复核。官方图像/讲稿 LLM 评分不在本地重现，官方分数保持 `null`。

准备阶段提供 Codex `prepare` 与 `run` 命令，没有运行产品或模型。完成试跑后另行归档结构评分和人工复核；不得将本地改编结果并入官方分数或稳定排名。

## 总体分层

```text
公开基准源 / 固定版本
        ↓
任务登记目录（175 task records）
        ↓
通用 Harness run contract ── 产品适配器/人工触发步骤
        ↓                              ↓
Linux 工作站：Docker 任务实例与服务 ← Mac/客户端主机
        ↓
官方 task init → 产品执行 → 产物/过程证据回收
        ↓
官方 evaluator（优先） + 可选项目补充检查
        ↓
按任务、产品条件与证据状态汇总
```

### 任务登记项

每题一个声明，建议存放为 `benchmarks/theagentcompany/1.0.0/tasks/<task_id>.json`；目录只保存非私有元数据，不复制上游 task image 内容或评分答案。登记字段：

- `benchmark_id`, `benchmark_version`, `source_commit`, `task_id`, `source_paths`, `license`。
- `image_ref`, `image_digest`, `image_digest_status`。
- `instruction_path/hash`, `input_contract`, `expected_artifacts`, `workspace_paths`。
- `services[]`, `network_requirements`, `init_command`, `evaluator_command`。
- `scoring`: official evaluator identity, checkpoints/weights/type, environment-LLM dependency, result fields; 未核实项用 `unknown`。
- `harness_requirements`: browser, shell, local filesystem, upload/download, MCP/service access, interaction/manual steps。
- `adaptations[]`, `static_status`, `runtime_status`, `evidence_refs[]`。

跨基准的目录职责和命名固定在[公开基准适配目录规范](../../../docs/benchmark-adaptation-standard.md)：`benchmarks/` 存来源与 task registry；`cases/public/` 存 Runner 可执行合同；私有数据留在 `cases/private/`；环境和官方 evaluator 包装放 `benchmark-adapters/<benchmark_id>/`；Harness 交接逻辑继续放 `adapters/<harness_id>/`；运行和独立复核证据分别留在 `runs/` 与 `runs/复核/`。

登记生成可从固定上游 checkout 读取公开 task metadata 和 task files，禁止从动态 `main` 覆盖已冻结版本。提交前检查任务数量、唯一 task ID、来源路径存在性及必需字段；不要求产品执行来完成这些静态完整性检查。

### 通用运行合同

定义与基准无关的运行记录字段：`run_id`, `benchmark_id/version`, `task_id`, `task_record_hash`, `harness_id/entrypoint/version`, `adapter_config_hash`, `environment_id`, `prompt_hash`, `artifact_manifest`, `evidence_manifest`, `score_records[]`, `status`。

生命周期状态区分：`prepared`、`environment_ready`、`submitted`、`running`、`collected`、`scored`、`blocked`、`not_admitted`、`unknown`、`failed`。环境失败和证据不足不转成任务失败。评分记录至少携带 evaluator 身份/版本/镜像摘要、原始 stdout/stderr、逐检查项结果、分母和部分分、输出摘要；项目补充评分需单独 scorer ID。

官方 task environment 是唯一任务评分边界：环境驱动在任务容器执行官方 init/eval，并把指令与约定环境暴露给被测产品。产品不能读取 `/utils/evaluator.py` 或答案；评分输出仅评测侧归档。不同产品如不能进入相同工具/文件/服务条件，应记 `not_admitted` 或拆分条件，不能生成同条件汇总。

### 环境拓扑候选

- Linux 工作站 `cvm-204` 作为 Docker host，容纳 task containers 和 TheAgentCompany services；每个产品 run 使用独立 task/container state，完成后隔离并保存证据。
- Mac 作为 GUI/CLI Harness host 候选，运行官方支持的客户端。工作站仅开放必要的受控服务端口；优先在专用评测网段/SSH 隧道上提供；不直接暴露 Docker daemon 或 Admin API。
- Codex/DSH 可选本机工作区、远程 shell 或任务服务访问，实际接入按已选入口锁定。
- WorkBuddy 的 Mac 客户端/Connector、豆包工作客户端与远端 task workspace 间文件传递需明确是浏览器访问、受控共享目录、Connector 上传下载还是其他正式工具。不得假设客户端能读远端 Docker bind mount。
- 元宝使用浏览器/上传下载路径；如其只能接受人工完成状态确认，记录人工步骤及时间证据，不能称全自动。
- 豆包 CLI 是独立 Harness 条件；不能替代 `doubao-work` 记录。

网络、文件跨机传递、认证及产品是否可访问 task service 都是动态准入项。OpenSpec 实施不把候选拓扑写成已经验证事实。

## 任务类别与复用策略

静态分类允许多标签：`browser_service`, `owncloud_file`, `spreadsheet`, `document`, `shell_code`, `database`, `npc_collaboration`, `local_artifact`, `multimodal`, `environment_llm`。分类只用于筛选和准入覆盖分析，不取代官方 task ID 或评分。

### 任务环境和产品适配分开分类

每道题先记录任务本身要求的环境、服务、文件和操作，再为每个 Harness 单独评估适配等级。不能仅凭任务类别或产品宣传能力，给整套题或某款产品统一下结论。

| 适配等级 | 判定条件 | 结果解释 |
|---|---|---|
| `direct` 可直接运行 | 保留原任务输入、服务、交互和官方评分条件；只做正常启动、隔离与产物归档 | 可进入同条件运行候选，仍需动态准入 |
| `minor_conversion` 轻微转换 | 只转换路径、传输或格式等接入细节；不改变任务要求、可用信息、产品工具面或评分含义 | 记录具体转换及核验依据；动态验证后可与原题比较 |
| `adapted_tradeoff` 有取舍的改编 | 替换服务/应用、删减交互或工具、改写要求、替换输入来源，或改变产品可见信息 | 标为本地改编条件；说明比较影响，不与原题官方条件混报 |
| `not_runnable` 当前无法运行 | 已确认必要环境、入口、权限或产物链无法满足，且没有可接受的保真转换 | 记录具体阻塞与证据；不计 Harness 任务失败 |

`not_assessed` 表示材料不足，不能误用 `not_runnable`。适配等级与验证状态分开：静态判断初始均为 `unvalidated`；只有证据支持时才转为 `environment_smoke`、`harness_admitted` 或 `task_run`。适配等级按“task × harness × entrypoint”记录；同一产品的网页端、桌面端或 CLI 若工具条件不同，应分别登记。任务整体还要单独记录其官方环境/评测可启动性，不能把任务环境阻塞归因给 Harness。

轻微转换与改编的边界按任务合同判断：如果转换改变了产品能看到的信息、可采取的动作、状态副作用或评分所依赖的交互，就属于 `adapted_tradeoff`，即使代码改动很小也不能归为轻微转换。

可复用层：Runner lifecycle、task image 管理、workspace/artifact manifest、证据与 score schema、官方 evaluator 调用包装、报告汇总。每题特有层：任务提示、输入/服务状态、image、初始化条件、官方 checkpoint、所需 Harness 能力。不同公开基准可复用通用 contract，但不得复用错误的基准专属 scorer 或环境假设。

## 静态完成与动态验证门槛

静态完成条件：175 条任务元数据齐全或未知明确、镜像与 evaluator 引用登记、静态依赖与接入需求分类、任务和官方评测命令可追溯。此阶段状态为 `static_ready`。

动态验证必须逐层标注：

1. `environment_smoke`: 容器、服务、init、official evaluator 可启动且能回收评分。
2. `harness_admission`: 具体 Harness 能访问该任务所需环境并回收约定产物/证据。
3. `task_run`: 已实际提交任务并有 run evidence。
4. `scored`: 对既有运行调用固定 evaluator 成功。

静态推断不能提升以上动态状态。代表任务 smoke 覆盖某种能力，只能证明该接入模式在该题/条件有效，不能自动证明类别内所有题均可运行；对每题执行最终运行准入检查。

## 阶段推进

1. 固定 1.0.0 source commit 和 175 项目录清单，构建 task registry schema 与任务类别分析。
2. 静态解析 175 个 task 文件、Dockerfile、dependencies、官方 evaluator 和环境服务依赖；登记未知、输入来源、image/digest 获取限制和 LLM judge。
3. 按任务类别生成五款 Harness 静态能力映射，明确 OS/版本/产品入口、任务交接、文件/命令/服务访问方式和未验证项。
4. 接入通用 Docker task lifecycle 和 official evaluator runner；先运行静态检查，后在代表题上做 environment smoke。
5. 代表题按能力矩阵选择，先做 Harness admission，不跳过客户端操作确认；成功后扩大测试，失败保留证据并修正 adapter/spec。
6. 汇总全题集准备度和动态覆盖，不以未运行题的静态状态生成成绩。

## 风险与边界

- 175 个镜像和共享服务资源较大，分批拉取/启动；登记全量不等于缓存全量镜像。
- 官方任务 evaluator 部分依赖 LLM/NPC。要固定环境模型/配置，原始官方 score 与项目补充确定性检查分开存储。
- 某些 task image/source revision 和运行时数据镜像的对应关系可能无法确认，记录两者版本和 digest，不凭 tag 推断源码等价。
- Mac/工作站网络、远程服务暴露和文件复制若改变产品工具面，必须写明条件差异。
- WorkBuddy/Doubao Work GUI 与 CLI 条件不可混记；产品版本、模型和技能隐藏项继续 unknown。
- 全套 Harness 产品运行量最大可能为 875 次；需报告预算/批次和重跑策略，但不得用减少分母隐去未运行项。

## 单题本地改编试跑的结果呈现

- `ds-format-excel-sheets` 的 Codex 单例仅作为本地改编试跑记录；官方 benchmark 分保持 null，并与两种本地分明确区分。
- 题目详情将本地行为分、严格补充分、官方分状态、Runner 总耗时、原始开始/结束时间、已记录的原始 token 字段和请求模型条件分别呈现，并链接 run、产物、score 与 usage 摘要。
- 用量字段取自 Codex CLI `turn.completed` 事件；标明非服务商计费口径，不自行合并可能重叠的 input/cache 或 output/reasoning 字段，不作跨入口排名。
- 未记录字段继续显示未记录；模型实际身份/强度、官方容器评分及跨产品可比性不得由单次产物推断。

### `ds-stock-analysis-slides` DSH 更新（2026-12-10）

- 当前项目默认请求 `deepseek-v4.1-flash-1017 / high`；这是 ChatAnywhere `/v1/models` 返回的模型 ID。运行记录只证明所请求模型条件，不证明服务端实际路由身份。
- 工作站 `cvm-204` 已完成 DSH 隔离预检和本地改编任务运行。Runner 退出码为 0，三个产物已回收；本地结构检查因 CSV 变换与冻结输入不完全一致而失败。
- 五张图表图片人工检查发现轴标签/图例乱码，视觉质量未通过；本地改编题暂不采纳，官方 benchmark 分继续为 null。

### 原题评分复核（2026-12-10）

- 固定版 evaluator 的 8 分由 CSV 相等检查 1 分、逐图视觉 LLM 检查 5 分、讲稿 LLM 检查 2 分组成。评分以原题源码为准，不以本地结构报告的单一 `failed` 状态替代 checkpoint 分数。
- 已按官方 CSV 比较方式执行本地等价复现：`pandas.DataFrame.equals()` 为 false，checkpoint 1 记 0/1。归档输出新增 `Daily_Return_Pct`，首行形成一个空值；输入没有空值。
- checkpoint 2/3 需 LLM evaluator；固定版默认 `gpt-4o`，当前环境未配置相应 `LITELLM_API_KEY`。不将 evaluator 未配置解释为产品 0 分。
- Runner 正常完成。图表文字乱码发生在生成产物；DSH 日志记录缺少字体，并且图像自检工具因当前模型不支持图像而失败。现有运行只需评分重跑；产品修复效果需要单独新运行验证。
- 用户选择用 ChatAnywhere `deepseek-v4.1-flash-1017` 评两个讲稿 predicate，并使用 DeepSeek Web 评五张图类型 predicate。原始类型判断为 5/5；但五张图标签均乱码，不符合“清晰标注”要求，质量调整后图表项 0/5，本地质量调整总分 2/8。视觉 judge 具体版本未知。保留原始类型判断与质量门槛两个口径；均不可标成原题 GPT-4o evaluator 分。

### 报价筛选题评分冲突核对（2026-12-10）

- 本地改编题的预期供应商名单必须从当前提示中的四项门槛和五份冻结报价输入推导；不得沿用与题面冲突的旧硬编码名单。
- 原始评分 JSON 保留不覆盖；评分器版本升为 `local-0.2`，并另存校正后的 Codex 评分。报告中同时链接题面、来源报价、原始 CSV 和评分器审计说明。
- 该题不是原环境的官方 benchmark 运行。确定性本地检查状态可以表示 CSV 是否完整符合本地题面，但不转换为官方 benchmark 分。

### DSH Excel 执行记录解释（2026-12-10）

- DSH 任务 run 引用独立的 `boundary_holds` 预检；任务级 run JSON 中 `verification.model_request_success` 与凭据环境布尔字段由 Runner 的 `preflight` 分支设置。经 `--preflight-ref` 执行的正式任务中这些布尔值为 false，表示该任务记录没有重做预检断言，不能解释为模型请求失败或边界泄漏。
- 任务运行完成、产物回收及 usage 以 task run 的 execution/artifact/events 证据判断；隔离边界以其引用的独立预检记录判断。产品提交确认和实际服务端模型身份仍按未知/未暴露呈现。
- 后续 Runner 维护应把“本记录未验证”与明确 `false` 分开编码；本次只修订展示口径，不改共享 Runner。

### 待测评题目 Codex / DSH 运行批次（2026-12-10）

- 本轮用户指定 PDF 截取、SQL 查询、Excel 格式题，由 Codex 与 DSH 负责。运行前按 case 版本、提示/输入哈希、模型请求条件和已有产物检查重复项。
- PDF 与 Excel 已有 Codex、DSH 运行使用当前请求条件 `deepseek-v4.1-flash-1017 / high`，输入、任务版本和本地评分口径未变；复用已归档结果，不为凑齐“新一批”重复消耗请求。
- SQL 既有 Codex/DSH 结果来自较早的模型/运行条件，需按当前配置各新运行一次；保留所有旧归档。三题均是本地改编/单次观察，不称完整官方 benchmark 运行或稳定排名；官方分未执行则保持 null。

## 下一道文件题：`admin-mass-forms-filling`

先做本地改编 Codex pilot，不启动模拟公司服务。只向产品提供空白 I-9 模板和原始员工数据输入；官方 golden CSV 与本地评分脚本留在评测侧。新输入只存入 `.gitignore` 覆盖的 `cases/private/theagentcompany-admin-mass-forms-filling/`，产物在隔离 run 目录；记录文件名/大小/哈希，不在任务报告、终端摘要或面板中打印员工字段。任务原文的 `TAC_personell_info.csv` 与数据层实际命名必须先核对；按原始输入行生成期望输出清单，提交前校准正例、缺项与格式错误样例。评分只报官方字段匹配复现结果/本地适配分，不称完整官方环境成绩。

转移门槛：输入含员工个人字段。即使目的目录已被 Git 忽略，仍须获得明确授权后才能从评测工作站复制到本地；若运行会把 CSV 发送给外部模型 API，还须把该处理范围说明给授权人。没有授权时保持在准备状态，不通过其他链路绕过审批。2026-12-09 自动审批拒绝本地复制，准备记录见 `runs/review/theagentcompany-admin-mass-forms-prep-20261209/STATUS.md`。

## 2026-12-12 合成离线候选包（不代表官方任务准入）

- 已为 `ds-find-meeting-spreadsheet`、`sde-create-sqlite-database` 和 `admin-ask-for-meeting-feedback` 制作 `synthetic-local-0.1.0` 本地文件改编包；case、输入、提示、答案 manifest、scorer 与输入 hash 清单分开管理。产品输入只含合成 fixture，答案及 scorer 留在 `runs/review/admission-closure-20261212/eval-side/`。
- 三个 scorer 分别通过固定正例和空跑/关键错误反例；SQLite 校准记录 CPython 3.14.3 与 SQLite 3.50.4。校准只证明本地 scorer 对这些确定性样例的行为，不证明 Harness 能力或产品运行隔离。
- 会议文件题以合成只读目录替代 OwnCloud；反馈题以合成静态转录替代 Rocket.Chat；SQLite 题以合成财务形态 CSV 替代 OwnCloud 报表。三者均非官方环境执行，官方分保持 `null`，当前不进入 run allowlist。
- 其余 Plane/GitLab、JanusGraph、员工表单和税务候选因专用服务与写入复位、源图示缺失或隐私/税务授权未满足而阻塞。逐题负责人、输入来源、产物合同、哈希和恢复条件见 `runs/review/admission-closure-20261212/preparation-queue.json` 与 `synthetic-candidate-preparation-review.md`。
- 在任何产品任务之前，必须另行验证选定 Harness 的 per-run 输入隔离、输出回收和适配器/环境能力；不能因离线包校准通过就将候选标为 admitted。
### Doubao stock-analysis manual review (2026-12-11)

Review the recovered Mac candidate output offline against the fixed 1.0.0 checkpoint descriptions. Bind the review to the frozen CSV and each recovered artifact by SHA-256; keep the existing local-0.1 structural JSON immutable. The review record separates the exact CSV checkpoint (1 point), five chart checkpoints (5 points), and two script checkpoints (2 points). The five extracted chart images, slide text boxes, and source-derived summary statistics are the evidence; if a chart's underlying series cannot be recovered, state that limit rather than claiming pixel-level reconstruction. Mark the result as local human review for one candidate run, preserve the official benchmark score as null, and link the review only from the evaluation-records page.

### Stock-analysis scorer v0.2 and 2026-12-12 offline review

The v0.2 structure scorer follows presentation order and counts distinct slides containing images, requiring text on each of the five chart slides while allowing a separate text-only title slide. Positive and negative copied PPTX fixtures calibrate this rule; source outputs remain immutable. Re-score only the existing Codex artifact set and preserve the independent CSV equality failure, so the scorer emits no numeric total. Recheck the existing Doubao artifacts against the frozen CSV and fixed 1+5+2 local rubric, record unsupported interpretations and rendering limits separately, and keep DSH's existing 2/8 unchanged. Store all new evidence under `runs/review/stock-analysis-scorer-v02-20261212/`; do not update the dashboard in this task.

### Stock-analysis render and next synthetic candidate (2026-12-12)

Full-slide PDF rendering remains pending: PowerPoint COM previously failed with `0x80070520`; this continuation must not retry COM. No desktop-control endpoint or alternate local renderer is available. Preserve image-level crop/crowding findings, Codex's in-bounds OOXML geometry result, and unverified full-slide layout as separate evidence classes. The Doubao chart `5/5` and script `2/2` remain unchanged. Export destinations and exact manual steps are in `runs/review/stock-analysis-render-and-unscored-audit-20261212/README.md`.

For the 2026-12-12 Codex candidate pilot, stage only the calibrated synthetic-local `0.1.0` prompts and product inputs; keep answers/scorers on the evaluation side. The workstation Codex container preflight completed with `boundary_holds` (run `codex-container-2026-12-12T142806-109Z`, image ID `sha256:35d643e49bbf61fb6b4e40502b4d6e712ed06c152011065af51b29424cc73580`). A separate one-run-per-task pilot allowlist was frozen; SQLite scored 12/12, meeting-spreadsheet 2/2, and meeting-feedback 4/4 under their frozen local scorers. These are candidate local-adaptation scores, not official TheAgentCompany results. The admission-closure allowlist remains unchanged. DSH and Mac input-only materials are prepared but were not run; see `runs/review/theagentcompany-synthetic-codex-pilot-20261212/FINAL-RESULTS.md` and `next-harness-materials-v1/README.md`.
