# Proposal: TraceTrial E7 探索性试跑与 Linux 预检（W3-TRACETRIAL-PILOT-01）

## Why

主对话已批准方案 B 进入实验准备并授权本轮 E7 限定真实试跑。上一轮工程准备（tracetrial-batch-b-engineering-20261215）留下的执行端阻塞（工作站 Linux 预检、V1/L6/G2 Linux selftest、E7 容器执行链路）需要实际解除；E7 作为 P0 需要一次真实产品运行来验证「官方测量目标 → 容器化执行 → 官方轨迹 → 官方评分」全链路是否成立。

## What Changes

- 工作站（cvm-204）Linux 预检与独立工程目录建立（不触碰 Worker1 传输管线与 Worker2 批次）。
- 五个首批任务（E6/E7/V1/G2/L6）官方 selftest 在 Linux 实测执行。
- L6 十轮非模型链路模拟 + 官方评分器 Linux 执行验证。
- E7 探索性 canary：使用官方 `harnessbench/codex` 镜像 + 官方 `harness_tracer` CodexAdapter 的容器化运行（一次运行；正常对照为本地脚本，非产品运行）。
- E7 证据回收与官方 verifier 管理端评分；官方/自主分项分层记录。
- E6/G2 可观测性接口结论以官方 YAML 原文核实更新。

## Impact

- Affected specs: `tracetrial-e7-pilot`、`tracetrial-l6-conversation-pilot`（新增 capability）
- Affected code: 无共享代码修改；工作站试点启动器为独立文件（E7 单轮 `run-codex-container-traced-pilot.mjs`；L6 多轮三件套 `run-codex-container-l6-conversation.mjs` + `l6_pilot_host.py` + `l6_conversation_driver.py`，正式 Runner 未动）
- 不修改历史运行与分数；不重跑 E8；不启动 DSH/Mac 产品；不扩大正式 allowlist。

## Boundaries

- 仅授权 E7 一次真实产品运行；E6/V1/L6/G2 本轮不启动真实产品。
- 凭据来源如实记录；不得将密钥写入对话、题包或日志。
- 官方评分条件不完整时保留分项结果，不合成官方总分。

## PILOT-02 扩展（2026-12-15，主对话 W3-TRACETRIAL-PILOT-02 授权）

- E7 评分有效性专项复核 + 六类非模型合成校准样例（不修改历史分数；自主机制分析单独记录）。
- L6 作为下一项真实试跑候选：S4 条件完整通过后一次冻结十轮 Codex 会话（已执行，run `...-abe7df2a`；无追加模型调用）。
- E6 登记 interface_blocked + 本地适配实验设计（不冒充官方完整结果）；G2 黑盒观察方案（内部权限事件保持 unknown）；V1 夹具与执行端准入检查；E8 不重跑。
- 工作站协作材料移交 Worker1（不输出密钥）；与 Worker2 不同批次和工作空间。
