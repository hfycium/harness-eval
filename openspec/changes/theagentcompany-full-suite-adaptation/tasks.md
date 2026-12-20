# 实施任务

## A. 上游与登记目录

- [x] 固定 TheAgentCompany 1.0.0 源码 commit `98b68ef82a47690c316f42fddb05baafaab56851`，从该 checkout 扫描到 175 个镜像目录（174 正式评测任务 + 1 `example`）；来源压缩包 SHA-256 为 `9227f57ed34790c3cc76d7398587f600a7d6cf004fd753ff16e8f279f275da86`。
- [ ] 定义并验证 task record JSON Schema，字段覆盖输入/产物、镜像/digest、services、init/evaluator、评分、Harness 要求、改编及状态。（登记生成器已实现字段骨架，尚未完成 JSON Schema 和字段语义校验。）
- [x] 从固定 checkout 扫描全部镜像目录生成 175 条机器可读登记项；`example` 明确排除正式得分；未静态审阅的细项标为 `requires_static_review` 或 `source_indexed_review_pending`，没有冒充已核验。
- [x] 对 175 个任务目录中已登记的 `task.md`、`dependencies.yml`、`Dockerfile`、`evaluator.py` 和 `checkpoints.md` 哈希与固定 checkout 核对；Windows CRLF checkout 按 LF 规范化后 175/175 匹配，结果见 `benchmarks/theagentcompany/1.0.0/source-environment-audit.json`。
- [x] 定义四级任务适配等级及其与静态/动态验证状态的区别；等级按“任务 × Harness × 入口”判断。初步盘点见 `docs/2026-12-04-TheAgentCompany全题适配初查.md`。
- [ ] 对任务唯一性、总数、source path、枚举和必填字段做静态校验；当前已确认任务数为 175，完整 schema/路径校验待做。保存可读任务目录与类别汇总。
- [ ] 标注 SQL 和 Excel 既有本地改编、输入摘要、旧运行引用；不得把它们升格为官方运行结果。

## B. 官方任务执行/评分复用

- [ ] 定义通用 run record、artifact/evidence manifest、score record 和状态转换 schema。
- [ ] 实现或登记 Docker task lifecycle：task image 获取/校验、隔离容器、初始化、任务工作区和受控服务网络。
- [ ] 将官方 `/utils/init.sh`、`/utils/eval.py` 调用包装成统一接口，保留原始参数、环境配置摘要、stdout/stderr、原始 evaluator 输出和逐检查点结果。
- [ ] 处理官方 evaluator 依赖环境 LLM/NPC 的任务；要求显式固定并记录环境 LLM 配置身份，不能泄漏产品答案。
- [ ] 官方 evaluator 无法独立调用或有已知缺陷时，才添加项目补充 scorer，固定版本并与官方分数独立报告。
- [ ] 设计失败/阻塞/未知/未准入边界；镜像拉取、初始化和 scorer 错误不可记作 Harness 任务失败。

## C. 五款 Harness 静态适配矩阵

- [ ] 固定 Harness ID 与入口名称：Codex、DSH、WorkBuddy、Doubao Work、Yuanbao Expert；Doubao CLI 如纳入则使用单独 ID。
- [ ] 静态映射各 Harness 的 OS/版本、prompt submission、浏览器/服务网络、文件读写/上传下载、命令、MCP、产物回收与证据来源。
- [x] 对每个 task record 生成可按 Harness 能力过滤的适配状态；已按当前本地入口合同为 174 道正式题 × 五款入口生成首版逐项适配分类。静态推断保持 `unvalidated`，证据不足的组合保留 `not_assessed`；源文件审阅或实际准入证据出现后须重评。
- [ ] 标记 Mac 客户端与 Linux Docker host 的候选拓扑、端口/文件传递/人工步骤验证项；不写入凭据或将服务绑定公网。
- [ ] 标记客户端不支持的 OS/产品版本和证据缺口；不可用入口拆成独立 harness condition。

## D. 动态准入准备（不代表运行成绩）

- [ ] 按服务/文件/命令/协作/多模态等类别选出代表性 smoke 候选，并记录代表性边界。
- [ ] 对代表题固定任务输入与环境启动合同、官方 evaluator 合同和清理/复位方式。
- [ ] 将当前已有 TheAgentCompany SQL 与 XLSX 格式题映射进同一合同，标清各自适配差异和官方分数状态。（SQL 已映射；XLSX 格式题的评分校准与本地评分器对齐另见 `openspec/changes/format-excel-scorer-calibration/`，官方分仍为 null）
- [ ] 为五款产品准备逐项准入步骤与人工操作提示；需要客户端交互时给出具体操作和 prompt。
- [ ] 定义运行报告：静态覆盖数、environment smoke 数、Harness admission 数、实际任务数、评分数、blocked/not_admitted/unknown 数与重跑数。
- [ ] 在环境、工具面和产品接入合同满足后，按能力类别启动 smoke；静态适配完成不自动启动全量 875 次运行。
- [x] 结合 2026-12-09 文件题结果，从未试跑静态候选中选择 `ds-stock-analysis-slides`；固定 1.0.0 自带 CSV 可安全本地改编，其他候选的服务依赖或输入/评分条件未齐，不误报为可运行。
- [x] 为选中题补齐固定输入副本、来源与 SHA-256、统一产品提示、三个产物路径、确定性结构检查器、人工语义复核范围和隐私留存位置；官方评分保持 null。见 `cases/public/theagentcompany-ds-stock-analysis-slides-local/`。
- [x] 为该 Codex 单例候选提供专用 `deepseek-v4.1-1017 / high` 配置及 `prepare` / `run` 命令；最终准备归档 `runs/自动化/2026-12-09T133217-504Z-theagentcompany-ds-stock-analysis-slides-local-codex-cd012bbc/` 状态为 `not_started`，冻结输入哈希与 case 一致，requested model/effort 与项目条件一致，未启动模型请求。早期录入错误和默认模型不符的准备归档均已保留并标 superseded。
- [x] 提供该题的 DSH `deepseek-v4.1-1017 / high` 本地试跑配置并完成 Runner `prepare`，归档 `runs/自动化/2026-12-09T134111-657Z-theagentcompany-ds-stock-analysis-slides-local-dsh-c3ac5ecc/` 状态为 `not_started`；不表示 DSH CLI、relay 或容器隔离已准入。
- [x] DSH 本地改编运行入口：隔离 Runner 支持仓库内 per-run model patch，并提供先预检、后题目运行的一条命令；`DeepSeek v4.1-1017 / high` 请求条件已配置。运行与本机 Docker/DPAPI/DSH CLI 准入仍待用户在工作站执行，官方 benchmark 分保持 null。
- [x] 从固定 1.0.0 源码核验 `admin-mass-forms-filling` 的输入文件名、字段映射与 17 份输出合同；发现 `TAC_personell_data.csv` / `TAC_personell_info.csv` 命名冲突，并确认官方 evaluator 原始差异日志会包含个人字段。
- [ ] 在获得明确的数据转移授权后，才将候选输入存入 git 忽略私有目录并维护哈希/来源/撤离记录；官方 golden 与评分材料不进入 Codex 可见目录。当前自动审批审查拒绝将工作站上的 I-9/员工 CSV 复制到本地，状态见 `runs/review/theagentcompany-admin-mass-forms-prep-20261209/STATUS.md`。
- [x] 对输入、提示、评分和数据留存均就绪的文件本地改编题执行一次 Codex pilot；`ds-format-excel-sheets` 执行完成、产物已回收，本地行为分 4/4、严格补充分 4/4；运行约 87 秒。Codex CLI `turn.completed` 记录 input/cached input/output/reasoning output 字段，详见 `usage.json`；这不是已核实的服务商计费口径。官方 benchmark 分保持 null。证据见 `runs/isolated/theagentcompany-ds-format-excel-codex-pilot-20261209/README.md`。
- [x] 将本次试跑、评分口径、缺失条件和证据入口同步到题目档案与本地面板；保持其他 Harness 的既有运行状态。
- [x] 选择 `ds-format-excel-sheets` 作为本次安全候选：`admin-mass-forms-filling` 仍受员工数据转移审批阻塞；PDF/报价已做过 Codex 试跑，不重复计为新题。
- [x] 后续候选准备：`ds-stock-analysis-slides` 的 Codex 本地改编题包、评分边界、固定输入和命令已准备；运行与人工语义复核仍待完成。面板同步标为“Codex 试跑包已准备”。

## 2026-12-10 DSH 本地改编试跑

- [x] 按确认的 `deepseek-v4.1-flash-1017 / high` 在评测工作站完成隔离预检；verdict `boundary_holds`。
- [x] 完成 DSH 单例运行并归档 CSV、PPTX、讲稿；Runner 退出码 0，耗时 18 分 12.758 秒。
- [x] 运行本地结构检查并记录失败项：清洗 CSV 与冻结输入不完全一致；PPTX 五页和讲稿五节结构通过。
- [x] 人工预览五张图，发现标注文字乱码；该产物需修复后再决定是否采纳。TheAgentCompany 官方 benchmark 分保持 `null`。

## 2026-12-10 原题 checkpoint 评分复核

- [x] 核对固定版 `evaluator.py` 与 `checkpoints.md`：总分 8，checkpoint 1 为 pandas `DataFrame.equals()`（1 分），checkpoint 2 为五张图视觉 LLM 评审（5 分），checkpoint 3 为讲稿 LLM 评审（2 分）。
- [x] 对归档 CSV 执行 checkpoint 1 同等 pandas 比较：0/1。输入 3735×8 且无空值；输出 3735×8 但列结构不同，新增 `Daily_Return_Pct` 并产生一个空值。
- [x] 将异常定位到 DSH 产物生成/自检：图表 PNG 标签人工预览乱码；日志有缺少系统字体的迹象，且 DSH `read_image` 返回 `IMAGE_UNSUPPORTED_MODEL`。Runner 正常完成并回收产物。
- [x] 提取归档 PPTX 中五张原始图表 PNG，形成单独人工复核材料；人工视觉分与官方 LLM 评分分开标注。
- [x] 按用户选择，使用 ChatAnywhere `deepseek-v4.1-flash-1017` 对讲稿的两个固定 predicate 做文本 judge；均返回 yes，记本地替代评审 2/2，归档原始答案、请求口径和 usage；不标成官方 GPT-4o 分。
- [x] 记录用户使用 DeepSeek Web 对五张图表类型的原始判断 5/5；judge 精确版本未知。按任务“清晰标注”要求另做严格质量门槛：五张均因标签乱码记 0/5。评语中图 4/5 名称有歧义，按图像文件映射为图 4 日收益、图 5 交易量。
- [x] 更新本地质量调整分为 2/8（CSV 0/1、图表 0/5、ChatAnywhere 讲稿 2/2）；保留类型 predicate-only 7/8 与完整任务质量分的区别，不把二者或官方 benchmark 分混为一项。
- [x] 更新 Harness 评测面板中的 TheAgentCompany 股票分析记录：展示 DSH 运行/时间/token、2/8 本地质量调整分、类型谓词原始判断、乱码质量门槛、讲稿替代 judge 与证据链接；同步题目计数说明和 README。
- [x] 校验面板数据脚本语法与 OpenSpec 严格规格。
- [ ] 若以后需要精确复现原题完整 LLM evaluator，再配置其 `LITELLM_MODEL` 与兼容的 `LITELLM_API_KEY`；当前 ChatAnywhere/人工混合分不得替代官方分。
- [x] 决定：当前运行只需重跑评分，不需重跑 DSH。若后续要验证图表/视觉自检修复，另做一次新 DSH 运行并保留本次原始归档。

## E. 文档与后续多基准复用

- [ ] 更新公开测试集候选、五款产品总看板、评测总结和仓库 README，说明这是 175 题静态适配计划与动态验证分界。
- [ ] 为后续其他公开测试集复用通用 run/artifact/evidence/score schema 提供接入说明；保持 benchmark-specific task registry、environment runner 和 evaluator 插件分离。
- [ ] 记录未完成项和准入阻塞，不删除已有运行、探针和研究资料。

## 2026-12-10 本轮未跑项复核

- [x] 按 `deepseek-v4.1-flash-1017 / high` 发起 `ds-stock-analysis-slides` Codex 本地改编试跑；Runner 记录执行 20 分钟后超时，产物未回收、无 usage、无可评分分数。官方 benchmark 分保持 `null`。证据：`runs/自动化/2026-12-10T044352-869Z-theagentcompany-ds-stock-analysis-slides-local-codex-4d3afd14/run.json`。
- [x] 确认同题已有 DSH 单次本地改编运行及本地质量调整分 `2/8`；不代表正式 TheAgentCompany 分数，也不构成稳定排名。
- [x] DSH PDF 试跑已在收到明确运行指示后完成；本轮也按明确授权完成 Excel DSH 试跑，分别保留本地改编评分和官方分 `null`。详见 2026-12-10 执行记录。
- [x] 历史阶段曾按 `local-0.2` 得出名单并另存 Codex 校正评分；此阶段的复核记录保留，但其 SSD 数量解释于 2026-12-11 被独立复核修正，见下文；历史分不覆盖。
- [ ] 后续若重试 Codex 股票题，先限制执行轨迹和脚本生成开销，并确认未完成的进程树已结束；保留本次超时记录，不覆盖。

## 2026-12-10 本轮执行结果补录

- [x] 按用户对超时处理的要求重跑 `ds-stock-analysis-slides` Codex，使用 `deepseek-v4.1-flash-1017 / high`、2400 秒 Runner 限时；18 分 37.368 秒后完成并回收 CSV、PPTX、讲稿。证据：`runs/自动化/2026-12-10T055422-388Z-theagentcompany-ds-stock-analysis-slides-local-codex-56cc9b96/`。
- [x] 执行本地结构 checker：状态 `failed`，CSV 表头和行内容不匹配；PPTX 共 6 页、后五页含图片与文字；讲稿有五节。无合成数字分，官方 benchmark 分仍为 `null`。评分证据：`runs/自动化/2026-12-10T055422-388Z-theagentcompany-ds-stock-analysis-slides-local-codex-56cc9b96/artifacts/local-structural-score.json`。
- [x] 用户在收到私有 PDF 输入会提交至 ChatAnywhere 的说明后要求继续；于工作站完成 `admin-remove-pages-pdf` DSH 试跑。先检查隔离边界 `boundary_holds`，随后 Runner exit 0 并回收产物。此前本机 Docker 不可用；工作站首次预检发现 `USERPROFILE` 默认值错误，显式指定已登记的独立 userprofile 后成功，失败预检未发题目模型请求。
- [x] PDF 本地评分通过：17 页；提取文本与 72-DPI 渲染均匹配输入前 17 页。官方比较器因参考 PDF 第 3 页与源输入冲突未使用，官方分保持 `null`。DSH 耗时 877.888 秒；82 个 `step_end` 记录 input 117,057、cacheRead 4,413,312、output 51,379、totalTokens 求和 4,581,748（含缓存读取，不与其他产品直接比较）。证据：`runs/自动化/2026-12-10T062244-158Z-theagentcompany-admin-remove-pages-pdf-local-dsh-container-07597eec/`。
- [x] `ds-format-excel-sheets` DSH 在工作站 `cvm-204` 运行完成；隔离预检 `boundary_holds`，Runner exit 0，XLSX 已回收。两种本地分均为 3/4：源表值、目标表值和居中检查通过；skyblue 检查未通过，因为 A6/B6、A9/B9、A12/B12、A13/B13、A16/B16、A19/B19 原填充被清除。官方分仍为 `null`。25 个 `step_end` 的 token 总和：input 43,749、cacheRead 702,208、output 21,521、totalTokens 767,478（包含缓存读取）；耗时 244.813 秒，队列分段未记录。模型身份仍以请求条件 `deepseek-v4.1-flash-1017 / high` 记录，服务端身份未确认。证据见运行目录 `runs/自动化/2026-12-10T071526-102Z-theagentcompany-ds-format-excel-sheets-local-dsh-container-532e5099/`。
- [x] 历史 `local-0.2` 审计与评分单独归档，后来发现对 DataCore 的合格判断错误；该结论已由 2026-12-11 独立 PDF 核查 supersede，不改写原始文件。
- [ ] 2026-12-11 独立复核发现题面 SSD 条件仍有歧义，撤回“DataCore 符合”的旧结论：源 PDF 显示 DataCore 仅 4×1.92 TB，少于至少 6 块；CloudTech 8×3.84 TB 在容量下限口径合格、精确 1.92 TB 口径不合格。local-0.3-conditional 八个合成例及缺产物例校准通过；唯一关联 Codex CSV 两种条件分别 passed/failed，总体 ambiguous。历史 local-0.1/0.2 评分保留，全部是本地分，官方分 null。独立记录：`runs/review/vendor-quote-independent-recheck-20261211/README.md`。
- [x] 同步报价题面板卡片为条件结果：DataCore 排除、CloudTech 依解释判定、Codex local-0.3-conditional 并列两种结果且总状态 ambiguous；保留旧分并链接 PDF/校准证据。Codex `adapter_not_admitted` 与 DSH `MISSING_CREDENTIAL` 均无产物，展示为阻塞而非产品失败；无唯一关联产物的其他产品保持未评分。未改原评分或运行。
- [x] 在本机再次对原 Codex CSV 执行 `check_v03.py`；输出与归档 v0.3 评分一致：minimum_capacity passed、exact_capacity failed、overall ambiguous；产物 SHA-256 与原记录一致，未产生或覆盖新历史分。
- [x] 修正报价题卡片及其后置 `productResults`、`tacAssignScores`、TheAgentCompany 总览文案、候选导航标签和归档说明中的旧“漏 DataCore”无条件失败口径；明确试跑阶段状态为两种条件解释冲突，历史 local-0.1/0.2 只在历史记录入口展示。
- [x] 将报价题 `local-0.1` 与 `local-0.2` 评分证据链接改标为历史版本和 2026-12-10 日期，避免将 local-0.2 误读为最新结论；local-0.3-conditional 保持在当前条件评分链接中。
- [x] 继续复核 SQL 当前模型批次：Codex 0/6 与 DSH 6/6 verification 中引用的 run、trace、case 和六份文本产物哈希均与归档匹配；不重算或覆盖评分。独立 scorer revision 仍为 unfrozen，题面“写 SQL 查询”与评分“写结果值”存在合同歧义，仍仅列为本地诊断分。
- [x] `dashboard/app.js`、`dashboard/workflow-data.js` 语法检查通过；报价卡片引用的本地评分、校准、源 PDF 哈希、独立复核和阻塞 run 路径均存在。当前会话无浏览器自动化工具，未做截图/交互验收。
- [x] 核对 DSH task run 的 `verification.*` false 字段：当前 Runner 仅在预检分支中写入这些布尔断言，任务运行通过 `preflight_ref` 复用独立预检，因此 false 不代表模型请求失败或边界泄漏。展示时以独立 `boundary_holds` 预检、任务 execution/artifact/events 分别判断；不覆盖原始 run JSON。
- [ ] 后续共享 Runner 可将 task-run 未执行的验证字段写成 `null`/`not_assessed`，避免把“本记录未断言”编码为 false；本次不改共享 Runner。
- [x] 对用户列出的 PDF、SQL、Excel 三题核对已有 Codex/DSH 运行、case/输入版本和请求模型条件。PDF、Excel 的既有结果满足当前 flash/high 条件并有本地评分，复用其归档；不为制造新批次而重复运行。
- [x] SQL Codex 使用当前 ChatAnywhere 配置（`deepseek-v4.1-flash-1017 / high`）新运行，run `2026-12-10T074657-900Z`；执行/归档通过，本地答案检查和严格格式检查均为 0/6，因为三个文件写了 SQL 查询语句而非评分要求的答案值。初次隔离进程身份下的 not-admitted 记录保留，不计作任务结果。
- [x] SQL DSH 使用工作站隔离容器和当前 flash/high model patch 新运行，run `2026-12-10T075028-877Z`；预检 `boundary_holds`，Runner exit 0，三个结果文件回收，独立本地分和严格格式检查均为 6/6；官方 benchmark 分仍为 `null`。
- [x] 为 PDF local-0.2 固定 checker 建立隔离依赖 target（CPython 3.14.3、PyPDF2 3.0.1、PyMuPDF 1.27.2.3），重评已有 Codex/DSH 产物均通过，结果另存 `runs/review/pdf-score-recheck-20261211/`；输入/输出哈希与旧记录一致。官方分 null，历史评分未覆盖，不需要 Mac 文件。
- [x] 面板 PDF 题同步标注 2026-12-11 local-0.2 复评分日期、Codex/DSH 均通过及官方分 null；链接到两份新评分 JSON 与 README，不将复评分描述成新产品运行。
- [x] 将 PDF Codex/DSH 两个 productResults 入口直接链接到 2026-12-11 两份复评分 JSON 与 README，历史评分单独标日期；修正 dashboard README 报价总结为 local-0.3-conditional ambiguous，并复查 overview 的旧阶段记录。
- [x] 为元宝专家模式准备 `admin-remove-pages-pdf` 的独立 Mac 输入包和运行卡：产品输入仅为哈希核对过的 `OpenHands.pdf`，`prompt.md` 单独留作操作员从本地读取并逐字粘贴的提示；portable ZIP 仅含 PDF。提供 Mac 建议接收目录与哈希核对步骤；记录既有尝试、单附件准入门槛、唯一输出名、local-0.2 评测侧 checker 与回传证据项。只完成准备，未提交产品任务；元宝隔离未验证。
- [x] 同步 PDF、SQL、Excel 三题当前 Codex/DSH 结果、时间/token 条件、差异归因和证据入口到面板与题目档案；复用 PDF/Excel 的当前模型条件有效运行，不重复请求。未生成跨产品排名，未覆盖历史评分。
- [ ] 继续保留最初 Codex 股票题超时记录；本次补跑结构评分未通过，不据此产生 0 分或官方得分。
- [x] 2026-12-11 对 Mac 豆包股票分析候选产物做离线人工复核：重算并匹配冻结输入及 CSV/PPTX/讲稿哈希；按 1+5+2 checkpoint 分开记录 CSV 0/1、图表 5/5、讲稿 2/2，本地人工复核合计 7/8。五张图可读，展示统计与冻结数据核对相符；未取得绘图代码/完整绘图序列，明确保留此限制。官方分 null、候选单次结果。原 local-0.1 JSON 未改；独立记录位于 `runs/review/mac-pending-batch-log-20261211/manual-review/stock-analysis/doubao-manual-review-20261211.md` 与 `.json`。
- [x] 将上述独立人工复核说明和结构化 JSON 链接到评测记录页，仅更新 records 页面呈现，不改总览或原始评分数据。

## 2026-12-11 元宝 PDF Mac 单次运行回报

- [x] 元宝专家模式单次提交已完成（session `0Sl6fKSEQAU`）；操作回报确认提示正文匹配、仅有 PDF 附件，未重试。输入使用替代目录中的哈希匹配副本。
- [x] 评测侧记录产物回报信息与异常：2,774,833 bytes，SHA-256 `c9692fd87892ea92cdab84e3ae065e4c1d7d107100663a929f1ea0d641e8ca05`；提交前模式为专家模式 Hy4、提交后徽标为快速回答，故实际模式待核。报告称预览 17 页，未代替评测侧内容检查。
- [x] 恢复已配置 SSH 通道，从 Mac 只读核对后回传 PDF 与 `run-evidence.md` 至 `runs/review/mac-yuanbao-admin-remove-pages-pdf-prep-20261211/outputs/`。远端/本地 PDF SHA-256 均为 `c9692fd87892ea92cdab84e3ae065e4c1d7d107100663a929f1ea0d641e8ca05`；运行证据哈希均为 `f7f9fcb799ceff04d30d82a02961dc73f542635fdee193ea4a86ce8df156f351`，与 session `0Sl6fKSEQAU` 的 Mac 回报一致。
- [x] 使用固定 `local-0.2` checker 评分元宝回收产物：39 页输入、17 页输出；前 17 页文本与 72-DPI 渲染均匹配，状态 `passed`。新 JSON：`runs/review/mac-yuanbao-admin-remove-pages-pdf-prep-20261211/yuanbao-local-0.2.json`；未覆盖历史评分。该题为本地改编，官方 benchmark 分保持 `null`。
- [x] 将评分、输入/产物哈希、运行证据、时间和 token 可见性同步至面板。UI 观察时间记录为 2026-12-11 14:16 开始、14:17 提交、14:20 完成（Asia/Shanghai，精度到分钟）；token 和客户端版本未记录。
- [ ] 实际运行模式仍待核：提交前选择器显示“专家模式 Hy4”，提交后状态徽标显示“快速回答”。保留两项证据，不据此确认运行模式；隔离亦未验证。

## 2026-12-12 合成离线候选题包（评测侧准备，不启动产品）

- [x] 静态核对七项 TheAgentCompany 1.0.0 候选登记；未读取/复制员工、I-9、税务或真实财务材料，未访问服务或启动产品。
- [x] 为 `ds-find-meeting-spreadsheet` 建立合成 OwnCloud 文件目录本地改编，含目标与两个干扰工作簿、链接清单、prompt、独立答案 manifest、哈希清单及 scorer。
- [x] 为 `sde-create-sqlite-database` 建立完全合成 CSV 输入、冻结 schema/query 合同、SQLite scorer 与答案 manifest；不使用原任务财务报告。
- [x] 为 `admin-ask-for-meeting-feedback` 建立合成静态聊天转录和表格输出合同；不联系 Rocket.Chat 用户。
- [x] 三个本地 scorer 完成正例、空跑及关键错误反例校准；会议文件 5/5、反馈表 6/6、SQLite 7/7 校准向量通过。固定校准解释器 CPython 3.14.3；SQLite 3.50.4。
- [x] 验证三个产品输入目录不含答案、scorer 或产物；manifest 与 SHA256SUMS 全量核验通过。答案和 scorer 位于 `runs/review/admission-closure-20261212/eval-side/`。
- [x] 将三个 synthetic-local-0.1.0 case 包级准入状态设为 admitted：题包、答案/scorer 分离、正反校准、输入隔离清单和 SHA-256 验收均通过；建立 `runs/review/admission-closure-20261212/run-allowlist-proposal-20261212.json` 等待主对话审核。该提议没有 Harness 绑定、不授权执行，且官方计分标志为 false。
- [x] 主对话授权 Codex 容器候选 pilot；工作站隔离 preflight `codex-container-2026-12-12T142806-109Z` 为 `boundary_holds` 后，另行冻结 `runs/review/theagentcompany-synthetic-codex-pilot-20261212/pilot-allowlist-v2.json`，每题限一次。保留 admission-closure 空 allowlist 与此前 proposal，不覆盖历史授权状态；该批仅为本地 synthetic adaptation，不形成官方分。
- [ ] Plane/GitLab 需专用可重置双服务和固定合成 issue snapshots；JanusGraph 需获批图示、repo snapshot、image digest 与隔离环境；mass-forms 与 tax-credit 需授权/合成材料及专项审阅。具体负责人和解除条件见独立准备队列。

## 2026-12-12 股票分析既有产物复核与 scorer v0.2

- [x] 新建独立确定性结构 scorer `theagentcompany-stock-analysis-local-v0.2`，SHA-256 `3e76464a6f85a974b66f5c911949cfeb725f3d147186a13ffd0922c7a7dd000f`。按演示文稿顺序统计五个不同含图页并检查每页有文字，允许纯文本标题页；不再要求前五页都含图。
- [x] 用既有 Codex 标题页+五图页、豆包五图页和四种临时负例做 6/6 结构校准；校准只确认 PPTX 页结构规则，不代表任务总分。
- [x] 仅对 Codex 既有 run `2026-12-10T055422-388Z-theagentcompany-ds-stock-analysis-slides-local-codex-56cc9b96` 重跑本地结构检查并另存 `runs/review/stock-analysis-scorer-v02-20261212/codex-v02/score.json`。PPTX 结构通过；CSV 严格相等仍失败，整体确定性状态仍为 failed；无数值总分，官方分 null。原产物及 local-0.1 分数不变。
- [x] 对豆包既有 PPTX/CSV/讲稿按固定输入和既有 1+5+2 本地 rubric 独立复核：CSV 0/1、图表 5/5、讲稿结构/内容 2/2。使用冻结 CSV 重算并重新提取五张嵌入图；发现两项讲稿解释无法由输入验证，不新增 rubric 扣分项。官方分 null；完整幻灯片 COM 渲染因 HRESULT `0x80070520` 不可用，页面布局仍未验证。
- [x] 保留 DSH 既有本地调整分 2/8 与分项；不推测乱码根因、不重评分。
- [x] 复核说明、可复现脚本、评分输出、数据审计与图像证据位于 `runs/review/stock-analysis-scorer-v02-20261212/README.md`；不改面板、历史运行、旧分或原始产物。
- [x] 对 Codex 既有 PPTX 的五张嵌入图与讲稿作离线定性复核：主要图表主题/数值与冻结输入相符，讲稿结构符合本地提示且主要数值可核；记录图内裁切/拥挤和无法由输入支持的 `large-cap profile`。另核对 6 页直接定位对象均未超出画布；此几何检查不替代完整渲染。提取图像、清单、主张核算、页面边界及结论见 `runs/review/stock-analysis-scorer-v02-20261212/codex-media/`、`codex-claim-audit.json`、`codex-slide-bounds.json` 和 `runs/review/stock-analysis-codex-manual-review-20261212.md`。未把定性检查折算成图表分或总分；完整幻灯片渲染仍待可用桌面环境。

## 2026-12-12 页面渲染续核与下一道合成候选准备

- [x] 再确认 Codex、豆包的整页 PDF 尚未提供；遵照要求不重试 PowerPoint COM。当前会话没有 Windows Computer Use 工具，也无可用替代 PPTX 渲染器；PowerPoint 手动导出 PDF 的准确源路径和目标路径记入 `runs/review/stock-analysis-render-and-unscored-audit-20261212/README.md`。
- [x] 记录已见图内裁切/拥挤与 Codex 页面对象坐标未越界，并明确区分“完整页面渲染尚未验证”；豆包既有图表 `5/5`、讲稿 `2/2` 不变，不新增扣分。
- [x] 为 `sde-create-sqlite-database` synthetic-local-0.1.0 复制纯产品输入与 prompt 到 `runs/review/theagentcompany-sqlite-candidate-preflight-20261212/product-inputs/`，核验 SHA-256 与冻结题包一致，确认包内不含答案/scorer；保存隔离和产物回收合同。
- [x] Codex 产品侧非计分隔离预检：镜像 `harness-eval-codex:0.172.0`、restricted relay 与 container probe 验证通过，`boundary_holds`；原工作站缺当前 Codex Runner，因此使用独立最小 bundle，不传答案/scorer/旧 runs。证据与哈希见 `runs/review/theagentcompany-synthetic-codex-pilot-20261212/FINAL-RESULTS.md`。
- [x] 按独立 pilot allowlist 串行完成三项 Codex synthetic-local 候选运行并在评测侧使用冻结 scorer：SQLite 12/12、会议表格 2/2、会议反馈 4/4；每条评分关联唯一 run_id、输入/prompt/runner-case、产物和 scorer 哈希。官方分均为 null，历史结果未改。
- [x] 按独立 DSH allowlist 串行完成三项 synthetic-local 候选运行并在评测侧评分：SQLite 12/12、会议表格 2/2、会议反馈 4/4；每次均先通过新的 `boundary_holds` smoke，产物/输入/prompt/scorer 哈希唯一绑定。预检 API 请求成功；正式任务请求成功状态未被当前 Runner 单独记录，服务端模型身份 unknown；官方分均为 null。Mac 三产品 input-only 材料已通过项目 SSH 传输并逐文件核验哈希，未启动 GUI 产品。详情见 `runs/review/theagentcompany-dsh-candidate-pilot-20261213/` 与 `runs/review/evaluation-backlog-closure-20261213/README.md`。
- [x] 为 Mac GUI 合成候选试跑建立独立条件矩阵、操作卡和可复制 Mac Codex 指令。首个传输包因 CRLF 清单校验失败而未验收；保留首目录与证据，不覆盖。改用 LF 清单传入新 v2 目录，13 项哈希全部通过；包内仅 10 个合成输入、3 个提示及操作材料，不含答案/scorer/校准/旧产物/凭据。Mac GUI 本地文件访问隔离仍未证明；WorkBuddy 已知越界能力，本批不得提交 WorkBuddy。豆包工作/元宝需逐 Harness 预检后才可继续。材料与传输证据见 `runs/review/theagentcompany-mac-gui-candidate-pilot-20261213/README.md`。
- [ ] Mac GUI 运行仍待执行端：对豆包工作、元宝先验证可见本地工具/连接器边界和空白会话，再按操作卡跑合成任务；不能证明范围时保持提交前阻塞。WorkBuddy 需先提供可验证隔离方案。运行及产物回收/评测侧评分尚未完成。
- [x] Stock-analysis 完整页面复核（W3-PPT-RENDERING-VALIDATION-20261220）：已用 LibreOffice 25.8.7.3 `soffice.bin` 将三份历史 PPTX 导出 PDF 并经 PyMuPDF 以 1500×844 逐页栅格化；Codex 6 页、DSH 5 页、豆包工作 5 页。保存 PPTX/PDF/PNG 哈希和逐页结果于 `runs/review/2026-12-14-worker2-anomaly-review/stock-analysis/`。Codex 第 3、4 页图内裁切，第 5、6 页布局拥挤/遮挡；DSH 第 2、3 页图中文字乱码，原始嵌入图已异常；豆包无明显裁切或乱码，第 5 页图例/柱体局部拥挤。原件、历史分数未改。逐页证据见 `reports/analysis/2026-12-harness-comparison/stock-analysis-visual-review.md`；字体条件、屏幕证据和归因边界见内部复核 README 的 2026-12-20 补记。

## 2026-12-13 跨 Harness 合成候选批次

- [x] 为 SQLite、会议表格和会议反馈冻结独立 12 项 cross-Harness allowlist、DSH 子 allowlist、输入/提示清单和 Mac 操作卡；候选限定为 synthetic-local，不声明官方成绩。
- [x] DSH 三题完成隔离预检、任务运行、输入/提示/产物哈希核验和本地冻结 scorer：SQLite 12/12、会议表格 2/2、会议反馈 4/4；官方分均为 null。另发现并保留本批之外的同题旧 DSH pilot；本批三个新 run 与旧 pilot 使用相同任务可见输入、prompt 和 scorer，作为重复运行单独记录，不视为新 Harness 条件。
- [x] 记录 DSH Runner 任务级 `model_request_success=false` 字段的实现原因：任务运行沿用 preflight 专用 probe-result 检查，正式任务 workspace 没有该文件；不修改共享 Runner。隔离预检 API smoke 成功、任务日志有可见工具调用/结果及 usage；正式任务 API 请求状态仍为 unknown。
- [x] 接收并记录 Mac v3a 预检回报：WorkBuddy、豆包工作、元宝 9 项均在提交前停止；无任务 run、产物或分数。两份 13 项清单均匹配为执行端自报，文件未回传评测侧复算；两个 canary 未上传、未由产品读取，因此没有 canary 拒读证据。WorkBuddy 的 Y58S 草稿未发送、Scienceora 未连接；详细发现见 `runs/review/theagentcompany-crossharness-synthetic-pilot-20261213/mac-v3a-preflight-user-reported.md`。
- [ ] 仅在每款产品分别提供可验证的会话级文件/命令/连接源边界后，使用 harmless synthetic canary 验证并复核，才继续该产品 GUI 任务；如无可证明边界，保持该产品三项 blocked 或从本隔离批次排除。不要把预检会话标识当成任务 run/session。

