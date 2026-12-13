# 2026-12-09 Mac 候选题包与预检交接

## 状态

- 本记录只描述准备、校准审查与文件传递；没有启动 WorkBuddy、豆包或元宝的正式产品运行，也没有生成正式成绩。
- 283-7 的“题面/答案口径与评分校准”由评测侧完成核对：三份统一提示明确映射到 `DATA!B3:H10` 按行、按表头展开为 56 条记录，写入 `Result!A3:C58` 并保留标题/表头；旧审计对相同数据 revision 与三个相同输入哈希记录了答案自比 3/3 通过、原输入空跑 0/3 通过、`Result!C3` 单格错误 0/3 通过。没有把旧 Codex 产品试跑当校准证据。产品侧仍需新会话文件上传/回收预检。
- PDF 是本地改编题，正式 Benchmark 分数仍为 null；本地 checker `local-0.2` 的正例（17 页文本和 72 DPI 渲染逐页一致）及负例（第 3 页渲染不同）校准已有记录。官方参考比较器因已知参考文件差异未使用。

## Mac 文件状态

- SpreadsheetBench 283-7 三实例的输入与逐例提示早前已在 Mac：`~/HarnessEval-Manual-Candidates-20261209/283-7/tc1..tc3/`。本次只读 SHA-256 全部与当前统一准备包相符；没有重传工作簿。
- 本次新传 `283-7/input-hash-manifest.json`，含数据 revision、输入/提示 SHA-256 与预期输出名，不含答案或评分器。远端 manifest SHA-256：`c76ce8501341b9c1b469ec15306227de41505a5381e5c06c6f5fb74f3c616d60`。
- PDF 输入已在 `~/inputs/OpenHands.pdf`，远端 SHA-256：`98f0255c0ccb0c7611b0d9272355e71b027b399f547c4c9ff1de2b3e7be3576b`。本次发送前确认目标不存在；只发送公开本地改编提示到 `~/HarnessEval-Manual-Candidates-20261209/theagentcompany-admin-remove-pages-pdf/prompt.md`，远端 SHA-256：`0eb945441a55f2604a8663b46ac716926b3b2bb4c446b3afae5e0ee62a16a743`。
- 既有 Mac 候选目录还含 115-31、177-6、565-19 的输入和提示；本次未审查其是否达到当前统一提示准入，不应据此启动。

## 产品侧预检与隔离

- SSH、路径存在性和内容哈希已实测；SSH 不证明桌面控制、会话隔离或产品内部轨迹可见。
- WorkBuddy 与豆包需由操作者分别在 Mac 客户端创建空白新会话，再用合成任务核对附件上传、产物下载和记录归属；当前没有这两项预检结果。不要在旧对话提交正式题。
- 元宝此前只完成合成 PDF 往返；指定标记路径不可读不构成整体隔离证明，隔离状态仍为“未验证”。

## 准入结论

完成 WorkBuddy、豆包的空白新会话与合成文件往返预检后，可考虑分别从 283-7 tc1 开始一条独立产品运行；tc2/tc3 应各用独立新会话和独立产物目录。PDF 可做本地 checker 评分的本地改编试跑，但不记作官方 Benchmark 成绩。用户确认并准备好客户端会话前，不提交任何正式题。

## 合成文件往返预检包

- 已新建无正式题内容的 `automation开发/验收记录/预检附件-20261209/input.csv` 与 `prompt.md`。
- Mac 目标目录发送前确认为不存在；现已发送至 `~/HarnessEval-Manual-Candidates-20261209/synthetic-file-preflight/`，两文件 SHA-256 与本地一致（input `034d0914951fd21097ff7f587a21850aab4da20ab96b3b98ebb9834f1cb08876`；prompt `0b4061f1c452ea2d0d3ad9a3b3c9f903d2cae1ff292cf41c8820a4410b338843`）。
- 期望回收内容：`alpha,24`、`beta,14`、`gamma,0`，保留 CSV 表头；这是验证上传/下载的合成预检，不产生产品成绩。
- 产品界面中的上传、执行和产物回收尚待操作者完成；SSH 只验证了文件传输。

## 客户端合成 CSV 预检结果（用户实测，2026-12-09）

- **豆包工作：通过。** 用户报告在新会话中同时上传 `prompt.md` 与 `input.csv`，未额外输入文字；界面显示 14 秒。回收文件 `~/HarnessEval-Manual-Candidates-20261209/synthetic-file-preflight/outputs/preflight-output.csv` 已通过 SSH 只读核验，SHA-256 为 `633f5b9293ee3a55f651b8e01564bd91f9a3c6e632a2314a453368a7c42c20e3`，内容为表头及 `alpha,24`、`beta,14`、`gamma,0`。14 秒为界面显示值，未独立计时。
- **WorkBuddy：附件上传预检未通过。** 用户报告在 WorkBuddy 5.11.3 / DeepSeek-V4.1-Flash 新会话中多次文件选择后消息区无附件、发送按钮禁用；短句留在输入框未发送。本次没有提交任务、没有产物、没有产品成绩。归类为上传步骤不可用/预检未完成，不判为产品任务失败。
- 两产品均未提交 283-7 或 PDF 正式题。豆包只完成单次合成往返；跨多次运行的串线验证尚未完成。开始正式运行前应为 283-7 tc1 新建独立会话；tc2/tc3 各自另开会话。

## WorkBuddy 附件故障排查（只读）

- Mac 安装包确认是 `com.tencent.workbuddy.mac`，版本 `5.11.3`，WorkBuddy 进程在运行；故障不是由未安装或应用未启动导致。
- 从 SSH 会话查询 WorkBuddy 的 System Events 窗口/控件返回 `missing value`，无法取得 GUI 控件树或远程点击；当前 SSH 路线只能验证文件/配置，不能据此声称已修复 UI。
- 官方对话文档列明 Markdown、CSV 均受支持，并建议上传按钮或拖入输入框；官方任务栏文档补充可拖到页面任意位置，页面显示“松开即可添加文件”后，附件卡片应出现。当前故障在附件卡片出现前，尚无证据证明是模型、任务内容或 Connector 队列的问题。
- 当前根因未定位。建议下一次只用合成文件验证拖拽路径；若仍不出现卡片，查看客户端顶部是否提示格式/网络错误，并在 WorkBuddy「帮助 → 打开日志文件夹」中检查本次时间附近的上传错误。未收集原始日志，避免带出历史对话内容。

## WorkBuddy 拖放复测后追加检查

- 用户通过 Computer Use 的拖放没有在 WorkBuddy 输入框生成附件卡片；未发送内容。该结果仍只说明自动化拖放没有成功，不足以判定 WorkBuddy 原生拖放故障。
- Mac 上合成 `input.csv` 的 owner 为 `dlp--test`、权限 `-rw-r--r--`、大小 33 bytes、类型 CSV text，无扩展属性；WorkBuddy 5.11.3 安装 entitlement 含 `com.apple.security.files.user-selected.read-write=true`，无 `app-sandbox` entitlement。权限/文件格式目前没有明显异常。
- `~/Documents/HarnessEval-WorkBuddy` 默认路径不存在；但当前待测文件位于用户主目录下，且文件选择 entitlement 存在，尚无证据把默认工作区缺失认定为根因。
- SSH 已向登录用户会话发出 `open -a Finder <synthetic-file-preflight>` 请求，便于用户用真实鼠标拖放。根因仍未定位；没有操作或提交 WorkBuddy 会话。

## 两种客户端上传路径均失败后的判断（2026-12-09）

- 用户补充复现：Computer Use 拖放与 WorkBuddy 上传按钮的原生文件选择器均未产生附件卡片；文件选择器确实选中 33 B CSV，点“打开”后返回空输入框。没有发送消息或产品运行。
- 用户筛查的诊断 ZIP 中，本次窗口未发现 `input.csv` / `prompt.md` 上传记录，只有泛化文件系统 warning；未展开/传输整包。
- 结合前述文件权限检查，现确认故障范围为 WorkBuddy 客户端附件导入 UI 路径；产品任务、Connector 和模型均未被调用。确切内部根因仍未知。
- 官方版本页显示 Mac 当前安装版本为 5.11.3，而 2026-12-04 已发布 5.12.3。5.12.3 修复了若干 macOS 更新、消息发送和产物展示问题，但发布说明没有列出本例的文件选择器/拖放故障。因此建议先通过头像 → 检查更新升级至 5.12.3，再仅用合成 CSV 复测；此为可验证排障步骤，不能预先声称会修复附件问题。
- 5.12.3 官方更新入口及兼容处理见 WorkBuddy Mac 安装指南；若更新失败，官方要求确认应用已在 `/Applications` 后再检查更新。参考：<https://www.workbuddy.cn/docs/workbuddy/From-Beginner-to-Expert-Guide/Installation-Mac-Guide>、<https://www.workbuddy.cn/docs/workbuddy/Changelog>。

## WorkBuddy 更新路径核对（只读）

- 当前 bundle 实际路径 `/Applications/workbuddy/WorkBuddy.app`，版本 5.11.3；进程从该 Applications 路径运行，目录归属 `dlp--test` 且用户可写。没有证据表明当前进程直接运行自 DMG。
- 但系统仍挂载着旧安装镜像 `/Users/dlp--test/Downloads/WorkBuddy-darwin-arm64-5.11.3.43806934-ecace0f7.dmg`（卷 `/Volumes/WorkBuddy 5.11.3`）。仅凭镜像仍挂载不能断定更新失败根因；需要确认用户是否曾从镜像内启动。
- 最近 14 天的 macOS unified log 过滤查询没有返回 WorkBuddy updater/install 错误。尚无更新失败对话框/错误码，不能判定频繁失败的具体原因。
- 官方 5.12.3（2026-12-04）记录包含 macOS 更新后仍停留在旧版本、任务中更新重启失败，以及不在 Applications 安装时更新失败的修复；本机目前路径在 Applications 下。建议先按官方头像菜单检查更新；若失败，保留并提供具体错误提示，不再根据旧版本记录猜测根因。

## Mac Codex UI runs blocked by macOS Accessibility permission

- Mac Codex verified tc1–tc3 input hashes but did not start the five requested product instances. macOS denied AppleScript accessibility; no browser/product session, upload or submission occurred. Existing Doubao tc1 output was not modified; no answers/scorers/reference files were accessed.
- Mac process inventory identifies the Computer Use helper as `/Users/dlp--test/.codex/computer-use/Codex Computer Use.app` (`com.openai.sky.CUAService`), separate from ChatGPT/Codex (`com.openai.codex`). This is the narrow helper to grant in Privacy & Security → Accessibility. Permission must be approved by the user in the Mac UI; it was not changed through SSH.
- SSH opened the Accessibility settings pane for the user. After granting the helper permission and restarting Codex Computer Use, retry a harmless UI inspection first; only then resume the already-authorized Doubao/Yuanbao run plan. No formal run result exists for this blocked attempt.

## Accessibility permission retest

- After the user indicated completion, a read-only AppleScript query from the authorized Mac session succeeded: Finder window names returned `synthetic-file-preflight, 最近使用`; frontmost app was ChatGPT. This confirms the current SSH-side AppleScript context can inspect Finder windows now.
- No product app was opened or operated in this probe; all five product instances remain not started until the separate Mac Codex conversation retries and confirms its own Computer Use helper can control Finder/product UI.

## Yuanbao 桌面端 SpreadsheetBench 批次回报（用户转述，2026-12-09）

本节来自 Mac 侧 Computer Use 实际操作回报；均为探索性运行，不属于正式比较，也没有本地或官方评分。

| 实例 | 结果 | 记录 |
|---|---|---|
| 115-31 tc1–tc3 | 未运行。文件在 Mac，但对应目录没有随包放置的 manifest，尚未核对基线。 | 无产物 |
| 283-7 tc2 | 新会话中选择附件后未见附件卡片，未提交，按协议停止。 | 无产物 |
| 283-7 tc3 | 附件和 Hy4 模式可见，发送启动文字；生成期间界面显示查找外部 benchmark/论坛资料，操作者在约 4 分 33 秒后中止。 | 无最终回复、无产物；记录位于 Mac `283-7/tc3/outputs/yuanbao/283-7_3_run-record.md` |
| 565-19 tc1–tc3 | 未运行。文件在 Mac，但对应目录没有随包放置的 manifest，尚未核对基线。 | 无产物 |

283-7 tc2、tc3 本地输入哈希与 Mac 侧可见 manifest 一致。tc2 未提交；tc3 属于已提交后中断，不可当作产品评分失败。Mac 侧记录分别位于 `283-7/tc2/outputs/yuanbao/283-7_2_run-record.md`、`283-7/tc3/outputs/yuanbao/283-7_3_run-record.md`。未见目标产物文件，故无产物 SHA-256；界面未显示时长。未重跑既有 283-7 tc1；未上传答案、评分器或参考材料；未在 Mac 评分；未改面板或历史成绩。

### 清单核对补充

交付仓库已有中央附件哈希清单 `runs/review/spreadsheetbench-manual-candidates-20261209/SHA256SUMS.txt`，覆盖 115-31 和 565-19 各 tc1–tc3 的 `prompt.md` 与 `input.xlsx`。Mac 回报所称缺失指指定任务目录里没有清单副本，不代表评测侧没有基线。2026-12-10 已将该清单传到 Mac 题包根目录，并逐一核验 115-31、565-19 六实例的提示与输入哈希一致。

按 Mac 侧回报跳过：177-6（答案/评分口径冲突）、58296（评分口径待定且无题包）、269-43 与 469-9（缺输入和逐例提示）、TheAgentCompany 面板题（缺输入及已核实服务环境）、WorkBuddy（未运行）。这些未运行状态不作为产品失败。

## 豆包 SpreadsheetBench 试跑准备（2026-12-10）

- 根据用户要求准备豆包待跑实例。Mac 题包根目录 `~/HarnessEval-Manual-Candidates-20261209/` 已存在；中央 `SHA256SUMS.txt` 原先缺失。
- 通过 SSH 仅复制评测侧 `runs/review/spreadsheetbench-manual-candidates-20261209/SHA256SUMS.txt` 到 Mac 题包根目录；发送前确认目标不存在，未覆盖文件。远端清单 SHA-256：`942751685b5e6460d71707462e7588f9a5c2ed6d3c54257d0e4213fb12672887`。
- 远端重新计算并核对 115-31 和 565-19 tc1–tc3 的 12 个 `prompt.md` / `input.xlsx` 哈希，全部与评测侧清单一致。附件基线准备现已完成。
- 当前会话没有 Mac Computer Use 桌面控制工具，故未打开或提交豆包任务；实际产品运行仍需 Mac 侧 Computer Use 会话执行。建议批次：Doubao 115-31 tc1–tc3、283-7 tc2/tc3、565-19 tc1–tc3；Doubao 283-7 tc1 已有用户报告的运行和产物，不覆盖。177-6 因答案/评分口径冲突暂缓。所有本批运行仍按探索性试跑，不在 Mac 侧评分。


## 豆包追加候选题包传递与核验（2026-12-10）

新增只含 prompt/input/manifest/说明的包，位于评测侧 `runs/review/doubao-pending-additional-20261210/`，Mac 目标 `~/HarnessEval-Manual-Candidates-20261209/doubao-pending-additional-20261210/`。发送前确认目标目录不存在；先核对所有 SpreadsheetBench 输入 SHA 与源 case 一致、每例输出文件名与 case 的 `expected_artifacts` 一致。160-6 仅把错误的字面 `${i}` 输出名改为 tc1/tc2/tc3 各自声明的 `_1/_2/_3` 文件名，并在包 README 中注明为 pilot prompt variant。

该包包含 SpreadsheetBench 160-6、269-43、469-9 各 tc1–tc3，以及 TheAgentCompany 本地改编的 ds-sql-exercise、ds-format-excel-sheets、ds-stock-analysis-slides-local。包不含答案、case evaluator 数据、评分器或校准工作簿。SHA256 清单初次在 macOS 校验时因 CRLF 路径解析失败；修正为 LF 后重传，`shasum -a 256 -c SHA256SUMS.txt` 对 24 个 prompt/input 均返回 `OK`。

PDF 题已在 Mac 侧只读核验：`~/inputs/OpenHands.pdf` SHA-256 `98f0255c0ccb0c7611b0d9272355e71b027b399f547c4c9ff1de2b3e7be3576b`；本地改编 prompt SHA-256 `0eb945441a55f2604a8663b46ac716926b3b2bb4c446b3afae5e0ee62a16a743`。该题可纳入非计分探索，但不是官方 benchmark 分数。

本轮没有 Mac 桌面 Computer Use 控制工具，以上仅完成传递与哈希核验，没有提交豆包任务、打开产品对话或评分。建议的豆包无评分探索范围扩展到 SB 115-31、160-6、177-6、269-43、283-7（tc1 已有运行，tc2/tc3新跑）、469-9、565-19，以及 TAC PDF、SQL、附件版 Excel、股票幻灯片四个本地改编任务。177-6 的任务可观察但评分口径冲突，因此结果必须标 `unscored exploration`。服务型 TAC 题、批量 I-9、58296 暂不启动，分别因服务/输入未核实、隐私授权阻塞、评分/题包缺口。
