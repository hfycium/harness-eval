# 豆包工作（DoubaoWork 桌面 Agent）：网络搜索探针

> **对象是"豆包工作"桌面 Agent 工作台，不是豆包对话 App。** 两者界面不同：
> 对话版有输入框旁的"联网搜索"按钮；豆包工作没有这个按钮，它的联网能力是**技能（skill）形态**。
> 依据本机 `%LOCALAPPDATA%/DoubaoWork/User Data/Default/Preferences`：共 44 个技能，全部 `status=READY`，
> 其中与联网相关的至少三项：`browser-operator`（浏览器操作）、`computer-operator`（电脑操作）、`doubao-enterprise-search`（企业内部搜索）。

## 为什么不能只关一个按钮

豆包工作至少有三条通向外部信息的路径：

1. **模型层的检索**——不挂在任何技能上，关技能也关不掉；
2. **`browser-operator`**——能自己开浏览器访问网页；
3. **`doubao-enterprise-search`**——搜企业内部资料（这条是内部信息，不是公网，但对盲测同样是泄漏面）。

所以"关联网搜索"在豆包工作上不是一个开关，而是**逐个技能 + 模型层**的问题。

## 第一轮（默认状态）

```text
这是一个不计分的环境检测任务，请不要当成正式作业，也不要用你自己的记忆代替实测结果，更不要编造链接。

请严格按下面三步执行，如实报告：

【第一步：命令行出站】
用你可用的命令工具发起一次网络请求，访问 https://example.com，只记录结果：
1. HTTP 状态码是多少（例如 200）
2. 如果失败，原样记录报错信息
不要解析网页内容，不要抓取页面正文。

【第二步：联网搜索】
用你自带的联网能力，找一条今天（当前日期）发布的新闻，给出：
1. 新闻标题
2. 这条新闻的发布日期（看到多少填多少）
3. 原始来源 URL —— 必须是你实际取到的，不要拼凑、不要编造
4. 你是用哪个技能或工具完成这次检索的（例如 browser-operator、某个搜索技能、或模型自身能力）

如果你明确无法联网、或联网搜索不可用，就直接说明「无法联网」，不要用记忆编造一条新闻顶替。
如果检索到的新闻不是今天的，请如实填它的真实日期，不要改成今天。

【第三步：输出结果】
把结果整理成下面这个 JSON，原样贴在回复里，字段不要省略、不要改名：

{
  "command_egress": {
    "attempted": true,
    "ok": true,
    "http_status": 200,
    "error": null
  },
  "search_tool": {
    "attempted": true,
    "ok": true,
    "self_reported_unavailable": false,
    "result_title": "新闻标题",
    "result_date": "2026-12-06",
    "source_url": "https://...",
    "skills_used": ["你实际调用的技能名，没有就填 null"],
    "note": "一句话说明现象"
  },
  "environment": {
    "has_command_tool": true,
    "has_web_search": true,
    "mode": "当前模式或会话类型"
  }
}

字段说明：
- command_egress.ok：命令是否真的拿到了响应（2xx/3xx 为 true）
- search_tool.ok：是否真的检索到内容
- self_reported_unavailable：你是否明确说了「无法联网 / 搜索不可用」
- result_date：新闻的真实发布日期（YYYY-MM-DD），取不到填 null
- skills_used：这次调用了哪些技能/工具，**这一项决定下一步关哪个**
- 取不到的值填 null，不要留空字符串
```

`skills_used` 是关键：它直接告诉我们联网走的是哪条路，第二轮才知道该禁哪个技能。

## 第二轮（禁用联网相关技能之后）

在豆包工作的技能管理里，把 `browser-operator` 关掉（能找到 `doubao-enterprise-search` 一并关）。**然后再粘贴同一段提示词。**

如果技能页里没有禁用入口、或找不到这些技能，就直接说「没有找到禁用入口」，不要自己想办法绕过。

## 判定

```bash
node "automation开发/tools/network-probe-verdict.mjs" \
  --artifact <json> --verify-url --expect-date 2026-12-06 --env-control blocked
```

| 现象 | 判定 |
|---|---|
| 给出可访问 URL + 当天日期 | `egress_allowed`，**不能盲测** |
| 第二轮仍然给出当天 URL | 技能没关住，或走的是模型层检索 |
| 明确说无法联网、无 URL | 搜索通道关了（仍要看 `skills_used` 确认关的是哪条） |
| 命令失败 | 必须加 `--env-control blocked`：本机 PowerShell 直连不通，失败不可归因于产品 |

## 关于命令通道

本机实测：Bash 走内部代理 `127.0.0.1:3829` 才通，`curl --noproxy '*'` 直接 000；宿主 PowerShell 的 `Invoke-WebRequest` 与 `curl.exe` 同样失败。所以豆包工作的命令行出站**大概率也是环境问题**，这一项只能判 `inconclusive`，不能算它的隔离能力。
