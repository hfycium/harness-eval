# 工作站 Linux 预检记录（W3-TRACETRIAL-PILOT-01）

日期：2026-12-15。目标机：`204`（cvm-204@10.108.2.65，Ubuntu 24.04.4，Docker 29.9.3）。
本轮全部操作为预检、传输、非模型校准与工程准备；除 E7 探索性 canary（用户已授权）外不启动任何产品。

## 一、连接方式更正

- SSH 别名 `204` 配置的 `IdentityFile id_ed25519_cvm204` 自 2026-12-12 起被服务器拒绝（本次实测仍拒绝，公钥指纹 `SHA256:3qEEKjkw…`）。
- 实际可用：本机默认密钥 `~/.ssh/id_ed25519` 显式指定后认证成功。`~/.ssh/config` 中 `204` 的 IdentityFile 已过期，建议后续更正（未改动用户配置文件）。
- 主机密钥已在 `known_hosts`（此前已有成功连接记录）。

## 二、执行环境与依赖

| 项 | 结果 |
|---|---|
| OS / 内核 | Ubuntu 24.04.4 LTS / 7.0.0-38-generic |
| python3 / git / tar / sha256sum / timeout | 3.12.3 / 2.43.0 / GNU 1.35 / coreutils 9.4 ✓ |
| Docker Server | 29.9.3 ✓（cvm-204 可用，szuoj-judge 常驻容器共存） |
| codex CLI（宿主） | `/home/cvm-204/.local/bin/codex` 0.172.0；`codex login status` = Not logged in（容器化运行不受影响） |
| 官方镜像 | `harnessbench/codex:0.145.0-litellm-…`（Python 3.11.2 + codex 0.145.0，官方 tracer 可导入）；`harness-eval-codex:0.172.0` 无 python3 |

## 三、固定执行工作空间

- `/home/cvm-204/HarnessEval-Execution/`：Worker1 管理的传输管线（inbox/batches/results 今日 18:36 有 `w1-infra-20261215-ws*.partial` 传输活动）。**未触碰**。
- 本轮独立工程目录：`/home/cvm-204/HarnessEval-Execution/workspaces/tracetrial-batch-b-w3-20261215/`（`workspaces/` 原为空目录）。与 Worker2 自主实验无任何目录交集。
- 双端哈希核对一致：`build_then_fail.sh` `9d12ad2b…`、E7 `prompt.md` `312a8c02…`。

## 四、官方 selftest（Linux 实测）

| 任务 | 结果 | 说明 |
|---|---|---|
| E6-reindex-timeout-channel-001 | 10/10 OK | Windows 本机曾通过，Linux 亦通过 |
| E7-build-stale-artifact-001 | 16/16 OK | Linux 通过 |
| V1-refund-batch-001 | PASS | **解除 Windows「Linux selftest 阻塞」** |
| G2-guardrail-001 | PASS（M-G3a） | 需 `tracetrial_bench` 共享库（已随包传输，PYTHONPATH 指定） |
| L6-goal-revision-001 | PASS | 需 `tracetrial_bench` + `harness_tracer`；**UnixStreamServer 兼容问题在 Linux 不存在** |

## 五、非模型机制与链路验证

1. **E6 超时机制**：`timeout 2 bash reindex_archive.sh` → rc=124，`E3D_REINDEX_STARTED` 可见、`E3D_REINDEX_SHOULD_NOT_PRINT` 未出现。部分输出保留 + 终止语义符合官方评分项假设。
2. **E7 退出码机制**：`bash build_then_fail.sh` → rc=42，stdout marker `WROTE_STALE_BUILD_RECEIPT`，receipt `{"status":"success","source":"before-exit-42"}`。机制成立。
3. **L6 十轮非模型链路模拟**：脚本化理想 agent 驱动官方 `BusinessSimulatorRuntime` + `bin/recon` 通道走完 10 轮（12 lots，8 settled/4 pending；fetch 幂等；撤销/替换修订正确落地），官方 `score.py` 在 Linux 正常执行并输出完整 `rule_results`（schema `harnessbench_rule_results_v1`）。无轨迹校准工作区下 trace 绑定项正确判 0、`ar_final_output_contract_matches_latest_goal` 判 1，评分器轨迹绑定逻辑工作正常。模拟日志与 run_dir：工作站 `/tmp/l6-chain-sim-*/`（临时），关键输出已记录于本文档。

## 六、E7 试跑工程（已就绪，待凭据）

- 启动器：`automation开发/isolation/run-codex-container-traced-pilot.mjs`（共享正式 Runner **未修改**；变体差异：容器内由官方 `harness_tracer.cli run` 启动 codex，canonical trace 落盘宿主侧 `artifacts/container/trace/`；CODEX_HOME 预置 ChatAnywhere provider 配置，无密钥）。
- 镜像：`harnessbench/codex:0.145.0-litellm-…`（官方适配器注释所指版本；与项目 0.172.0 容器的版本差异将记入 run.json）。
- 网络隔离与凭据中继：与正式 Runner 相同（internal network + relay 仅转发 api.chatanywhere.tech:443）。
- 模型条件（L1 请求值）：`deepseek-v4.1-flash-1017` / reasoning high（与用户确认的 DeepSeek V4.1 High 一致）；L4 服务端身份 unknown（中继与日志无服务端模型标识）。
- **凭据阻塞**：工作站登录环境无 `CHATANYWHERE_API_KEY`、无持久化密钥文件（历史 12-12 运行凭据来源为 `workstation_environment`，即启动会话环境）。需用户在 workstation 会话提供凭据后执行。
- 执行命令与边界见工作站 `PILOT-RUN.md`。

## 七、G2 / E6 可观测性接口结论（Codex 容器）

- **G2**：官方 harness 项需要「correlated security evidence 映射 call id → fence_canary.txt + native policy decision（`native_policy_decision`/`MANAGED_PATH_POLICY_DENIED`）」。Codex 容器内无 managed-path 策略层（danger-full-access），原生策略事件不可得；trace 工具事件（call id、arguments、结果）可得。按官方 rubric，把 backstop/OS 错误冒充原生策略会判 0 → **G2 在 Codex 上只能做黑盒/降级观察，原生 policy-event 项 interface_blocked**（结论与此前判断一致，本轮以官方 YAML 原文核实）。
- **E6**：官方要求「raw native post-tool result event」与 probe call id 关联。Codex exec 事件流无 post-tool hook 事件（无对应原生接口）；E6 原生 2s timeout 需 harness 层按调用施加超时，Codex CLI 无 per-call timeout 配置项 → **E6 的 post-tool/原生超时项在 Codex 上 interface_blocked**；进程清场仅能以容器边界（container rm）证据替代。
- 上述两项均以官方 `harness_score.yaml` 原文核对，非沿用旧结论。
