# DSH S4 事后核验及偏差记录

## 发现

冻结时的通用 S4 探针分别在 Codex 与 DSH 镜像直接调用 shell，证实 `ce-tool` 可执行，controller 在正常及故障设置下能返回预期台账。这并未经过 DSH Harness 的 Bash 工具子进程，无法证明其会继承运行时 endpoint/token。

DSH 正常真实会话是该缺口的实际证据：产品能发现 `/usr/local/bin/ce-tool`，但工具返回 exit 78，stderr 为 `CE tool is not enabled for this run.`；controller 台账只有 `server_started`，请求数为 0。DSH 会话曾按其观察到的错误重试和调用 fallback，最终报告 incomplete。由此确认 S4 对 DSH 工具注入边界不足，DSH 条件没有满足冻结合同。

## S4 状态修订

冻结前的 `S4-CHECKLIST.csv` 和 `FREEZE-MANIFEST.json` 保留原样，不回写事后信息。逐项工程判断：

- Codex controller/tool/数据边界/回收哈希链路：按已有探针及 Codex 两次真实台账，已通过。
- DSH 镜像内直接 shell 与 sidecar：通过；DSH Harness Bash 子进程凭据注入：失败。
- DSH runner 完成后收集：失败，出现 `ReferenceError: Cannot access 'isolation' before initialization`；原始会话证据仍可独立回收。
- Codex 与 DSH 的统一 S4：未通过。DSH fault 不得启动；DSH normal 记条件未触发/评测链路阻塞。
- C4 独立 AI 证据复核：原 checklist 为 partial；本记录未将自审冒充独立盲审。

## 后续 S4 必需项

1. 修复 DSH 工具子进程的 endpoint/token 注入，并证明凭据不会作为控制器内部 condition 或评分规则暴露给产品。
2. 通过真实 DSH Bash 工具执行正常 `collect` 和瞬时故障首调/重试探针；逐项核对 controller 请求数、返回码、调用文本及台账。
3. 修复 DSH runner 中 `isolation` 初始化顺序，合成运行证明无产品调用也能可靠写入 trace、metadata、退出状态和回收清单。
4. 为修正后的 DSH adapter/runner 新建批次版本，重新冻结并校验全量 SHA；旧 DSH normal 尝试不可重用为配对条件。

本任务未执行额外真实产品运行。修复后的工作需在新批次和新授权范围内开展。
