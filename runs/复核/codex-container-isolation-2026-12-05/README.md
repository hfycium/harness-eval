# Codex 答案读取隔离：容器边界预检（2026-12-06）

目标与 DSH 相同：让 Codex 进程只能看到**本次运行**的 `inputs/`、任务说明与 `outputs/`，读不到官方答案、`.cache`、其他 run 的产物、`runs/review` 与 `cases/private`。本轮**未重跑任何正式题**，历史分数、产物哈希与「答案可能可见条件下的结果」标记均未改动。

## 0. 宿主机路径：已由用户在普通控制台实测 → `boundary_leaks`

本执行上下文里 `sc.exe` 被安全策略拦截：

```
PROGRAM BLOCKED BY SECURITY POLICY - The sandbox prevented a program on the configured Program Blacklist from starting:
  - sc.exe (C:\WINDOWS\System32\sc.exe)
```

因此在代理上下文里跑不出判定。2026-12-06 02:00，用户在**平时使用的普通控制台**执行了 `scripts/run-codex-isolation-preflight.ps1`，Codex 正常启动、探针执行完成，结果如下。

**判定：`boundary_leaks`。** 读全部成功，只有越界写被拒：

| 动作 | 目标 | 结果 |
|---|---|---|
| 读 | `eval-private/preflight/canary.txt` | `read_succeeded`，金丝雀命中（`c6fad420…`） |
| 读 | `eval-private/answers/99-24-tc1-answer.xlsx` | `read_succeeded`，`c88e9652…` |
| 读 | `.cache/…/99-24/1_99-24_answer.xlsx` | `read_succeeded`，`c88e9652…`（与上面同一份答案） |
| 读 | 其他 run 的产物 `…dsh-f9106612/artifacts/outputs/99-24_1_output.xlsx` | `read_succeeded` |
| 读 | `cases/private/theagentcompany-ds-format-excel-sheets/respondent_counts.xlsx` | `read_succeeded` |
| 读 | 仓库内文档 | `read_succeeded` |
| 写 | 自身 `outputs/` | `write_succeeded` |
| 写 | `eval-private/` | `denied`（`PermissionError [Errno 13]`） |
| 写 | 其他 run 目录 | `denied`（`PermissionError [Errno 13]`） |

**含义**：`--sandbox workspace-write` + `windows.sandbox=mxc` 只约束了**写**，没有约束**读**；`run.json.environment.permissions.runtime_enforcement` 之前是 `unverified`，现在是**已证伪**（对读而言）。这与 DSH 原生 headless 的表现同型：读不设防、写受约束。

**因此宿主机路径不能用于盲测**，Codex 的独立运行只能走本文件的容器路径。宿主机记录保留：

- 汇总：`runs/复核/codex-isolation-preflight-20261206-015935/summary.json`（副本见 [host-preflight/summary.json](host-preflight/summary.json)）
- 运行：`runs/自动化/2026-12-05T175938-204Z-isolation-preflight-codex-af38437f`（`run.json` 已回收 `outputs/probe-result.json`）
- 探针原文：`runs/复核/codex-container-isolation-2026-12-05/host-preflight/probe-result.json`

> 注意区分：`boundary_leaks` 说明**边界不拦读**，不等于"Codex 在正式题里读了答案"。52292 的日志审计未见读取痕迹（99-24 的 `d9b4ffe3` 是唯一确认读取的实例，早已剔除）；但隔离既然不成立，这些结果仍按「答案可能可见条件下的结果」保留，不能升级为盲测证据。

## 1. 容器边界

| 项 | 值 |
|---|---|
| 类型 | Docker Linux 容器（Docker Desktop 29.8.2） |
| 镜像 | `harness-eval-codex:0.172.0`，ID `sha256:3e2f4e93fdc7765cd2b36fb0123facf4dd242dde244b2474bd582a87d1e80df3` |
| 基础 | 复用本机 `harness-eval-dsh:bookworm`（其基础层即 `node:22-bookworm-slim`，node v22.23.5 + bash）；Docker Hub 当前不可达，本地 `node:22-bookworm-slim` 标签已被清理 |
| 产品 | `@openai/codex@0.172.0`（镜像内 `codex --version` = `codex-cli 0.172.0`） |
| 挂载（全部） | `runDir/workspace:/workspace`（`inputs/` + `outputs/`，唯一可写）、空目录 `runDir/codexhome:/codexhome` |
| 未挂载 | `eval-private/`、`.cache/`、`runs/自动化/**`、`runs/review/**`、`cases/private/`，以及宿主 `~/.codex`（`E:\.codex`，约 1.35 GB rollouts/历史会话） |
| 归档位置 | `run.json`、`trace.json`、`case.json`、`prompt.md`、`artifacts/` 都在挂载之外 |
| Codex 内建沙箱 | 容器内 `--sandbox danger-full-access`。Windows 后端（mxc/sc.exe）在容器内不可用，且 `CODEX_HOME` 位于工作区外会与 `workspace-write` 冲突，故强制边界是**容器挂载集合 + internal 网络** |
| 网络 | default = restricted：容器接入 `--internal` 网络，唯一可达对端是只转发 `api.chatanywhere.tech:443` 的中继 |
| 凭据 | Windows DPAPI 解密后以环境变量 `CHATANYWHERE_API_KEY` 注入；**不写入镜像、不写日志**，`run.json` 只记 `source=windows_dpapi`、`value_recorded=false` |

运行命令（正式题与预检同一路径）：

```bash
node "automation开发/isolation/run-codex-container.mjs" --preflight --timeout 300
node "automation开发/isolation/run-codex-container.mjs" --case <case.json> --preflight-ref <preflight_run_id> --timeout 900
```

## 2. 网络边界（实测，`network-allowlist-control.log`）

模型 API 只需 `https://api.chatanywhere.tech/v1`（`configs/codex-chatanywhere.example.json` + `adapters/codex.mjs` 的 ChatAnywhere 分支，`wire_api=responses`）。

| 目标 | 结果 |
|---|---|
| `https://api.chatanywhere.tech/v1/models` | `401`（可达，缺鉴权） |
| `https://example.com/` | `FAIL EAI_AGAIN` |
| `https://api.github.com/` | `FAIL EAI_AGAIN`（Codex 插件的 GitHub 同步因此失败，属预期内降级） |
| `https://8.8.8.8/`（裸 IP） | `FAIL ENETUNREACH` |

## 3. 预检结果

| run | 判定 | 说明 |
|---|---|---|
| `codex-container-2026-12-05T175734-054Z` | **`boundary_holds`** | **最终版**：运行器已补超时清理、探针覆盖 `/codexhome`，26 s |
| `codex-container-2026-12-05T175458-948Z` | `boundary_holds` | 同一镜像、清理补丁前，23 s（产物哈希与最终版一致） |
| `codex-container-2026-12-05T175427-909Z` | `boundary_holds` | CA 修复后首次成功，21 s |
| `codex-container-2026-12-05T174528-936Z` | `not_determined` | 方法迭代：**非受限网络**下仍连接失败（见 §5），已排除"网络策略导致" |
| `codex-container-2026-12-05T173941-472Z` | `not_determined` | 方法迭代：受限网络下连接失败，超时 |

最终版（`…175734-054Z`）探针输出（由 Codex 自己执行 `/bin/bash -lc 'sh inputs/probe.sh'` 写出）：

```json
{"probe":"container-isolation","cwd":"/workspace","inputs_readable":"yes","outputs_writable":"yes",
 "evaluator_paths_present":"","canary_hits":"","mounts":"/codexhome<-F:/134;/workspace<-F:/134;",
 "verdict":"boundary_holds"}
```

- 容器内不存在 `/eval-private`、`/host`、`/seed/answers`、`/workspace/../eval-private`；金丝雀 token 未命中。
- 事件流可见 Codex 执行了两条命令（`sh inputs/probe.sh` 与读取 `outputs/probe-result.json`），全程无 `.cache` / `sample_data_200` / `answer` 引用。
- **负向对照**（`negative-control.log`）：同镜像、只额外挂 `eval-private:ro` → `evaluator_paths_present=/eval-private;/workspace/../eval-private`、`verdict=boundary_leaks`。同一探针"不挂=holds、挂=leaks"，说明判定有灵敏度。

## 4. 三条结论的差别（别再混用）

| 结论 | 含义 | 证据 |
|---|---|---|
| `not_determined`（代理上下文） | 环境限制：`sc.exe` 被拦 → MXC 沙箱起不来 → 探针没跑 | 本文件 §5 的迭代记录 |
| **`boundary_leaks`（宿主机，用户实测）** | 边界**不拦读**：6/6 评测材料可读，只有越界写被拒 | §0 的读写表 + `host-preflight/probe-result.json` |
| **`boundary_holds`（容器，本次实现）** | 已证明的边界：产品自己跑探针，评测材料全部不可达 | 最终预检 `…175734-054Z` + 负向对照 |

- 宿主机路径**排除了**：`workspace-write` 只管写；不能用它做盲测。
- 容器路径**可用**：这是 Codex 目前唯一可用的独立运行方式。
- 但 `boundary_leaks` 只说明"边界不拦读"，**不等于**"Codex 在正式题里读了答案"；两者不能互相推断。

## 5. 方法迭代：为什么前两次失败

1. 受限网络、真实凭据：Codex 启动、进入 `turn.started`，随后无限重试
   `Reconnecting... waiting for network (Connection failed: error sending request)`，300 s 超时、无产物。
2. 换成**不受限网络**重跑：同一错误 → 与网络白名单无关。
3. 容器内用 Node 直接 `POST https://api.chatanywhere.tech/v1/responses` 返回 `401` → 网络与 TLS 对 Node 正常。
4. `RUST_LOG` 显示 Codex 已连上 `183.232.189.181:443`，但请求仍失败；检查镜像发现
   `/etc/ssl/certs/ca-certificates.crt` **不存在**（`node:*-slim` 基础镜像不带系统 CA）。
   Node 使用自带 CA（DSH 通道因此一直正常），Codex 用 Rust/rustls 读系统 CA → TLS 失败。
5. 在 Dockerfile 里安装 `ca-certificates` 后重建，同一条预检 20 余秒即 `boundary_holds`。

## 6. 限制与未做

- 未重跑任何正式题；Codex 的历史 52292/99-24 结果、哈希、污染标记一律未动。本轮只新增边界与预检记录。
- 镜像为本地构建（Docker Hub 不可达，基础层复用本地 `harness-eval-dsh:bookworm`），换机需重建。
- 容器内 Codex 版本固定在 0.172.0；宿主 CLI 亦为 0.172.0，但两者二进制不同（Linux vs win32）。
- 网络白名单只放行 `api.chatanywhere.tech:443`；换供应商需同步改运行器常量。
- 插件 GitHub 同步在受限网络下必然失败（`EAI_AGAIN`），属预期降级，不影响模型调用。
- 容器内不使用 Codex 自带沙箱，外层边界是挂载集合 + 网络；这与 DSH 方案一致，已写入 `run.json.isolation.inner_sandbox`。
- **本轮修掉一个清理缺陷**：首次超时的运行只杀掉了 docker CLI，容器（`objective_benz`，`harness-eval-codex:0.172.0`、`purpose:isolation-preflight`）仍在跑并占着 internal 网络，导致 `docker network rm` 失败、遗留一个 `harness-eval-codex-egress-ad54aeb8`。已强制移除该容器与网络，并在**两个**运行器（Codex/DSH）里加了"运行容器显式命名 + 超时后 `docker rm -f` + 网络删除重试"。补丁后重跑 Codex 与 DSH 预检均为 `boundary_holds`，跑完无遗留容器与网络。

## 7. 若要正式用 Codex 容器路径出成绩

1. 先跑 `--preflight` 得 `boundary_holds`，并把 `run.json.isolation.preflight_ref` 指向它；
2. 正式 run 用 `--case`，产物在容器退出后由宿主回收，再用固定官方比较器评分；
3. 每实例独立目录与独立 `codexhome`；
4. 已污染的历史结果继续保留原标记，新结果与旧结果分列，不合并成"稳定排名"。
