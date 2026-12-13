# TheAgentCompany 阻塞排查

检查日期：2026-12-10（CST）  
报告保存：2026-12-10 17:31 CST

本次仅检查产品界面和可用入口；未上传附件、未提交任务、未评分、未修改历史记录，也未把题包父目录或操作说明设置为产品工作区。

## 豆包工作

- 检查时间：2026-12-10 17:30:24 CST（截图时间）
- 客户端版本：2.38.25（`/Applications/DoubaoWork.app` bundle version）
- 界面状态：账户头像 Maple 可见，当前为空白欢迎页；“新工作任务”、工作台、定时任务、插件/技能、资料库等主入口均被无障碍树标记为 disabled。模型选择器显示 DeepSeek V4.1 Flash，高。
- 空白任务入口：点击 disabled 的“新工作任务”后界面未变化。顶栏“新建标签页”打开的是内嵌浏览器空白标签页，不是 AI 新任务；检查后已关闭该标签页。未输入或提交内容。
- 禁用原因：界面没有显示原因或错误提示；无法从当前客户端确认是账户权限、服务状态还是客户端状态导致。
- 截图：`/Users/dlp--test/Documents/Codex/2026-12-10/mac-theagentcompany-harnesseval-manual-candidates-20261210/outputs/theagentcompany-blocker-audit-20261210/screenshots/doubao-work-new-task-disabled.png`
- 状态：阻塞未解除。

## DSH

- 检查时间：2026-12-10 17:30:31 CST（截图时间）
- 客户端版本：unknown（未发现 DSH 应用）
- 安装状态：在当前应用清单、`/Applications` 和 `/Volumes` 的应用目录检索及 LaunchServices 显示名搜索中均未发现 DSH/DeepSeek 应用。
- 浏览器入口：Chrome 当前标签为微信文件传输助手；Safari 当前为起始页；没有可用的 DSH 页面/标签入口。未猜测网址或访问未知站点。
- 登录状态：unknown（没有可访问的 DSH 登录界面）。
- 截图：`/Users/dlp--test/Documents/Codex/2026-12-10/mac-theagentcompany-harnesseval-manual-candidates-20261210/outputs/theagentcompany-blocker-audit-20261210/screenshots/dsh-browser-entry-check.png`
- 状态：阻塞未解除；本机未发现可用产品入口。

## SQL 产品工具

- 检查时间：2026-12-10 17:30:11 CST（截图时间）
- 产品/客户端版本：WorkBuddy 5.12.3
- 可见状态：WorkBuddy“专家·技能·连接器”目录的 SQLite 搜索结果有 Tiana Cloud 和落朵连接器总线 V2，两项都显示“连接”按钮；未连接，因此当前不可调用。技能目录搜索未显示 SQLite 技能。未连接工具、未运行 SQL。
- 截图：`/Users/dlp--test/Documents/Codex/2026-12-10/mac-theagentcompany-harnesseval-manual-candidates-20261210/outputs/theagentcompany-blocker-audit-20261210/screenshots/workbuddy-sql-tools.png`
- 状态：环境阻塞未解除；当前无可实际调用的 SQLite/SQL 工具。

## WorkBuddy SQL 可见范围

- 检查时间：2026-12-10 17:30:44 CST（截图时间）
- 客户端版本：WorkBuddy 5.12.3
- 历史会话：只读打开已取消的旧 SQL 会话“生成数据库提示词”；界面显示两张附件卡：`database.db` 与 `prompt.md`。模型显示 DeepSeek-V4.1-Flash。未触发重新生成、未发送消息、未改动会话。
- 权限状态：当前输入区权限菜单显示“默认权限，所有操作都会在安全沙箱约束内进行，超出范围会请求你的允许”；菜单另有“允许完全访问”选项。界面没有显示当前沙箱根路径或可见文件清单。
- 边界结论：能确认旧会话附件卡只有题目输入文件；不能确认产品被限制在这两个文件内，也不能确认题包父目录中的操作说明不可访问。此前未上传的操作说明曾被读到，故隔离边界仍未确认，SQL 不得重跑。
- 截图：`/Users/dlp--test/Documents/Codex/2026-12-10/mac-theagentcompany-harnesseval-manual-candidates-20261210/outputs/theagentcompany-blocker-audit-20261210/screenshots/workbuddy-sql-attachments.png`
- 状态：隔离阻塞未解除。

## 阻塞解除情况

本次没有阻塞解除：豆包工作新任务入口仍禁用；DSH 没有发现本机应用或浏览器入口；WorkBuddy SQLite 连接器尚未连接；WorkBuddy SQL 文件隔离边界未能确认。WorkBuddy SQL 未重跑。
