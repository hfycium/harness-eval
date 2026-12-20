# TraceTrial L6 用量口径核对（2026-12-18）

## 范围与来源

只复核既有 Codex L6 运行，不启动模型，也不把结论外推到 DSH。

- Run ID：`2026-12-15T140519-122Z-tracetrial-b-l6-goal-revision-001-codex-container-abe7df2a`
- 原始聚合记录：`runs/review/tracetrial-pilot-20261215/runs/2026-12-15T140519-122Z-tracetrial-b-l6-goal-revision-001-codex-container-abe7df2a/artifacts/container/trace/run-050e0c89213e4d889b1235d5041be65a/summary.json`
- 既有运行报告：`runs/review/tracetrial-pilot-20261215/l6-pilot-run.md`

## 逐轮 usage 汇总

`summary.json` 将每次 `codex.turn.completed` 的记录标为 `usage_scope=turn`，共 10 次。逐轮求和与同一 JSON 的 `token_usage` 顶层聚合完全相等：

| 指标 | 10 次 usage 总和 | 解释 |
|---|---:|---|
| input_tokens | 3,713,177 | 每轮 tracer 记录的输入 token 求和 |
| cached_input_tokens | 3,403,520 | input 的缓存子集；不可再次加到 input 或 total |
| cache_write_input_tokens | 0 | tracer 记录值 |
| output_tokens | 125,852 | 每轮输出 token 求和 |
| reasoning_output_tokens | 27,527 | output 内的推理子项，不另加到 total |
| total_tokens | 3,839,029 | input + output；逐轮和与顶层字段一致 |
| cache_hit_rate | 0.91660591 | tracer 顶层比率（约 91.66%），不是独立成本折扣 |
| call_count | 10 | 与十个已完成会话轮次对应 |

交叉核算：`3,713,177 + 125,852 = 3,839,029`；十条 `calls[]` 的 `input_tokens`、`cached_input_tokens`、`output_tokens`、`total_tokens` 分别求和，均与顶层同名值一致。因此已存在记录支持报告 **Codex L6 tracer usage 3,839,029 tokens**，属于 10 轮逐次 usage 的合计，而非单轮或单一最后轮的累计字段。

## 适用范围和未知

- 这是该次 Codex L6 tracer 记录的计量口径。不能据此推断 provider 账单、实际计费金额、服务端实际模型身份或缓存的计费比例；金额保持 `unknown`。
- 每轮 `input_tokens` 随上下文增长；把十轮的每次请求计量相加是 tracer 所提供的整次运行 usage 总量。缓存 token 已包含在 input 里，不能作为额外 token 再相加。
- 所读 L6 材料没有 DSH 十轮运行或 DSH 会话续接证据。DSH 是否能在同一原生会话连续完成十轮仍为 `unknown / not tested`；须由获授权的单次实验和相同 run/session 证据验证。
- 不更改历史 `run.json`、trace、summary、分数或面板数值。本文件只是审计口径说明。
