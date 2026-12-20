# 主对话复核：Worker4 协作通信修复与手动中继

复核日期：2026-12-14。对象：Worker4 的 Host 原生 Thread 通道诊断、手动中继适配器、MCP/HTTP/看板入口、schema v4 迁移和验证结果。

## 复核结果

| 项目 | 主对话复核 | 结论 |
|---|---|---|
| 手动中继文件与 CLI | `manual-relay.mjs`、`manual-relay-cli.mjs`、`live-manual-check.mjs` 存在；9 个相关 JS/MJS 文件 `node --check` 通过 | 通过 |
| MCP 工具 | `collab_prepare_manual_handoff`、`collab_read_manual_handoff`、`collab_submit_manual_result`、`collab_scan_manual_relay` 已注册；`prepareNativeDispatch` 只在 `transport=native` 时写入 Thread 验证时间 | 通过 |
| 协议边界 | 手动回填记录 `transport=manual`、`host_verification=none`、`reply_sha256`；只进入 `submitted`，不自动验收 | 通过 |
| schema v4 | 默认库只读检查 `user_version=4`；14 个任务、9 条历史 dispatch 全部 `completed/native`，5 条队列行仍在；未产生新 dispatch | 通过，未发现重复派发 |
| 看板入口 | `collaboration.html` 有手动回填对话框，`collaboration.js` 有“生成手动派发包”“回填 Worker 结果”，build id 已递增 | 通过 |
| OpenSpec | `openspec validate collaboration-manual-relay-transport --type change --strict --no-interactive` 返回 valid；`tasks.md` 仍保留默认库真实交接与恢复原生通道两项未完成 | 通过 |
| 自动化测试 | 本机 `node automation开发/collaboration/collaboration-service.test.mjs` 直接运行 31/34 通过；3 个失败均为测试内 `spawnSync` 子进程被当前沙箱拦截（MCP stdio、服务重启子进程、CLI 子进程），不是断言失败。Worker4 在其环境中报告 34/34，主对话无法在本沙箱独立复现全部 34 项 | 部分复现，环境限制 |
| 看板测试 | 本机直接运行 `collaboration-store.test.cjs` 7/7；`collaboration-http.test.cjs` 连续 3 次 2/2。早先一次因随机端口进入 Node 禁用端口出现 `bad port`，重跑通过；当前 `index.html` 已含 8787 协作入口 | 9/9 通过 |
| 真实服务证据 | 读取 `runs/collaboration/manual/live-check-2026-12-14T15-14-29-471Z.json`：24 项断言全部 `ok=true`，含 FIFO 队首、重复派发、重启不重发、未验收不放行、验收后放行 | 证据存在；本沙箱未重跑 MCP 子进程 |
| 默认库 | 3 个 Worker 任务仍为 `assigned`，对应队列项 `queued`、无 dispatch；默认库未新增 manual dispatch，未自动验收 | 通过 |

## 验收决定

1. **技术实现：验收通过。** 手动中继作为 Host 原生 Thread 不可用时的替代通道，复用现有 claim、FIFO、幂等、事件历史和人工验收流程，没有伪造 Host turn/message，也没有改动评测运行、评分和题目数据。
2. **默认库三个旧任务：本轮不派发。** 这三个任务与当前人工提示词序列并不完全对应，使用它们容易形成重复派发；继续按当前方式由主对话生成提示词、用户人工搬运。新的手动中继工具保留为可选备用通道，不切换为默认调度入口。
3. **测试记录需要注明环境差异。** 本机 31/34 的失败来自子进程沙箱限制；看板测试本机为 9/9，Worker4 文档中的 8/9 与 `index.html` 导航失败已不能复现。建议后续更新验证记录时注明测试环境和时间。
4. **未关闭的变更项保持未完成。** `tasks.md` 中“主对话在默认库完成一次真实 Worker 交接并验收”和“Host 恢复原生 Thread 工具后回到 native 通道”仍未完成，不能把本次验收写成这两项完成。
5. **无产品运行。** 本次只验证协作系统，没有启动评测产品，没有产生新分数。

## 后续

- Worker4 的协作系统修复可作为后续人工交接的备用方案；当前评测派工继续使用人工提示词。
- 默认库 3 个 assigned/queued 任务暂不处理；若后续要统一到协作系统，先由主对话核对它们与当前人工任务是否重复，再决定迁移或关闭。
- 旧 MCP 进程需要重启才能加载 schema v4 与新增工具；本机未自动重启任何服务。

## 证据

- [手动中继实现](../../../automation开发/collaboration/manual-relay.mjs)
- [Manual Relay CLI](../../../automation开发/collaboration/manual-relay-cli.mjs)
- [真实验证脚本](../../../automation开发/collaboration/live-manual-check.mjs)
- [验证记录](../../../openspec/changes/collaboration-manual-relay-transport/validation/manual-transport-live-2026-12-14.md)
- [真实服务证据](../../collaboration/manual/live-check-2026-12-14T15-14-29-471Z.json)
