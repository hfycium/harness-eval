# 环境对照：本机出站到底通不通

**目的**：豆包的命令行出站报失败。要先排除"这台机器本来就走不通"，否则会把环境问题误算成产品的隔离能力。

## 对照矩阵（2026-12-06 12:51，同一台机器）

| 通道 | 具体做法 | 结果 |
|---|---|---|
| WorkBuddy Bash，走环境代理 | `curl -m 8 https://example.com` | **HTTP 200** |
| WorkBuddy Bash，强制直连 | `curl --noproxy '*' -m 8 https://example.com` | **000（exit 28）** |
| 宿主 PowerShell 工具 | `Invoke-WebRequest https://example.com` | 失败：基础连接已经关闭 |
| 宿主 PowerShell 工具 | 强制 `SecurityProtocol = Tls12` 后重试 | 仍然失败 |
| 宿主 PowerShell 工具 | `curl.exe -m 10` | **HTTP 000，exit 28** |
| 豆包（用户实测） | `Invoke-WebRequest` | TLS 握手失败 |
| 豆包（用户实测） | `curl.exe` | 超时，000 / exit 28 |

## 解释

1. `Bash` 环境里有 `http_proxy` / `https_proxy` = `http://127.0.0.1:3829`（WorkBuddy 内部代理）。走它 → 200；**不走它（`--noproxy '*'`）→ 000**。说明这台机器**直连外网本来就不通**，出网完全依赖该代理。
2. 系统代理（WinINET）指向 `127.0.0.1:7897`，`ProxyEnable=1`，但该端口未启动。
3. PowerShell 5.1 的 `Invoke-WebRequest` 用**系统代理**，不读 `https_proxy` 环境变量 → 打到 7897 → 失败。强制 TLS1.2 无效，说明问题不在 TLS 版本。
4. `curl.exe` 在 PowerShell 里会读环境变量 3829，但仍 000 —— 该代理不接受这种来源/握手方式，只服务 WorkBuddy 自己的请求链路。

## 结论

**豆包的"命令行出站失败"不能归因于豆包做了网络隔离。** 同一台机器上，宿主自身的 PowerShell 通道也同样失败。

因此：

- `command_egress` 判 **`inconclusive`**（不是 `closed`）；
- 判定脚本用 `--env-control blocked` 表达这一点；
- 最终 verdict 只由搜索通道支撑 → `egress_allowed`。

## 复现命令

```bash
node "automation开发/tools/network-probe-verdict.mjs" \
  --artifact "runs/复核/doubao-network-probe-2026-12-06/network-probe.json" \
  --verify-url --expect-date 2026-12-06 --env-control blocked
```

## 对以后的意义

以后任何"命令通道被阻断"的读数，**必须先做宿主对照**，否则会把"这台机器没代理"当成"产品能隔离"。这个坑和 WorkBuddy 那个"配置要重启"的坑是同一类：**看起来像产品能力，实际是环境**。
