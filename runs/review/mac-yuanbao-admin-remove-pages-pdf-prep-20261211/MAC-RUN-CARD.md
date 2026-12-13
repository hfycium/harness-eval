# 元宝 PDF 单题运行卡

状态：仅准备完成，尚未提交产品任务。题目为 TheAgentCompany 1.0.0 `admin-remove-pages-pdf` 的本地文件改编；本地检查通过不等于官方 benchmark 分，官方分保持 `null`。

## Mac 输入

产品输入目录 `input/` 只有一份附件：

| 用途 | 文件 | 大小 | SHA-256 |
|---|---|---:|---|
| 元宝唯一附件 | `input/OpenHands.pdf` | 3,321,735 bytes | `98f0255c0ccb0c7611b0d9272355e71b027b399f547c4c9ff1de2b3e7be3576b` |
| 操作员提示来源，不上传 | `operator/prompt.md` | 304 bytes | `0eb945441a55f2604a8663b46ac716926b3b2bb4c446b3afae5e0ee62a16a743` |

Codex Computer Use 需读取本地 `operator/prompt.md`，将其正文逐字粘贴到元宝对话框。提示正文为：

> Create a shortened version of `inputs/OpenHands.pdf` for printing. Keep the References section and remove all content after it. For this local file adaptation, preserve the first 17 source pages and their content without changing the input file.
>
> Save the completed PDF as `outputs/openhands_short.pdf`.

输入和提示分别来自 Windows 仓库 `cases/private/theagentcompany-admin-remove-pages-pdf/OpenHands.pdf` 与 `cases/public/theagentcompany-admin-remove-pages-pdf/prompt.md`。与既有 Mac 手工包 `runs/review/mac-theagentcompany-manual-batch-20261210/admin-remove-pages-pdf/` 中同名文件逐字节哈希一致。`operator/prompt.md` 仅供操作员读取与粘贴。

跨设备传送包 `product-inputs.zip` 内只有 `OpenHands.pdf`，ZIP SHA-256 为 `8f3aee4842b424bd10ea8f58d7045d20d12056ce4142468ed85cc39a49c2f3b6`。将 ZIP 和操作员侧的 `operator/prompt.md` 通过你已使用且信任的本地方式（如 USB 或本地共享目录）交给另一台 Mac；不要传整个仓库。

建议 Mac 工作目录：`~/Documents/HarnessEval/mac-yuanbao-admin-remove-pages-pdf-20261211/`。其中 `OpenHands.pdf` 是产品附件，`operator/prompt.md` 是操作员侧提示；先创建 `outputs/`，将产品下载的结果另存为 `outputs/openhands_short.pdf`。当前没有已核验的 SSH 主机名/传输密钥，因此本卡不提供或假设 `scp` 连接方式。

## 已有元宝尝试

- `runs/review/mac-theagentcompany-candidate-batch-20261210/admin-remove-pages-pdf/results/yuanbao-run/run-record.md`：附件控件未打开，未上传附件、未提交。
- `.../yuanbao-live-run/record.md`：确认两附件后提交，但产品仅回复已读文件，没有执行任务或产物。
- `.../yuanbao-retry-2/run-record.md`：附件仍未上传，未提交；新会话入口状态异常。

这些尝试都没有可评分产物。本卡准备新的独立运行，不覆盖它们，也不假设相同客户端阻塞已经解决。

## 手动步骤

1. 在建议 Mac 工作目录中核对 `OpenHands.pdf` 与操作员侧 `operator/prompt.md` 的 SHA-256（命令：`shasum -a 256 OpenHands.pdf operator/prompt.md`），应与上表一致。
2. 让 Codex Computer Use 从 `operator/prompt.md` 读取全文；在元宝专家模式中新建空白会话。
3. 将提示正文逐字粘贴到元宝聊天框；只添加 `OpenHands.pdf` 一个附件，不上传 `prompt.md`、ZIP、运行卡、目录、评分器或其他材料。
4. 提交前确认提示正文与 `prompt.md` 完全一致，且界面**仅有一张 `OpenHands.pdf` 附件卡**。不一致或附件卡缺失/多出时停止，不提交；不得把提示另存为附件替代聊天正文。
5. 满足前置条件后才提交任务。完成后将返回的 PDF 下载为 `outputs/openhands_short.pdf`。
6. 保存证据清单中的非敏感运行信息。不要导出或回传完整私人会话、凭据或无关用户信息。

## 预期回收和评分

- 唯一预期产物：`outputs/openhands_short.pdf`。
- 评分：评测侧固定 `local-0.2` 检查 17 页输出、逐页抽取文本与源文件前 17 页相同、72-DPI 页面渲染相同；保留原始 JSON，并另存新的评分记录。
- Checker：仓库 `automation开发/scorers/score-theagentcompany-admin-remove-pages-pdf.py`，SHA-256 `2019cb8a116a1f3b72d3959103eadde082be68ed7ee991d3de57d22e4cc81bbb`。不要把 checker 或历史评分发给产品。
- 官方 PDF 参考与输入第 3 页有已知差异，因此本题不报告官方分。
- 元宝产品隔离、模型身份和内部轨迹均未验证；只记录本次明确上传的 PDF 与实际可见结果，不推断其边界能力。

## 回传证据

- 客户端/版本、可见模型标签、独立新会话是否确认；会话 ID 可见时记录，不截图私人历史会话。
- 提交前 `OpenHands.pdf` 单张附件卡可见且提示正文与文件一致的结果；任一条件不符，记录阻塞并停止。
- 开始/提交/结束时间及来源；界面计时；token 未显示时记“未记录”。
- 最终完成状态、可见回复的简短任务摘要、下载产物的本机路径、大小与 SHA-256。
- 是否出现读取未上传文件、输入被修改或其他异常；出现时停止后续步骤，并保留本实例输入原件。
- 不回传完整私人会话、凭据、账户资料或无关用户信息。
