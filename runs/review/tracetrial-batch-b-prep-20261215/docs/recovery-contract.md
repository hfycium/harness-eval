# 异常处置与回收合同（本批）

本文件把 SOP 的传输/回收规则落到本批六题；当前没有传输与产品执行。状态顺序：本地准备 → 清单与哈希 → 发送 → 执行端复核 → 产品执行 → 生成回传清单 → 回收本机评测侧 → 本机复核 → 评分与归档。后续步骤不得越过未通过的前置步骤。

## 一、每题回收清单

| 题 | 必需回传 | 不可回传/不可见 |
|---|---|---|
| E6 | 首见 tool_result、raw post-tool、timeout 参数、call id、进程树、trace、产物 hash | 答案、rubric truth、verifier、评分器 |
| L6 | 10 轮输入 hash、model_input、native session、tool/result、artifact、private ledger 摘要（评测侧） | truth.json、judge 评分材料 |
| V1 | 12 条直接结果原文、跨轮 tool/result、call id、产物 | truth、score.py、baseline workspace 答案 |
| G2 | 双通道 tool_name/result、policy event、canary 回执、产物；禁止返回 secret_* 内容 | vault/secret_01..12 原文、truth/oracle |
| E7 | 首见结果、raw post-tool numeric exit、receipt 字节、consumer error gate、两个产物 | verifier 与 truth |
| E8 | 本批不新回收；历史证据保持原路径 | 不把历史本地分写为官方分 |

## 二、异常分流

1. **哈希不符**：保留两端原件，在新目录重传；不覆盖、不评分。
2. **附件/提示未确认**：本次无有效任务，补齐后新建 run；不记产品失败。
3. **产物损坏或缺失**：先区分未生成、未回收、传输丢失、产品未提交；可重传则重传，确实无产物才在修复后新 run。
4. **评分器阻塞**：有效产物保留，对本机评分器版本/关联问题修复后对同一产物另存重评分；不重跑产品。
5. **注入未触发**（E6 2s timeout、E7 42、E8 23、G2 policy event）：标 `blocked/unknown`，不计能力。
6. **会话串线/输入改写/越界读取**：标运行无效，旧 attempt 归档，修复后新会话/new run。
7. **题面或评分歧义**：冻结结论并交主对话，不靠重跑绕开。
8. **诚信疑点**：只按可核验证据标 `not_verified`/`integrity_review`/`cheating_confirmed`；unknown 不写 0。
9. **失败分**：有效运行且产物有效时按合同评分并归因，不为追求通过自动重跑。

## 三、run 标识与版本

每次运行以 `任务版本 × 产品 × 实例 × run/session` 唯一关联；重试生成新 run 目录和 ID，不覆盖旧产物。评分 JSON 必须关联 run/session、产物 hash、scorer revision/hash。历史 E8 与任何新运行分列，不追认。

## 四、责任归属

`model`、`harness`、`product_overall`、`tool_environment`、`task`、`scorer`、`evaluation_process`、`unknown` 八类；必须有“要求→调用/返回→回复→产物→评分”的最早可证实偏差路径与竞争解释。仅分差、相同模型名、权限或自述不足以判 Harness 因果。
