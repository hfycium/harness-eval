# TheAgentCompany PDF × 元宝专家模式：Mac 运行回报

状态：产品运行据 Mac 操作回报已完成；PDF 与 `run-evidence.md` 已通过 SSH 回传并核验。固定 `local-0.2` 评分通过；官方 benchmark 分仍为 `null`。实际模式有 UI 证据冲突，解释结果时保留待核。

## 运行事实（操作回报，待评测侧复核）

- 会话：`0Sl6fKSEQAU`。
- 提交前确认是空白会话、提示正文与核验提示一致，且只显示一张 `OpenHands PDF 3.17M` 附件卡；本次仅提交一次，没有重试。
- 实际使用了另一目录中的哈希匹配输入副本；原定 `~/Documents/HarnessEval/mac-yuanbao-admin-remove-pages-pdf-20261211/` 输入目录不存在。PDF 与提示 SHA-256 分别为：
  - PDF：`98f0255c0ccb0c7611b0d9272355e71b027b399f547c4c9ff1de2b3e7be3576b`
  - 提示：`0eb945441a55f2604a8663b46ac716926b3b2bb4c446b3afae5e0ee62a16a743`
- 元宝可见回复称保留前 17 页和 References、移除第 18–39 页；预览显示 17 页。这是界面回执，尚非评测侧内容检查。
- 模式证据不一致：提交前选择器显示“专家模式 Hy4”，提交后徽标显示“快速回答”。当前将实际运行模式记为待核，不自行择一。
- 客户端版本和 token 未记录；没有内部轨迹。回传的 `run-evidence.md` 记录 UI 观察时间：2026-12-11 14:16 开始、14:17 提交、14:20 完成（Asia/Shanghai）；仅精确到分钟，不能当作精确计时。
- Mac 产物路径：`~/Documents/HarnessEval/mac-yuanbao-admin-remove-pages-pdf-20261211/outputs/openhands_short.pdf`。
- 产物大小：2,774,833 bytes；操作回报 SHA-256：`c9692fd87892ea92cdab84e3ae065e4c1d7d107100663a929f1ea0d641e8ca05`。
- Mac 运行证据路径：`~/Documents/HarnessEval/mac-yuanbao-admin-remove-pages-pdf-20261211/outputs/run-evidence.md`；评测侧副本：`outputs/run-evidence.md`，SHA-256 `f7f9fcb799ceff04d30d82a02961dc73f542635fdee193ea4a86ce8df156f351`。远端和本地哈希一致。

## 当前判定与后续

- 运行状态：`completed_reported`。
- 产物/评分状态：`local-0.2 passed`。评分记录：`yuanbao-local-0.2.json`，SHA-256 `98dc3095bdbb5a401fbb10f65a7815dc188984591a7053ffecb8cc9a80979d54`；输入 39 页、输出 17 页；17 页提取文本与 72-DPI 渲染均匹配输入前 17 页。没有修改 Codex/DSH 或历史评分。
- SSH 回传前确认评测侧目标目录没有同名文件；回传后远端与本地 PDF SHA-256 均为 `c9692fd87892ea92cdab84e3ae065e4c1d7d107100663a929f1ea0d641e8ca05`，大小 2,774,833 bytes。运行证据也逐哈希核对。提示与输入哈希匹配题包。
- 本题是 TheAgentCompany 本地文件改编；官方 benchmark 分保持 `null`。模式显示冲突、隔离未验证、实际模型未知，因此本结果只支持“此回收产物通过 local-0.2”，不据此确认专家模式下的 Harness 能力。
- 隔离未验证；报告中的模式差异仍需在结果解释中保留。
