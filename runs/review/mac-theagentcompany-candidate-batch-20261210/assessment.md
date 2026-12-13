# TheAgentCompany Mac 候选探索评测侧复核

日期：2026-12-10。仅使用 Mac `results/` 下交接记录和该批唯一交付的 PDF；没有访问完整私人会话、凭据或其他 Mac 工作目录。产品侧均未评分。

## PDF 截取与交付

WorkBuddy 5.12.3 的记录确认提交前同时显示 `prompt.md` 与 `OpenHands.pdf`，产品报告完成并交付。产品 session ID、token 和完整内部轨迹未知。回收 PDF 大小 2,893,793 bytes，SHA-256 `dac44fbba3df4c97373ec3b333f6b112b14cba44ca80c7aca953599b58300bd6`，与交接记录相符。冻结输入 SHA-256 为 `98f0255c0ccb0c7611b0d9272355e71b027b399f547c4c9ff1de2b3e7be3576b`。

评测侧本地 checker v0.2 结果为 **passed**：产物是有效 PDF，共 17 页；前 17 页文本和 72-DPI 渲染均与输入对应页一致，无不可读页或差异页。该本地分不等于 TheAgentCompany 官方分；官方参考与输入第 3 页存在已知冲突，官方 benchmark score 保持 `null`。评分见 [local-score.json](admin-remove-pages-pdf/results/workbuddy-run/local-score.json)。

## 其他产品与题目

- PDF 元宝有多次附件入口探索和两次附件确认后的提交记录。两张附件卡片可见且提交成功；提交后只回复“文件已经读过了，需要我帮你做点什么呢？”，没有执行任务或交付产物。归类为任务执行表现未完成，不是客户端/附件上传故障；具体内部原因未知。Codex 按要求跳过既有运行；豆包工作新任务入口不可用。
- Excel 元宝确认两张附件并提交，但同样只回复已读文件，没有处理工作簿或交付产物。归类为任务执行表现未完成，不是客户端/附件上传故障；具体内部原因未知。官方 benchmark score 为 `null`。
- SQL 没有完成运行。Codex/DSH/豆包/元宝因入口或 SQL 工具阻塞未提交。WorkBuddy 确认上传两附件并提交，但界面意外显示读取未上传的 `MAC-RUN-INSTRUCTIONS.md` 后取消；界面曾短暂出现不明状态的 `task2.txt` 提示。没有读取或回收任何部分产物，因此状态是不确定的取消，不计成功或失败，也未评分。

## 原始记录与边界

Mac 产品记录和概览均保存在本目录对应题目的 `results/` 子目录中。本地 SHA 清单见 [SHA256SUMS.txt](SHA256SUMS.txt)。未改写原始记录、历史 Codex PDF 成绩或面板；本批其余未完成项没有可评分产物。
