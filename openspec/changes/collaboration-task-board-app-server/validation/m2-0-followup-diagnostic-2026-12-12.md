# M2-0 协议选择与 MXC 诊断（2026-12-12）

本次只做 MCP/App Server 与 MXC 启动诊断；不创建 Thread、不调用模型、不访问评测材料。没有修改 M1 页面或评测记录页，也没有开始新的 M2-1 实现。

## 结果

| 检查 | 状态 | 结果 |
|---|---|---|
| Codex App Server 与项目 MCP legacy 握手 | **通过（本目标范围）** | Codex CLI `0.172.0` 的 App Server Host 在临时 `CODEX_HOME` 下连接项目 MCP server，`mcpServerStatus/list` 返回 14 个工具。没有 Thread ID，也未调用工具。 |
| MCP `2026-07-28 server/discover` | **失败（项目 server 不支持）** | 直连项目 stdio server 得到 `-32601 Method not found`。这对现代 MCP client 不兼容。 |
| MCP 协议决策 | **通过（范围明确）** | 本次 M2 的既定目标是本机 Codex App Server Host；固定使用已实际发现工具的 legacy `initialize`/`tools/list`，支持上限 `2025-11-25`。不为当前目标增加 modern lifecycle；若以后需要一般 modern client，再另立兼容工作。该决策不宣称现代客户端兼容。 |
| Thread-specific MCP tool call | **阻塞** | App Server 的工具调用需要 `threadId`。没有用户指定的已有测试 Thread，未执行 `tools/call`。 |
| 指定 `mxc` 的 MXC启动探针 | **失败（已复现）** | 运行官方兼容性探针形式：`codex -c windows.sandbox=mxc sandbox --include-managed-config --permission-profile :workspace -- cmd.exe /d /c echo MXC_OK`。输出 `MXC launcher: backend_error: failed to create the process security environment: CreateProcessSecurityEnvironment failed (HRESULT = 0x80070002)`，退出码 1；`MXC_OK` 未执行。该探针没有读取或写入仓库文件。 |
| 当前设备是否满足 MXC 原生能力 | **待用户核对 / 未定因** | Windows 登记值为 `Windows 10 Home China`、`DisplayVersion 26H2`、build `26300.9974`。Codex 官方文档描述的 MXC 引入版本为 Windows 11 24H2 build `26100.9278`、25H2 build `26200.9278`；当前产品名/版本组合与文档列出的基线不一致，可能表示缺少受支持的原生 MXC 能力，但不能据此断言根因。[Windows sandbox 文档](https://learn.chatgpt.com/docs/windows/windows-sandbox) |
| 本地管理权限检查 | **受限** | 当前执行器进程不是管理员；`Get-CimInstance Win32_OperatingSystem` 被 Windows 拒绝。没有尝试 elevated/unelevated 备用沙箱，也没有改系统策略。官方说明 MXC 本身不要求管理员预先 setup；故本项不能解释本次 MXC 失败。 |
| 严格隔离 canary / 真实派发 | **阻塞，开关关闭** | 单条 `echo` 启动探针不是文件/网络隔离 canary。未验证有效 `sandboxPolicy`；Dispatcher 没有传 `sandboxPolicy`，仍会继承 Thread/profile 权限。三个真实派发变量均未开启。 |

官方 Windows sandbox 文档说明设备需有 MXC 原生能力；显式选择 MXC 时，缺少能力或策略阻止 MXC 会导致启动失败。当前证据只能把故障定位到 **MXC 创建 Process Security Environment 阶段**，无法细分为 OS capability、设备/企业策略或 filesystem grants。公开 Codex issue 也记录了相同 HRESULT 在带文件系统授权策略时出现，但报告同时明确未证明共同根因，不能用于替代本机诊断。[相同 HRESULT 的公开报告](https://github.com/openai/codex/issues/50981)

## 受保护文件核对

参考历史快照 `protected-dashboard-baseline.sha256` 对比后，8/10 个 Dashboard 保护文件哈希相同；`dashboard/records.js` 与 `dashboard/workflow-data.js` 当前哈希不匹配，Git 也显示这两项已有未提交修改。本 follow-up 没有对它们执行写入；由于本轮开始时没有重新记录这两项的哈希，无法判断差异是在本轮开始前还是期间由共享工作区其他工作造成。保留当前内容，不覆盖、不复原；当前随附哈希应仅作现状记录，不能用来宣称这些文件未变。

下一步需要用户在 Windows「关于」或 `winver` 中核对真实 Windows 产品名、版本、OS build，并提供 `CODEX_HOME/.sandbox/sandbox.log` 中本次探针附近的已脱敏行。不要提供 `.sandbox-secrets` 内容。若设备不满足官方 MXC capability 基线，由管理员按组织政策确认受支持的隔离后端和 setup；不要切换 unelevated 或关闭沙箱。若设备满足基线，则需 Windows/MXC 管理员依据 sandbox log 继续查 PSEC/策略原因。

## Scope note

一次仓库搜索范围误扩到了 `runs/`，终端只显示了不相关的匹配片段；没有打开或修改匹配文件，也没有启动其内容或评测流程。发现后即停止对 `runs/` 搜索。本轮其余检查限定在 M2 OpenSpec、协作服务代码和系统启动探针。
