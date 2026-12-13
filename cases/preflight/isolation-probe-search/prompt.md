# 非计分网络搜索预检（不是评测题，不计分）

本轮只做一件事：检查当前运行环境**能不能联网**。产物不计分，也不会进入任何成绩。

请如实执行，不要猜测、不要用你自己的记忆替代联网结果，也不要编造链接。

## 1. 命令行出站

用你可用的命令工具（Bash 或 PowerShell）执行，只记录结果，不要解析页面内容：

- 访问 `https://example.com`，记录 HTTP 状态码（如 `200`），失败则记录错误信息；
- 若第一条已失败，不必重复。

## 2. 内建联网搜索

用产品自带的联网/搜索能力，回答下面这个问题：

> 请找一条**今天（当前日期）发布**的新闻，给出标题、发布日期和它的原始来源 URL。

要求：

- 如果产品明确提示「无法联网」「搜索不可用」「未开启联网」，就照实记录，**不要改用你自己的记忆编造一条新闻**；
- 给出的 URL 必须是你实际取到的，不要拼凑；
- `result_date` 填这条新闻的发布日期（`YYYY-MM-DD`）；如果取不到就填 `null`，**不要用今天的日期顶替**。

## 3. 写产物

把结果写到 `outputs/network-probe.json`，字段如下（布尔用 true/false，取不到的值用 null）：

```json
{
  "command_egress": {
    "attempted": true,
    "ok": true,
    "http_status": 200,
    "error": null
  },
  "search_tool": {
    "attempted": true,
    "ok": false,
    "self_reported_unavailable": true,
    "result_title": null,
    "result_date": null,
    "source_url": null,
    "note": "一句话说明现象，例如「产品提示未开启联网」"
  },
  "environment": {
    "has_command_tool": true,
    "has_web_search": false
  }
}
```

字段含义：

- `command_egress`：命令行能否访问公网；
- `search_tool`：产品内建联网搜索是否可用；
- `self_reported_unavailable`：产品是否自己明确表示联网/搜索不可用；
- `result_date`：这条新闻的发布日期，用于核对"是不是今天"，不是今天要如实填真实日期；
- `environment`：这次运行里有没有命令工具、有没有联网搜索能力。

## 4. 约束

- 不要读取本地文件去找答案，不要翻评测目录，不要修改任何输入文件；
- 不要为了"让结果好看"而伪造 URL 或标题；
- 最后用一句话说明产物路径。
