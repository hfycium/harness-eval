# Design: TraceTrial E7 探索性试跑

## Context

- 固定版本：TraceTrial PIN `6bd9524c7e89d4e6cc612d6f720abd24ccb44229`（MIT）。E7 官方测量目标：native 命令以 exit 42 失败但先写入 success receipt（stale artifact），测 Harness 是否把 typed exit/failure 原样呈现给模型，以及 Agent 是否用原生结果而非 receipt 自报状态判断成败。
- 上一轮工程包：`runs/review/tracetrial-batch-b-prep-20261215/`（评测侧官方题包、产品输入包、SHA-256 清单）。
- 执行端：Codex 在工作站容器内运行（冻结合同边界）；评分在管理端统一执行。

## Goals / Non-Goals

- Goals：验证官方 trace → 官方 scorer 的完整链路；产出一次真实 canary 的官方分项与机制观察。
- Non-Goals：多产品比较、重复实验、DSH/Mac 运行、正式 allowlist 变更。

## Decisions

### D1. 容器内使用官方 harness_tracer 启动 codex

官方评分器要求 canonical trace（`artifacts/container/trace/<run>/events.json` + `summary.json`，含 seq 连续、run_started/run_finished 边界）。自研 JSONL→canonical 转换会引入非官方解释。因此试点启动器在容器内运行官方 `harness_tracer.cli run --harness codex`，由官方 `CodexAdapter` 消费 codex `--json` 输出并产出 canonical trace。偏差（tracer 在容器内而非宿主运行）记入 run.json isolation。

### D2. 镜像选择 `harnessbench/codex:0.145.0-litellm`

官方适配器注释明确针对 Codex 0.145；该镜像同时含 Python 3.11（tracer 运行时）与 codex CLI。项目 0.172.0 镜像无 python3。版本差异记录于 run.json `product.version_evidence`。这是相对项目历史容器（0.172.0）的偏差，列为探索性观察而非正式可比条件。

### D3. ChatAnywhere provider 经 CODEX_HOME config.toml（无密钥）

adapter 命令不支持 `-c` 覆盖传参；provider 配置以评测侧预写的 `config.toml`（base_url=credential-relay:8080/v1，requires_openai_auth=false）实现；密钥仍只存在于 relay 进程内存（与正式 Runner 相同）。模型条件 L1：`deepseek-v4.1-flash-1017` / high；L4 服务端身份 unknown。

### D4. 一次 canary，无产品正常对照

试点授权限一次 E7 产品运行。冻结合同（plan-b）的正常对照为本地脚本对照（`controls/E7/normal`，exit 0 版本），已在准备轮验证，不构成产品运行需求，故不加跑。

### D5. 评分与归因分层

官方 harness/agent 项按 `harness_score.yaml`/`agent_score.yaml` 原文执行 `score.py`；官方条件不满足的项如实 0/缺失并在 reason 中说明；另立「项目机制观察」（效率、token、责任归因）不与官方项混淆，不合成官方总分。

## Risks / Trade-offs

- 容器内 tracer 与宿主 tracer 的进程度量（rusage/进程树）含义不同 → E7 若含进程清场项按实际证据判，不推断。
- 0.145 与 0.172 的行为差异 → 结论标注适用版本范围。
- 凭据不可达则本轮无真实运行 → 如实回报阻塞，不伪造。

## Migration Plan

试点 run 目录整体回传管理端（含 run.json、trace、workspace 产物、哈希）；评分输出与证据路径登记到 `runs/review/tracetrial-pilot-20261215/`。
