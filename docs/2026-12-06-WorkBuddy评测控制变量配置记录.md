# 2026-12-06 WorkBuddy 评测控制变量配置记录

> 审计底稿。对应的机器可读状态：`automation开发/configs/network-policy/workbuddy.json` 的 `control_variables`；策略方法正文见[网络搜索准入与关闭方法](题目记录/网络搜索准入与关闭方法.md#41-workbuddy)。
> **本记录只说明"改了什么"，不证明"隔离成立"。新配置尚未复测。**

## 时间与范围

- 执行时间：2026-12-06 14:07–14:12（GMT+8）
- 目标：为 HarnessEval 同题比较收敛 WorkBuddy 侧变量，重点压掉联网入口。
- 备份后缀：`.harness-bak-20261206-140735`，三份原文件均已备份，可直接覆盖回滚。

## 文件级改动

### 1. `C:/Users/21157/.workbuddy/settings.json`

| 项 | 改动 |
|---|---|
| `claw.channels.wechatmp.enabled` | `true → false`（外部触发通道） |
| `enabledPlugins` | 10 项置 false：`weixinpay`、`tencent-docs-plugin`、`sheetagent`（旧重复）、`tencent-pptx`、`tencent-docx`、`agent-browser`、`find-skills`、`ardot`、`workbuddy-pptx`、`workbuddy-docx` |
| `enabledPlugins` 保留 true | `workbuddy-sheetagent`（表格题需要）、`subscription-gate`、`wecom-a2a-auth`（基础设施，未动） |
| `sandbox.orderedRules.network.customized` | `false → true` |
| `sandbox.orderedRules.network.rules` | 依次写入 `www.workbuddy.cn` / `copilot.tencent.com` / `wb.tencentbuddy.com` 三条 allow，最后一条 `*` deny |

JSON 已用 `json.load` 校验通过。写入后 `mcp.json` 与备份逐字一致，未改动。

### 2. `C:/Users/21157/.workbuddy/local_storage/entry_4348632e75ae0692960c04ccaf0a17df.info`

`productFeatures` 缓存中置 false 15 项：`WebFetch`、`SummaryWebFetch`、`WebSearch`、`DynamicAddWebSearch`、`BrowserUse`、`A2AOutbound`、`KnowledgeBase`、`TencentDocsKnowledge`、`TencentLexiangKnowledge`、`ImaKnowledge`、`TencentNetDriveKnowledge`、`SkillRecommend`、`BeforeConversationRecommend`、`CrashReportToggle`、`PerfMetrics`。

保留 true：`Mcp`、`Skills`、`Sandbox`、`ScheduledTasks`、`MemoryManagement`、`Connector`。

**证据强度：低。** 该文件是服务端下发的本地特性缓存，重启或服务端刷新可能覆盖；不能作为隔离证据。

### 3. `settings.json` 的 `toolControl` 字段（14:19 补充，真正的工具管控）

从客户端代码确认：工具管控配置落在 `settings.json` 根级 `toolControl`，服务端按此字段在执行前拦截；本机 5.9.2 的安全中心里**没有可见的「智能体工具管控」入口**，所以不再要求 UI 操作。

```json
{
  "version": 1,
  "disabledToolIds": [
    "builtin:WebFetch", "builtin:SummaryWebFetch", "builtin:WebSearch",
    "builtin:DynamicAddWebSearch", "builtin:WebBrowserFetch"
  ],
  "disabledMcpServerIds": ["garmaple", "bilibili-mcp"],
  "disabledMcpToolIds": [],
  "customMcpEnabled": true
}
```

`customMcpEnabled` 必须为 `true`：`harness-eval-task-queue` 是自定义 MCP，关掉会连 harness 一起断。工具 ID 格式 `builtin:<ToolName>` 由客户端 `toTool()` 生成；不在目录里的 ID 会被规范化时丢弃，不会报错。

## 有意未动

- `mcp.json` 中的 `garmaple`、`bilibili-mcp`：配置保留，改由 `toolControl.disabledMcpServerIds` 禁用。
- `harness-eval-task-queue` MCP 及其 `QUEUE_ROOT` / `ROOT` 环境变量：harness 必需，保持原样。
- 连接器授权、记忆文件：未重置、未删除。
- 自动化：只有「WorkBuddy签到助手 · 每日自动签到」且状态为 PAUSED，无需处理。

## 仍需 UI 手动完成

1. 专家·技能·连接器：断开 Agent Mail、腾讯文档。
2. 输入框底部权限：当前会话 `permission_mode = fullAccess`，评测前必须切回「默认权限」。
3. 设置 → 功能：关闭「生成对话记忆」「本地技能与记忆沉淀」。

## 验证状态

- 旧证据：`verification.run_id = 2026-12-06T043606-181Z-isolation-probe-search-workbuddy-0d1155a6`，verdict `egress_allowed`。该读数发生在 14:07 重新施加配置**之前**，不得用于判定新配置。
- 新配置尚未重启、尚未跑探针；`network-policy/workbuddy.json` 的 `verification` 字段刻意保持旧值，避免把"写了开关"误记成"已隔离"。
- 复测判据：完全退出 WorkBuddy（确认无 `WorkBuddy.exe`）→ 重启 → 复查上述开关仍存在 → 跑 `isolation-probe-search`。只有新 verdict 为 `egress_blocked` 才可更新策略文件并进入同题比较。
- 若模型通道中断：说明白名单未覆盖真实模型出口，需补 allow 域名或按备份回滚；不得为恢复模型而直接放开 `* deny`。

## 回滚

把 `.harness-bak-20261206-140735`（14:07 三份）、`settings.json.harness-bak-20261206-1419`（14:19 加 `toolControl` 前）、`.harness-bak-20261206-1428`（14:28 复查前）、`workbuddy.db.harness-bak-20261206-1432`（14:32 改权限前）按时间倒序覆盖回原路径即可。注意 `workbuddy.db` 需在 WorkBuddy 完全退出后回滚，避免运行时写回。

## 14:28 复查（用户反馈"关了，检查一下"）

逐项复核磁盘与数据库实际状态，结论分三类：

**仍保持（无需重做）**

| 项 | 实测值 |
|---|---|
| `toolControl.disabledToolIds` | 5 项联网工具禁用，完整保留 |
| `toolControl.disabledMcpServerIds` | `garmaple`、`bilibili-mcp`（14:28 追加 `agent-mail`，见下） |
| 网络白名单 3 条 + `*` deny | 完整保留，`customized: true` |
| `claw.channels.wechatmp.enabled` | `false` |
| 自动化 | 仍只有签到助手且 PAUSED |
| `agent-browser` / `find-skills` 插件 | 仍为 `false` |

**用户已完成（UI 操作生效）**

- 记忆沉淀：`app/app-config.json` 实测 `generateMemoryEnabled=false`、`localMemoryEnabled=false`、`disableLocalSkillsMemory=true` —— 「生成对话记忆」「本地技能与记忆沉淀」已关。
- 腾讯文档连接器：`list_installed_plugins` 实测 `tencent-docs` / `github` / `tmeet` 均 `bound=true, enabled=false`，已断开。

**回弹或仍未达成**

1. **插件回弹**：14:07 置 false 的 10 项里，`weixinpay`、`tencent-docs-plugin`、`ardot`、`workbuddy-pptx`、`workbuddy-docx` 在重启后被客户端改写回 `true`（`tencent-pptx` / `tencent-docx` 旧键消失，`sheetagent` 旧键被 `workbuddy-sheetagent` 取代）。14:28 已重新置 false，备份 `settings.json.harness-bak-20261206-1428`。**需重启后再核一次；若再回弹，说明客户端按内置清单强制开启，不能靠该文件维持。**
2. **`productFeatures` 15 项全部回弹为 `true`**（缓存 `updatedAt=1796538421259`，14:27 刷新）。证实该文件由服务端下发、本地写入不可靠。**已放弃这一层，隔离只以 `toolControl` 为准**；探针若仍 open，优先怀疑 `toolControl` 未被服务端接受。
3. **Agent Mail**：会话上下文仍显示 `agent-mail connected`，且它不在连接器列表里（`list_installed_plugins` 无此项，是内置能力）。14:28 已把 `agent-mail` 追加进 `toolControl.disabledMcpServerIds`；此项能否禁用内置 MCP **未验证**。
4. **会话权限**：14:32 已从文件层处理。`permission_mode` 只存在 `workbuddy.db` 的 `sessions` 表（无全局开关），已把当前会话 `fullAccess → bypassPermissions`（本客户端 UI 的「默认权限」对应值），DB 备份 `workbuddy.db.harness-bak-20261206-1432`。**注意：这是当前会话记录，客户端进程内可能仍缓存旧值，须重启后复查；且该文件是运行时数据库，有被客户端写回的风险。**
5. **验证状态未变**：verdict 仍是旧 run 的 `egress_allowed`，没有新探针读数。

## 14:32 收尾（用户要求"帮我关掉"）

在 14:28 基础上把能文件层处理的都处理了：

- 5 个回弹插件重新置 false，复查仍为 false。
- `agent-mail` 追加进 `toolControl.disabledMcpServerIds`（它是内置能力，不在连接器列表，效果待重启验证）。
- 当前会话 `permission_mode` 由 `fullAccess` 改为 `bypassPermissions`，复查 DB 已写入。

**当前唯一不能靠文件层证明的仍是"隔离是否成立"**：`toolControl` / 网络规则 / 权限都已落盘，但我们都无法确认服务端是否接受、运行时是否加载。必须按下面流程复测，verdict 不变就仍不可计分。

## 一句话

**14:32：文件层能关的都关了——工具级拦截、网络规则、插件、Agent Mail、记忆沉淀、连接器、微信通道、会话权限均已落盘；`productFeatures` 缓存因服务端刷新已放弃。但缺少新探针读数，现状仍是"已施加、未验证、不可计分"。**
