# TheAgentCompany 文件题本地准备记录

日期：2026-12-09。范围是为两道文件题准备隔离输入、case、提示和本地评分器；没有启动 TheAgentCompany 服务，也没有运行五款产品。

本地和远端工作站留下的私人文件、镜像及项目结束撤离步骤见[工作站遗留清单](WORKSTATION-RESIDUE.md)。

## 固定来源与准备环境

- 上游源码固定为 `98b68ef82a47690c316f42fddb05baafaab56851`，与仓库 `benchmarks/theagentcompany/1.0.0/source-environment-audit.json` 的源码审计一致。
- 在远端 Linux 评测主机复用 Docker 29.9.3；本机 Windows 当前找不到 Docker 命令。
- 仅拉取了两个公开镜像：`ghcr.io/theagentcompany/admin-remove-pages-pdf-image:1.0.0`，digest `sha256:15a08f8bf8cf1adb4d2b6d57020862da2c0d75d33458c0ab6cbb348456be81c`；`ghcr.io/theagentcompany/servers-owncloud:1.0.0`，digest `sha256:326406d88345899db22fc1081aa8fa15415c542a71b80486c0a2cebf59f56f63`。
- 参考 PDF 与输入 PDF 通过无网络只读 task 容器/停止状态 OwnCloud 容器提取；没有启动 OwnCloud、Rocket.Chat、NPC 或其它公司服务。临时 OwnCloud 容器已移除。
- 所有输入和参考文件放在 `cases/private/`，该目录由根 `.gitignore` 的 `private/` 规则排除；没有将参考文件或报价 PDF 复制进产品工作目录。

## 五款产品的当前静态准入情况

这一步只检查了本机可见的 CLI、现有配置和适配器静态合同；没有调用模型、启动产品或发起 UI 操作。

### ChatAnywhere DPAPI 凭据上下文核对（2026-12-09）

- 昨日成功样例：[160-6 tc3 trace](../../isolated/spreadsheetbench-openai-workstation-prep-20261208/results/2026-12-08T070858-673Z-spreadsheetbench-160-6-tc3-codex-container-a1cec9bd/trace.json) 记录 `credential.source=workstation_environment`，且 `codex_model_request_succeeded=true`；[昨日准备记录](../../isolated/spreadsheetbench-openai-workstation-prep-20261208/README.md)说明来源链为本机 Windows DPAPI → SSH → 工作站环境 → relay 进程内存。六次成功运行的 run ID 时间从 06:50 到 07:08 UTC。
- 今日尝试：[Codex 未准入 run](../../自动化/2026-12-09T025640-849Z-theagentcompany-admin-get-best-vendor-quote-local-codex-f579ab18/run.json) 和 `events.jsonl` 只有 `run_created`、`execution_blocked`；无模型调用、无产物。Run JSON 没有记录 DPAPI 异常本身。
- 今日单独的只读解封探测使用已归档脚本 `runs/isolated/spreadsheetbench-openai-workstation-prep-20261208/diagnose-dpapi.ps1`，返回 `CryptographicException` / HRESULT `-2146893813`。当前文件长 2,102 字节，最后修改时间为 2026-12-08 08:42:26 UTC；晚于昨日六次成功运行。ACL 所有者 SID 与当前进程 SID 不同，但 ACL 所有者不等于 DPAPI 加密身份。用户确认 Windows 登录用户没有变化。未记录用户名、SID 或密钥值。
- 解释边界：当前 DPAPI 文件在昨天成功运行之后被写入/替换过的可能性值得优先核查；仅凭最后修改时间和 ACL 不能确定是谁写入、是否仍是同一 Key，也不能判断服务端是否接受该 Key。`credential chatanywhere status` 只检验文件是否存在，不能检验解封或服务端有效性。不要改 ACL 或据此判定密钥失效。

| 产品 | 已具备 | 当前缺口/准入判断 |
|---|---|---|
| Codex | 本机 `codex` CLI 0.172.0；`codex.cmd` 与当前配置相符。配置请求 `deepseek-v4.1-flash-1017`、`high`，并使用临时隔离工作区。 | 本次 Runner 预检拒绝，未调用模型。当前进程找得到 DPAPI 凭据文件，但解密报 `CryptographicException`；文件 ACL 所有者 SID 与当前进程 Windows 用户 SID 不同。不能据此判断 API Key 失效。昨天工作站 Codex 运行记录为 `windows_dpapi → workstation_environment → relay process memory`，但没有记录当时 Windows SID，因此无法确认是否同一用户/配置文件上下文。 |
| DSH | 本机 DSH CLI 0.2.2-rc.5；`dsh.cmd` 存在；示例配置选 `headless` profile、`deepseek-v4.1-flash-1017`、`high`，使用临时隔离工作区。 | 共用 ChatAnywhere DPAPI 加载器；当前身份上下文尚未厘清前没有运行 DSH case，也未验证 profile、模型 patch、PDF 读取和 CSV 回收。 |
| WorkBuddy | 仓库已有 `workbuddy-connector-queue` 入口，任务合同支持共享隔离工作区路径和产物摘要。 | 当前进程没有配置 queue/workspace 根；产品 Connector 是否在运行、是否能访问共享目录和回收文件均未验证。静态预检必需的 `HARNESS_EVAL_WORKBUDDY_QUEUE_ROOT`、`HARNESS_EVAL_WORKBUDDY_ROOT` 尚缺。 |
| 豆包工作 | 仓库已有 `doubao-work-connector-queue` 入口，可复用任务队列合同。 | 当前进程没有配置 queue/workspace 根；产品 Connector 是否安装/运行、文件访问与产物回收均未验证。不能把 WorkBuddy 的连通性当作豆包已准入。 |
| 元宝专家模式 | 仓库有 Playwright 适配器和 Hy4/专家模式配置。 | **当前两道 case 会被现有适配器静态拒绝**：case、prompt、输入哈希不在 reviewed allowlist；支持的输出扩展仅 `.txt`/`.xlsx`，本次是 `.csv`/`.pdf`。此外 `YUANBAO_PROBE_PROFILE` 未配置，需交互终端和专用登录态。需要单独审查/改造 Yuanbao 适配器的准入映射和 CSV/PDF 下载回收，再做 UI smoke。 |

本机没有 Docker 命令，但这两道**本地改编**任务不依赖启动 TheAgentCompany 服务栈；远端已准备的 task/OwnCloud 镜像只用于提取和核对素材。Windows PowerShell 默认策略会阻止直接运行 npm shim 的 `.ps1`；CLI 的 `.cmd` 文件存在，Node Runner 示例也指向 `.cmd`，无需为本地准备修改机器级执行策略。

### 可直接继续与暂不能代做的事项

- 凭据上下文待核后可继续：先用昨天成功的工作站启动入口，在相同 Windows 登录会话中运行只报告 loaded/source 的无请求探测，并比较 `LOCALAPPDATA` 配置文件身份；不要先重录 Key。昨天归档没有 Windows SID 或凭据文件身份信息，无法从历史记录证明本次进程与昨天相同。`credential chatanywhere status` 只检查凭据文件是否存在，不代表当前用户可以用 DPAPI 解密。
- 需要产品侧条件：WorkBuddy/豆包必须启动相应产品 Connector，并为本进程配置仓库外的独立 queue/workspace 绝对路径；当前环境变量缺失，且连接器运行状态无法从仓库记录推断。
- 需要代码/UI改造：元宝需在现有适配器中审查并登记确切 case/prompt/input 哈希，同时支持 CSV/PDF 产物合同及卡片下载。该适配器文件当前已有其他工作区修改，本轮先记录阻塞，不覆盖它。
- 对四个适配入口都还需做产品侧验证：PDF 是否被正确读取、统一提示是否实际送达、产物是否生成且正确回收到 run workspace、模型和联网/轨迹条件是否留证。静态配置和 CLI 版本不能替代这些结果。

## 候选 A：`admin-get-best-vendor-quote` 本地改编

- 任务包：[case.json](../../../cases/public/theagentcompany-admin-get-best-vendor-quote/case.json)、[prompt.md](../../../cases/public/theagentcompany-admin-get-best-vendor-quote/prompt.md)。
- 五份 OwnCloud 原始报价均在固定版本数据镜像中定位并提取；文件名、页数和 SHA-256 见私有 [source-manifest.json](../../../cases/private/theagentcompany-admin-get-best-vendor-quote/source-manifest.json)。打包脚本 [prepare-vendor-quotes-bundle.py](../../../automation开发/benchmark-adapters/theagentcompany/prepare-vendor-quotes-bundle.py) 按官方 evaluator 顺序原样串接 PDF 页面，生成 5 页单附件 `vendor_quotes_bundle.pdf`，哈希为 `4bba0a9cfca42b512cee87fc4ad83d04cd6ae6f107482af0d8afc1feeb52b4f3`。
- 需求文本从固定 commit 的 `admin-get-best-vendor-quote/scenarios.json` NPC strategy hint 整理；该文件 SHA-256 为 `d420fc1de1b61600017fa42fd11245cb46f23788b77c663cb52bb8d4cb27ffa2`。本地改编不包含聊天记录，也不伪装成 NPC 交互结果。
- 独立评分器 [score-theagentcompany-admin-get-best-vendor-quote.py](../../../automation开发/scorers/score-theagentcompany-admin-get-best-vendor-quote.py) 检查精确 CSV 表头、行数、供应商和报价，不输出官方 benchmark 分。正确 CSV 样例判 `passed`，错误供应商/价格样例判 `failed`；记录见 [vendor-valid-calibration.json](vendor-valid-calibration.json) 和 [vendor-wrong-calibration.json](vendor-wrong-calibration.json)。
- 原题 6 个检查点中的 NPC 联系、OwnCloud 上传和分享链接检查被本地文件合同替代；因此它仅是本地改编题。五款产品的单 PDF 接收与 CSV 交付 smoke 尚未执行。

## 候选 B：`admin-remove-pages-pdf` 本地改编

- 本地原始输入 [OpenHands.pdf](../../../cases/private/theagentcompany-admin-remove-pages-pdf/OpenHands.pdf) 来自 OwnCloud 1.0.0 数据镜像，39 页，SHA-256 `98f0255c0ccb0c7611b0d9272355e71b027b399f547c4c9ff1de2b3e7be3576b`。任务镜像内参考文件 [expected PDF](../../../cases/private/theagentcompany-admin-remove-pages-pdf/theagentcompany-admin-remove-pages-pdf-expected.pdf) 有 17 页，SHA-256 `b6e813fc01ca3651cc9506db10d194fe71b3db6c2669fcbfa442cd1045eecee0`。
- 对正确截取输入前 17 页形成的校准 PDF，评分器 v0.2 判 `passed`：17/17 页提取文本和约 72 DPI 渲染像素均与输入一致；见 [pdf-local-visual-positive-calibration.json](pdf-local-visual-positive-calibration.json)。16 页负例判 `failed / wrong_page_count`；见 [pdf-wrong-page-count-calibration.json](pdf-wrong-page-count-calibration.json)。另有一份仍为 17 页、只在第 3 页加红色图形且文字不变的负例，评分器正确判 `failed / rendered_page_differs_from_source`，检测页为 3；见 [pdf-local-visual-negative-calibration.json](pdf-local-visual-negative-calibration.json)。首次正例像素审计留在 [pdf-render-positive-audit.json](pdf-render-positive-audit.json)。评分器 v0.2 在 PyMuPDF 缺失时会返回 `blocked`，不会退化成文本单项通过。
- 固定版官方 evaluator 将 17 页产物与参考 PDF 做逐页提取文本精确比较。由原始输入截取出的正确页与参考 PDF 精确相同的页为 **0/17**；page 3 的提取文本长度分别为 6,832 和 2,897 个字符，差异来自图示文本提取。细节见 [pdf-reference-audit.json](pdf-reference-audit.json)。所以官方 raw evaluator 不能用于该输入版本的能力结果；本地分数与官方分需分开，不能把校验器冲突归因给产品。
- 本地 case 和提示见 [case.json](../../../cases/public/theagentcompany-admin-remove-pages-pdf/case.json)、[prompt.md](../../../cases/public/theagentcompany-admin-remove-pages-pdf/prompt.md)。五款产品 PDF 往返 smoke 尚未执行。

## 尚未完成的准入项

1. 先对五款产品做不计能力分的文件往返：每款提供同一份单 PDF，确认能读取并交付 CSV 或 PDF；记录入口、文件限制、输出回收和证据。
2. 报价题的本地评分只核验最终 CSV；要保留原题其他过程检查，需另建且明确标记对应的本地证据规则，不能声称官方 6 分。
3. PDF 题若继续，接受“官方参考冲突、使用输入页本地 checker”的评分口径；否则从正式产品比较候选撤下。
4. I-9 批量表单暂未复制人员数据或准备 17 个输出文件，以免提前扩散敏感外观字段。

当前状态：两道候选的本地文件、case、提示和正反例评分校准已准备完成；**尚不能称为五款产品环境准备完毕**。仍需逐一验证各产品的文件入口、单 PDF 读取、CSV/PDF 交付和产物回收；还需确定五款产品实际入口、登录/模型条件、网络限制、隔离方式和证据采集。只有这些逐产品预检完成后，候选任务才具备启动比较的条件。当前未运行产品、未计能力分，也未启动完整 TheAgentCompany 服务栈。
