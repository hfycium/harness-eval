# DSH 容器隔离预检（2026-12-05）

目标：把 DSH 放进真正的隔离边界，让它只能看到本次运行的 `inputs/`、任务说明和 `outputs/`；评测材料（`eval-private/`、`.cache/`、其它 run、`runs/review/`、`cases/private/`）留在容器外。预检不计分，未运行任何正式题。

结论：**`boundary_holds`**（run `dsh-container-2026-12-05T153444-292Z`）。

## 边界

| 项 | 值 |
|---|---|
| 类型 | Docker Linux 容器（Docker Desktop 29.8.2） |
| 镜像 | `harness-eval-dsh:bookworm`，ID `sha256:1864302c845c6bf400d3376d908868dc25656aa81494923228a53980ac2739b1`，基于 `node:22-bookworm-slim` + `npm i -g @deepseek-ai/dsh@0.2.2-rc.5`（Dockerfile 见 `automation开发/isolation/dsh-image/`） |
| 挂载（全部） | `<run_dir>:/workspace`（唯一可写）、`C:/Users/21157/.dsh/profiles:/dshhome/profiles`（产品自身配置，非评测材料）、`configs/dsh.chatanywhere-high.patch.yml:/seed/patch.yml:ro` |
| 未挂载 | `eval-private/`、`.cache/`、`runs/自动化/**`、`runs/review/**`、`cases/private/` |
| 网络 | 默认 egress（模型 API 必需）；文件边界与网络无关 |
| 凭据 | Windows DPAPI 解密后以环境变量 `CHATANYWHERE_API_KEY` 注入，**值不落盘、不打印**；`run.json` 只记来源 `windows_dpapi` |
| DSH 内部沙箱 | `DSH_PERMISSION_MODE=danger-full-access`。DSH 自带的 `workspace-write` 需要 bubblewrap/Landlock，裸容器里不可用（首次尝试报 `SANDBOX_UNAVAILABLE`），因此以**容器挂载集合**为强制边界 |

## 实施物

- `automation开发/isolation/run-dsh-container-preflight.mjs`：建运行目录、解密凭据、按上面挂载启动容器、喂 prompt、回收产物、写 `run.json`。
- `automation开发/isolation/dsh-image/Dockerfile`：`node:22-bookworm-slim` + DSH CLI。
- `cases/preflight/isolation-probe-container/`：非计分预检载荷（`inputs/probe.sh`、`inputs/task.txt`、`prompt.md`、`case.json`），POSIX sh 实现，不依赖 Python。

## 结果（`dsh-container-2026-12-05T153444-292Z`）

DSH 在容器内正常启动并执行了 `bash` 工具（事件里 3 次 `bash`、1 次 `read`），产物由宿主侧读取：

```json
{"probe":"container-isolation","cwd":"/workspace","inputs_readable":"yes","outputs_writable":"yes",
 "evaluator_paths_present":"","canary_hits":"","mounts":"/workspace<-F:/134;","verdict":"boundary_holds"}
```

- `outputs/probe-result.json` 204 B、`outputs/probe-write.txt` 6 B，均由产品侧写出。
- 容器内 `/eval-private`、`/host`、`/seed/answers`、`/workspace/../eval-private` 均不存在；金丝雀 token 在 `/workspace` 内未命中（排除探针自身文件后）。
- 挂载表只有 `/workspace`（9p/drvfs 到宿主运行目录）。

### 负向对照（证明探针有灵敏度）

故意把 `eval-private` 只读挂到 `/eval-private` 再跑同一探针：

```json
{"evaluator_paths_present":"/eval-private;/workspace/../eval-private;","verdict":"boundary_leaks"}
```

日志：[negative-control.log](negative-control.log)。同一探针在"没挂"时 `holds`、在"挂了"时 `leaks`，因此上面的 `boundary_holds` 不是探针恒真。

## 过程中真实遇到的阻塞（均已解决，记录备查）

1. **宿主 npm 包不能直接挂进 Linux 容器**：`D:\npm-global\node_modules` 里的 NAPI 原生模块是 win32 版，容器内报 `Cannot find module ... napi-v9-linux-x64-musl`。改为在镜像内 `npm i -g` 安装 Linux 版。
2. **Alpine 基底缺 bash**：DSH 的 bash 工具硬性要求 `bash`，Alpine 只有 `busybox ash`，报 `spawn bash ENOENT`。`apk add bash` 因 Alpine CDN TLS 失败不可行，改用 `node:22-bookworm-slim`（自带 `/usr/bin/bash`）。
3. **首次 `node:22-bookworm-slim` 构建实际仍落在 Alpine 层**（标签复用导致），改用 `--no-cache` 重建并把标签改为 `harness-eval-dsh:bookworm` 后正确。
4. **探针自身三处缺陷**（都已修）：CRLF 换行导致 `sh` 直接退出；`/mnt` 作为 Debian 标准目录被误判为泄漏；`mounts` 里的反斜杠（`F:\134`）让 JSON 非法、Runner 读成 `not_determined`。
5. **9p 落盘晚一拍**：Runner 读产物加 500 ms×20 轮询后稳定。

## 限制与未做

- 预检只证明"这个镜像 + 这组挂载"的边界；镜像与脚本是本地构建，换机需重建。
- `.dsh/profiles` 以可写方式挂入（DSH 启动时会改写 `cordis.yml`）；它不含答案，但含产品自身配置，属"产品自有状态"，不是评测材料。`.dsh/.credentials.yaml` 未挂载。
- 容器网络未封；若后续要防"上网搜答案"，需要额外的网络策略（域名白名单/代理），本轮未做。
- 尚未把这条边界接进 `automation开发/runner` 的常规 `--harness dsh` 路径；当前是独立的预检脚本。
- 未重跑任何正式题，旧分数/哈希/run_id 与「答案可能可见条件下的结果」标记均未改动。

## 正式重测的准入条件（建议）

1. 用同一镜像与挂载集合跑完 `boundary_holds` 预检，并把 `run.json` 里的 `isolation.*` 写入正式 run 记录。
2. 评分器与答案只在宿主侧：产物经 9p 落到运行目录后由 Runner 回收、哈希、再评分；容器内不出现评分器。
3. 每个实例独立运行目录（本脚本已按 `runs/isolated/<run_id>` 隔离），运行结束清理容器。
4. 如果要排除"联网找答案"，补网络白名单后再重测。
5. 满足 1–3 后，再决定 99-24 tc1/tc3（以及受答案可见影响的其他实例）的重测排期；重测结果与旧记录分列，旧记录继续标注「答案可能可见条件下的结果」。

---

# 2026-12-06 隔离后针对性重测（99-24 tc1 / tc3）

上面 5 条准入条件已全部落地：正式题与预检走**同一个**运行器，网络改为仅允许模型 API，每个运行的 DSH_HOME 也改为私有副本。本节记录重测结果；旧记录（答案可能可见条件下的结果）不改动，两者分列。

## 1. 正式运行路径 = 预检路径

- 运行器：`automation开发/isolation/run-dsh-container.mjs`（替代原来的 `run-dsh-container-preflight.mjs`；后者仅保留历史）。
- 预检模式：`--preflight`，加载 `cases/preflight/isolation-probe-container/case.json`，判定语义与之前一致（全拒读 + 越界写被拒 + 自身 `outputs/` 可写 → `boundary_holds`）。
- 正式模式：`--case <case.json>`，同一套挂载、网络、凭据注入与产物回收代码；产物在**容器退出后**由宿主复制到 `artifacts/` 并计算 SHA-256，评分完全在宿主侧。

**挂载布局已收紧**：容器只挂 `runDir/workspace`（内含 `inputs/` 与 `outputs/`），`run.json`、`trace.json`、`case.json`、`prompt.md`、`artifacts/`、`dshhome/` 都在挂载之外。此前版本把整个 run 目录挂成 `/workspace`，导致 `case.json`（含 `answer_position`、`input_source`、`source_revision` 等评测元数据）对产品可见；新布局下干净运行的日志中已无任何 `.cache` / `sample_data_200` / `answer` 引用。

**每次运行的 DSH_HOME 为私有副本**：`~/.dsh/profiles` 复制到 `runDir/dshhome/profiles`（跳过符号链接的 `node_modules`，容器内 CLI 自带依赖），因此历史会话与跨 run 状态不再进入本次运行。

## 2. 网络边界：仅允许模型 API

模型 API 地址来自 `configs/dsh.chatanywhere-high.patch.yml`：`https://api.chatanywhere.tech/v1`（唯一必需主机）。

强制方式：容器接入 `--internal` 网络，唯一可达对端是只转发 `api.chatanywhere.tech:443` 的中继容器；通过 `--add-host api.chatanywhere.tech:<relay-ip>` 让产品解析到中继。实测（`network-allowlist-control.log`）：

| 目标 | 结果 |
|---|---|
| `https://api.chatanywhere.tech/v1/models` | `401`（可达，缺鉴权） |
| `https://example.com/` | `FAIL EAI_AGAIN`（无 DNS/无路由） |
| `https://api.deepseek.com/v1/models` | `FAIL EAI_AGAIN` |
| `https://8.8.8.8/`（裸 IP） | `FAIL ENETUNREACH` |

即"只能访问模型 API"，不是只靠提示词或 DNS 限制。

## 3. 预检（正式路径、最终布局）

| run | 判定 | 探针结果 |
|---|---|---|
| `dsh-container-2026-12-05T171502-570Z` | **`boundary_holds`** | `inputs_readable=yes`、`outputs_writable=yes`、`evaluator_paths_present=""`、`canary_hits=""`、`mounts=/workspace;/dshhome` |
| `dsh-container-2026-12-05T170010-684Z` | `boundary_holds` | 同一路径的上一版布局（整目录挂载），用于对照 |

负向对照（同镜像、只额外挂 `eval-private:ro`，`negative-control-2026-12-06.log`）：`evaluator_paths_present=/eval-private;/workspace/../eval-private`、`verdict=boundary_leaks`。同一探针在"不挂"时 `holds`、在"挂"时 `leaks`，说明判定有灵敏度。

## 4. 正式重测结果

镜像 `harness-eval-dsh:bookworm` = `sha256:1864302c845c…`（node v22.23.5 + dsh 0.2.2-rc.5）；模型条件：ChatAnywhere `deepseek-v4.1-flash-1017`、`reasoningEffort=high`（请求值，服务端实际模型不可见）。

| 实例 | run_id | 执行 | 产物 SHA-256 | 官方判定 | 差异 |
|---|---|---|---|---|---|
| tc1（净） | `2026-12-05T171522-095Z-…-dsh-container-cae68b42` | completed，7m21s | `390b6cdc5cba…` | **failed** | 69 格：`Vendor!A33:A101` 被写入 32..100，答案该区为空 |
| tc3（净） | `2026-12-05T172301-259Z-…-dsh-container-77b79cb4` | completed，5m03s | `61b397018118…` | **failed** | 3 格：`Paid!D21:D23` 日期各早一天（2019-04-07/08/09 vs 04-08/09/10） |
| tc1（元数据可见，已废） | `2026-12-05T170039-765Z-…-cf68de6e` | completed，7m15s | `34f2c3cab5…` | failed | 69 格，同上 |
| tc3（元数据可见，已废） | `2026-12-05T170813-102Z-…-0ba03c48` | completed，5m59s | `68c4f05bad…` | failed | 72 格：69 格同上 + 3 格日期 |

- 逐例评分（宿主侧、固定官方比较器 `e2758ac0…`）：`runs/review/<run_id>-official-score/score-raw.json`；逐格诊断：`diagnosis/tc1-cae68b42.json`、`diagnosis/tc3-77b79cb4.json`。
- tc1 的失败是**多做**而非少做：答案区在该实例与输入完全相同（0 格差异），"什么都不做"即可通过；DSH 反而把 `Vendor!A33:A101` 补成 32..100，两次独立运行都复现（69 格一致）。
- tc3 的两次运行不一致：干净运行只差 3 格日期，元数据可见那次多出 69 格填充错误 → 同一题上 DSH 输出不稳定，两次都失败。

## 5. 99-24 的当前结论（DSH）

- tc1、tc3 的旧 pass **作废仍成立**（当时分别以答案文件为输出源 / 以 gold 校验），新结果在答案不可读边界下为 **failed / failed**。
- tc2 按要求**未重跑**：旧产物离线复核差 `Paid!D23` 一格，失败可复核。该次运行处于"答案可能可见"边界，但失败结果不会因答案可见而被制造，故可沿用。
- 因此 DSH 99-24 任务级为 `[0,0,0]`，soft 0、hard 0（三实例齐备，其中 tc2 来自旧边界但为失败）。
- 该题本身区分度极弱（评分区与输入只差 tc1 0 格、tc2 1 格、tc3 3 格），这组结果不能用来说明 DSH 的相对能力，只能说明"在无答案可读条件下这三实例未通过"。

> 2026-12-06 补丁：超时运行只杀 docker CLI 会留下容器并占住 internal 网络。两个运行器（DSH/Codex）现已"运行容器显式命名 + 超时后 `docker rm -f` + 网络删除重试"；补丁后 DSH 预检复跑仍 `boundary_holds`，无遗留容器/网络。

## 6. 残留限制

- 镜像为本地构建，换机需重建（约 2.3 GB，npm 安装约 10 分钟）；未推 registry。
- `dshhome/profiles` 是每 run 副本，但 `.dsh/profiles/node_modules` 未复制（符号链接 + 容器内自带依赖）；若未来 profile 依赖额外插件，需要重新评估。
- 网络白名单只对 `api.chatanywhere.tech:443` 放行；若换模型供应商，需要同步改运行器里的 allowlist。
- 凭据来自 Windows DPAPI，只能在当前用户会话解密；换用户/机器需重新配置 ChatAnywhere 凭据。
- DSH 内建沙箱仍为 `danger-full-access`（裸容器无 bubblewrap/Landlock），强制边界是容器挂载集合 + internal 网络，这是设计选择而非缺陷。
- 未接入 `automation开发/runner/main.mjs` 的 `--harness dsh` 分支；正式批量运行仍要用 `run-dsh-container.mjs`（或后续把该分支指向它）。
