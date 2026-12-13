# TheAgentCompany 阻塞排查补充记录

检查日期：2026-12-10（Asia/Shanghai）  
报告保存：2026-12-10 17:41 CST

本次只进行阻塞排查和向豆包官方反馈入口提交账号入口问题。未连接 WorkBuddy 连接器、未创建/上传合成数据库、未重跑旧 SQL 会话、未提交产品任务、未评分、未修改旧报告，也未把题包父目录或操作记录交给产品作为工作区。

## WorkBuddy SQLite 连接器详情

- 检查时间：2026-12-10 17:37 CST。
- 产品版本：WorkBuddy 5.12.3。
- 提供方：详情页没有披露提供方的法律实体或授权主体，记录为 **unknown**；目录条目名称不能证明提供方可信。
- 授权范围：两个详情页都没有显示 OAuth/令牌权限、数据范围或授权确认内容。WorkBuddy 官方说明连接器获授权后可按任务访问对应外部服务数据；自定义连接器的范围由其配置决定，官方建议优先使用推荐连接器。因此不能从目录描述推断具体权限。
- 本地 `database.db`：两项均没有说明可以访问/读取本机本地文件，不能确认支持。
- **Tiana Cloud**：详情介绍创建 Web 应用、管理 SQLite 数据库与 Git 源码并发布到 Tiana Cloud；示例涉及创建名为 demo 的 SQLite 实例和查看表结构。这说明其面向 Tiana Cloud 托管环境，不能证明能读本机 `database.db`。
- **落朵连接器总线 V2**：详情介绍连接落朵办公业务数据总线，可查询 SQLite 账本数据；未说明这是本机文件或可选择本地 `database.db`。
- 状态：两项都仍显示“连接”；没有点击。提供方、实际授权范围及本地数据库支持均未确认，未满足可信与权限条件，SQL 保持搁置。未用合成数据库验证。
- 截图：
  - [Tiana Cloud 详情](/Users/dlp--test/Documents/Codex/2026-12-10/mac-theagentcompany-harnesseval-manual-candidates-20261210/outputs/theagentcompany-blocker-audit-20261210/screenshots/workbuddy-tiana-details.png)
  - [落朵连接器总线 V2 详情](/Users/dlp--test/Documents/Codex/2026-12-10/mac-theagentcompany-harnesseval-manual-candidates-20261210/outputs/theagentcompany-blocker-audit-20261210/screenshots/workbuddy-luoduo-details.png)
- 官方说明： [WorkBuddy 连接器说明](https://www.workbuddy.cn/docs/workbuddy/From-Beginner-to-Expert-Guide/Function-Description/Connector)；[WorkBuddy 开放平台连接器文档](https://open.workbuddy.cn/docs/connector)。文档描述的是连接器的通用机制，不包含上述两项的具体提供方、权限配置或本地文件访问承诺。

## 豆包工作账号入口与官方跟进

- 检查时间：2026-12-10 17:40–17:41 CST。
- 客户端版本：2.38.25。
- 可见状态：账户已登录；“新工作任务”、工作台、定时任务、插件/技能、资料库等入口禁用；点击“新工作任务”无响应，界面未给出原因。没有新建或提交产品任务。
- 官方“帮助与反馈”在线咨询答复：建议先完全退出并重开客户端再检查；若仍有问题，提交人工反馈并附当前界面截图，以便工作人员核实账号权限和服务端配置。
- 已向官方人工反馈表单提交了入口禁用描述，界面显示“提交成功”。没有附截图、日志或其他文件。工单/会话编号：unknown。人工答复：尚未收到。按自动答复建议的客户端重启：尚未执行。
- 状态：账号入口阻塞**尚未解除**；已将问题提交官方人工核查，待答复。只有入口恢复后才继续 PDF/Excel 运行。
- 截图：
  - [入口禁用状态（此前检查）](/Users/dlp--test/Documents/Codex/2026-12-10/mac-theagentcompany-harnesseval-manual-candidates-20261210/outputs/theagentcompany-blocker-audit-20261210/screenshots/doubao-work-new-task-disabled.png)
  - [人工反馈提交成功](/Users/dlp--test/Documents/Codex/2026-12-10/mac-theagentcompany-harnesseval-manual-candidates-20261210/outputs/theagentcompany-blocker-audit-20261210/screenshots/doubao-work-human-feedback-submitted.png)

## DSH 正式入口

- 本次检查时间：unknown（未进行新的入口搜索）；沿用此前 2026-12-10 17:30 左右的本机应用和浏览器入口检查记录。
- 版本/登录状态：unknown。此前未找到已安装客户端或已知登录页面。
- 用户要求取得正式安装方式或正确登录地址后再试；截至本补充记录未收到官方入口，因此没有猜网址、安装软件或尝试登录。
- 状态：仍阻塞，等待用户提供官方安装方式或正确登录地址。
- 既有截图：[此前 DSH 入口检查](/Users/dlp--test/Documents/Codex/2026-12-10/mac-theagentcompany-harnesseval-manual-candidates-20261210/outputs/theagentcompany-blocker-audit-20261210/screenshots/dsh-browser-entry-check.png)

## 汇总

| 项目 | 状态 | 是否解除 |
| --- | --- | --- |
| WorkBuddy SQLite / 本地 `database.db` | 提供方、授权范围及本机数据库支持未确认；未连接 | 否 |
| 豆包工作 PDF/Excel | 新任务入口禁用；已提交官方人工核查，等待人工答复；未重启客户端 | 否 |
| DSH | 缺正式客户端安装方式或登录地址 | 否 |
| WorkBuddy 旧 SQL 会话 | 未重跑；旧报告记录的文件隔离边界仍未确认 | 否 |
