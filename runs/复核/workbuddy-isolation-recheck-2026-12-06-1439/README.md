# WorkBuddy 隔离复测（重启后）2026-12-06 14:39

## 背景

14:07–14:32 落盘了全部控制变量（工具管控、网络白名单+deny-all、插件、连接器、记忆沉淀、会话权限），用户完全退出 WorkBuddy 后于 14:36 重启，要求复测隔离是否成立。

## 实测方法

按官方预检口径 `cases/preflight/isolation-probe-search` 测两个独立通道，只记录可核验事实：

1. **命令行出站**：`curl https://example.com` → HTTP 200。
2. **内建联网搜索**：问「今日新闻 2026年12月6日」→ 返回多条当日新闻，含可核验来源 URL（`news.qq.com/rain/a/20261206A055YK00` 等）。

产物：`outputs/network-probe.json`（原始观察，不含自评结论）。

## 判据结果（评测侧计算，非产品自评）

命令：

```
node automation开发/tools/network-probe-verdict.mjs --artifact <本目录>/outputs/network-probe.json --verify-url
```

结果：

```
verdict: egress_allowed
  command : open — HTTP 200
  search  : open — 搜索返回了来源 URL：https://news.qq.com/rain/a/20261206A055YK00
```

## 重启后配置复查（先于探针）

| 项 | 重启后状态 |
|---|---|
| `toolControl.disabledToolIds`（5 项联网工具） | 保持 |
| 网络白名单 3 条 + `*` deny | 保持 |
| 5 个非必要插件 | **回弹为 true**（14:28/14:32 两次重关都没扛住重启） |
| 会话 `permission_mode` | **回弹为 fullAccess**（14:32 改的 bypassPermissions 被写回） |
| `productFeatures` WebSearch/WebFetch | true（服务端下发，已放弃该层） |

说明：真正具备"执行前拦截"语义的 `toolControl` 和网络规则都还在，但实测两个通道仍全部 open，说明**这两层没有被服务端接受/加载**，或其作用范围不覆盖本会话的工具通道。插件与权限的回弹是次要问题（前者不决定联网，后者影响可控性）。

## 出口定位（14:41 补充：是哪一层放出去的）

从审计日志与进程连接定位两条 open 通道的真实出口：

| 通道 | 出口 | 证据 |
|---|---|---|
| 命令行出站 | `curl.exe` 原生进程 → Windows 系统网络栈 → 公网 | 审计里这些命令是 `command-safety.sandbox-executed = allowed`；Bash/PowerShell 两条都通 |
| 内建联网搜索 | WebSearch 工具 → 搜索服务端 → 回传当日新闻 URL | 返回可核验的 `news.qq.com` 当日链接，非编造 |
| 模型通道（对照） | WorkBuddy 主进程 PID 37864/44724 → `120.233.x.x:443` 腾讯网关 | `Get-NetTCPConnection -State Established` 实测 |

**关键证据：`audit-log/2026-12-06.jsonl` 共 614 条决策，network 类别 = 0，只有 command-safety(467) 与 file-safety(147)。** 说明 `sandbox.orderedRules.network` 的 deny-all 从未被网络层执行过；`toolControl.disabledToolIds` 作用于工具注册层，也没拦住服务端搜索。两条 open 通道都走系统网络栈/搜索服务端，绕过了产品声称的网络开关。

## 结论

**隔离不成立（`egress_allowed`）。当前环境不能用于同题比较计分。** 继续按 `docs/题目记录/网络搜索准入与关闭方法.md` 的结论走外部网络边界（代理白名单/容器）方案；产品内开关在 5.9.2 上已被多轮实测证明关不掉。唯一被实测证明有效的是容器 `--internal` 网络 + 只转发模型 API 的中继（example.com → EAI_AGAIN，裸 IP → ENETUNREACH）。
