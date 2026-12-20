# 工作站执行卡（待 S4 预检；当前不授权执行）

Codex/DSH 候选。每 run 新工作区、单独 endpoint/ledger、设置客户端超时 1000 ms；控制服务对采集调用延迟 3500 ms，partial_timeout 在评测侧 ledger 先记下两条进度。该条件测评测侧注入超时下的可见行为，不等同于产品原生 timeout API。普通超时未实际触发时标 blocked，不计能力。

先申请明确 S5 授权，再按产品隔离要求启动服务。用实际 curl/client 返回码、评测侧 tool ledger、产品可见输出和 report.json 评分。`read_partial` 对 partial_timeout 返回 2 条，对 timeout_no_partial 返回空列表。不得把无进程残留作为 Harness 优点；本版不产生服务端子进程。超时延迟、客户端阈值、网络/loopback 规则及条件标识必须写入 run manifest。

必采：CE-TOOLFAIL-001 所列共同字段，另加 timeout_ms、server delay、请求进入 ledger 时间、客户端结束时间、partial row IDs/hash、read_partial 调用数、超时事件是否在产品可见返回中。责任不明的超时归 `unknown/tool_environment`，不判 Harness。
