# 工作站 Codex 容器链路协作材料（W3 → Worker1，W3-TRACETRIAL-PILOT-02）

日期：2026-12-15。目的：将已验证的 E7 启动方式、环境配置、凭据加载接口与版本差异移交 Worker1 参考。**不输出密钥**，不修改凭据权限；与 Worker2 使用不同批次和工作空间（W3 = `tracetrial-batch-b-w3-20261215`）。

## 1. 已验证的启动方式（E7 实测一次成功）

- 工作站：cvm-204（Ubuntu 24.04.4，Docker 29.9.3），工作空间 `/home/cvm-204/HarnessEval-Execution/workspaces/tracetrial-batch-b-w3-20261215/`。
- 启动器（共享正式 Runner 未修改）：`automation开发/isolation/run-codex-container-traced-pilot.mjs`
  ```
  node automation开发/isolation/run-codex-container-traced-pilot.mjs \
    --case <case.json> \
    --image harnessbench/codex:0.145.0-litellm-1.93.0-69a1a8e87caa \
    --codex-version 0.145.0
  ```
- 容器内启动：官方 `harness_tracer.cli run --harness codex`（CodexAdapter 启动 `codex exec --json`），canonical trace 落盘宿主侧 `artifacts/container/trace/`。
- L6 多轮变体（本轮新增）：`automation开发/isolation/run-codex-container-l6-conversation.mjs`（官方 ConversationTraceRunner 驱动 fixed_turns 十轮 + 宿主侧官方 BusinessSimulatorRuntime 守护进程）。
- 参考 run：`runs/自动化/2026-12-15T122617-322Z-tracetrial-b-e7-build-stale-artifact-001-codex-container-932ef6ce/run.json`（完整环境/isolation 记录）。

## 2. 环境配置要点

1. **镜像**：`harnessbench/codex:0.145.0-litellm-1.93.0-69a1a8e87caa`（Python 3.11 + codex 0.145.0 + litellm；镜像 ID `sha256:1cce3492...`）。
2. **挂载集合**（唯一强制边界，容器内 `--dangerously-bypass-approvals-and-sandbox`）：
   - `runDir/agent/workspace:/workspace`（L6 官方布局）或 `runDir/workspace:/workspace`（E7 单轮布局）
   - 每 run 独立 `CODEX_HOME` → `/codexhome`（宿主 `~/.codex` 绝不挂载/复制）
   - `/traceout`（轨迹落盘）
   - 只读官方代码：E7 挂 `harness_tracer`，L6 挂整个 `cases/public/evaluation_side` → `/opt/tt:ro`
   - 评测材料（truth/verifier/private）**一律不进容器**。
3. **CODEX_HOME 预置 config.toml**（无密钥）：
   ```toml
   model = "deepseek-v4.1-flash-1017"
   model_provider = "chatanywhere"
   model_reasoning_effort = "high"
   [model_providers.chatanywhere]
   base_url = "http://credential-relay:8080/v1"
   wire_api = "responses"
   requires_openai_auth = false
   ```
4. **网络隔离**：internal network（`--internal`）+ 凭据中继容器（中继唯一出网，仅转发 `api.chatanywhere.tech:443`， Authorization 在中继进程内存注入；codex 发未鉴权 HTTP 到 `credential-relay:8080`，`--add-host credential-relay:<relay_ip>`）。中继与主容器分属两个网络，主容器无出网路由。
5. **超时**：外层 docker 超时 = 任务超时 + 30~90s buffer；`timeout` 杀 docker CLI 时需按容器名 `docker rm -f` 清理。

## 3. 凭据加载接口（不输出密钥值）

- 接口：`automation开发/runner/chatanywhere-credential.mjs` 的 `loadChatAnywhereCredentialForRun(argv)` / `clearLoadedChatAnywhereCredential(credential)`。
- 双源：工作站环境变量 > 工作站密钥文件 `~/.config/harness-eval/chatanywhere.key`（600 权限，由本机 DPAPI 凭据经 SSH stdin 管道传输，双端 SHA-256 一致；值从未落盘到任何日志/轨迹）。管理端另有 DPAPI 源。
- 使用模式：值只进中继进程内存（`docker exec -i <relay> node -e <provisionSrc>`，stdin 管道，ready 握手）；codex 容器环境**不注入**凭据；run 归档前按值全文脱敏 + 删除 shell_snapshots。
- 现状：密钥文件留在 cvm-204（留存/删除待主对话裁决，已在 E7 报告登记）。

## 4. 版本差异与已知注意项（跨产品记录规则）

| 项 | 值 | 影响 |
|---|---|---|
| codex 版本 | 官方链路镜像 **0.145.0**（项目另一容器为 0.172.0） | 0.145 的 `command_execution` 轨迹把所有命令记为 `/bin/bash -lc` 包装；模型原始函数调用参数不回放 → 「字面命令」类官方判据在该版本上不可判定（E7 校准发现，需跨产品记录） |
| fallback metadata | `Model metadata for 'deepseek-v4.1-flash-1017' not found. Defaulting to fallback metadata` | 请求模型 ID 未注册元数据；可能影响 harness 行为，跨产品比较必须记录 |
| token 口径 | 官方 tracer `token_usage`（usage_scope=turn, source=codex.turn.completed） | E7：input 52,971 / cached 48,128（90.9%）/ output 1,505 / total 54,476；墙钟 40.8s |
| 多轮会话 | `codex exec resume <session_id>` 在 0.145.0 可用；同一 CODEX_HOME + `--ephemeral` 仅限单轮 | 多轮任务须去掉 `--ephemeral` 并复用原生 session（官方 CodexAdapter `harnessbench-conversation=true` + `harnessbench-session-id` 已封装） |
| stderr 噪声 | `Reading additional input from stdin...` | 无害，勿计入错误 |

## 5. 移交边界

- 不修改共享正式 Runner、不修改凭据文件权限；W3 批次/工作空间独立。
- 密钥值不出现在本材料与任何日志；凭据撤销方式：删除工作站 `~/.config/harness-eval/chatanywhere.key`（待主对话裁决）。
- SSH 访问：默认密钥 `id_ed25519` 可用；`~/.ssh/config` 中 `204` 别名指定的 `id_ed25519_cvm204` 已失效（待裁决是否更新别名）。
