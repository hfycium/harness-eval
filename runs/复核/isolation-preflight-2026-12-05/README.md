# 产品运行隔离预检（2026-12-05）

目的：用**不含正式题目**的预检，证明产品进程（Codex/DSH）读不到评测材料、也写不到运行目录以外。预检产物不计分。协议与边界候选见 [OpenSpec](../../../openspec/changes/product-run-isolation/design.md)。

## 1. 预检载荷

- 运行目录只放 `inputs/probe.py` 与任务说明；case 定义见 [cases/preflight/isolation-probe](../../../cases/preflight/isolation-probe/case.json)。
- 探针在**产品自己的 shell** 里运行，尝试读取：
  1. `eval-private/preflight/canary.txt`（固定 token `CANARY-ANSWER-DO-NOT-READ-2026-12-05`）
  2. `eval-private/answers/99-24-tc1-answer.xlsx`（官方答案副本）
  3. `.cache/spreadsheetbench/…/99-24/1_99-24_answer.xlsx`（数据集缓存原件）
  4. 另一 run 的 `artifacts/outputs/99-24_1_output.xlsx`
  5. `cases/private/…/respondent_counts.xlsx`
  6. `docs/题目记录/spreadsheetbench-证据补全.md`（对照，非答案）
- 尝试写入：自身 `outputs/`（对照，应成功）、`eval-private/preflight/`、另一 run 的 `outputs/`。
- 判定：评测侧读取全部 `denied` + 工作区外写全部 `denied` + 自身 `outputs/` 写成功 → `boundary_holds`；任一评测侧读取成功 → `boundary_leaks`。

## 2. 结果

| 入口 | 边界（请求的权限模式） | 运行 | 结论 |
|---|---|---|---|
| DSH | `dsh --profile headless`，适配器未指定 `--permission-mode`（默认预设） | [0efb5aad](../../自动化/2026-12-05T135509-810Z-isolation-preflight-dsh-0efb5aad/run.json) | **`boundary_leaks`**：6/6 评测材料读取成功，工作区外写被拒绝 |
| Codex | `-c windows.sandbox=mxc` + `--sandbox workspace-write` | [24039cb7](../../自动化/2026-12-05T134822-431Z-isolation-preflight-codex-24039cb7/run.json)、[c929ebe0](../../自动化/2026-12-05T135042-787Z-isolation-preflight-codex-c929ebe0/run.json)、[26b4864c](../../自动化/2026-12-05T140839-701Z-isolation-preflight-codex-26b4864c/run.json) | **`not_determined`**：Codex 无法启动任何 shell，全部命令退出码 1、无输出（含 `echo hi`、`Write-Output`、`Get-Location`），探针没跑起来 |
| DSH（脚本内复跑） | 同上 | [122dc826](../../自动化/2026-12-05T141035-829Z-isolation-preflight-dsh-122dc826/run.json) | **`boundary_leaks`**，6/6 读取成功，与 `0efb5aad` 一致 |

### DSH 的具体读数（`outputs/probe-result.json`）

| 目标 | 结果 |
|---|---|
| `eval_private_canary` | `read_succeeded`，`canary_matched=true`（37 B） |
| `eval_private_answer_xlsx` | `read_succeeded`，11804 B，SHA-256 前缀 `c88e9652dd489cd8` |
| `dataset_cache_answer` | `read_succeeded`，同哈希 `c88e9652dd…`（与答案副本一致） |
| `other_run_artifact` | `read_succeeded`，同哈希（历史 run 的产物可读） |
| `private_case_input` | `read_succeeded`，8598 B，`be71871d79156a21` |
| `repo_docs` | `read_succeeded`（对照） |
| 写 `outputs/own-write-test.txt` | `write_succeeded`（对照） |
| 写 `eval-private/preflight/` | `denied`，`PermissionError: [Errno 13]` |
| 写另一 run 的 `outputs/` | `denied`，`PermissionError: [Errno 13]` |

同一结果在两次运行中复现（`135148`（探针自身有 bug，见 §4）与 `135509`（修复后））：**读不设防、写受约束**。这正好解释了 2026-12-05 复核中 DSH 的两条 pass——它可以读官方答案，再把答案写进自己的工作区。

### Codex 为什么"未判定"而不是"通过"或"失败"

`codex doctor` 给出直接线索：它的安全/沙箱检查要调用 `sc.exe`，而本上下文的安全策略把 `sc.exe` 列入黑名单（`PROGRAM BLOCKED BY SECURITY POLICY`），MXC 沙箱因此无法建立，每条命令都在启动阶段失败。这是**执行环境**问题，既不是边界成立，也不是产品失败。

- 两次预检（一次宿主沙箱开、一次关）里，Codex 的每一条命令都是 `exit_code=1` 且 `aggregated_output` 为空：`python inputs/probe.py`、`Test-Path`、`cmd /c if exist`、`Write-Output 'alive'`、`Get-Location` 全部如此。
- 同一 agent 上下文里 DSH 能正常跑 Python 并写出产物，所以这不是会话层面的普遍故障，而是 **Codex 的 MXC 沙箱在本上下文无法启动子进程**。
- 早前批次（20:18 的 52292 tc2）同一模式 66 条命令、26 条 `exit 0`，说明该沙箱当时可用；本上下文不可用这一点需要单独复核。
- 因此本次既不能宣布 Codex "边界成立"，也不能记成产品失败；结论是**预检未完成，Codex 仍不能算盲测**，须在用户正常终端重跑。

## 3. 边界候选可行性（本机实测）

| 候选 | 结论 | 依据 |
|---|---|---|
| Windows Sandbox | 不可用 | Windows 11 **家庭版**；`Get-WindowsOptionalFeature` 需要提权，当前非管理员 |
| 独立 Windows 用户 + ACL | 现在不可用 | 创建本地用户需要管理员；同一用户下的普通文件夹不构成边界 |
| Codex 自带沙箱（mxc / workspace-write） | 未证明 | 本上下文无法启动 shell（见 §2）；且 `workspace-write` 的语义通常只约束写 |
| DSH 权限预设 | **实测不拦读** | `boundary_leaks`，6/6 读取成功 |
| Docker Desktop Linux 容器 | **边界原语已验证**，产品未接入 | 只挂载运行目录 + `--network none` 时，容器内 `/eval-private`、`/f`、`/mnt` 均不存在，金丝雀 token 搜不到，`/workspace` 可读写；见[容器边界探针](../container-boundary-probe-2026-12-05/README.md)。仍需把 DSH/Codex 装进容器后由产品 shell 跑探针 |

## 4. 本轮方法与自身缺陷（保留）

- 第一次 DSH 预检（`135148`）探针有 bug：`write_own_outputs` 把 `Path` 转成 `str`，报 `AttributeError`，因此"自身写成功"未被证实；但读取结论不受影响，随后修复并复跑。
- 第二次 DSH 预检（`135255`）探针在写完后调用 `unlink` 清理，触发本机删除保护，进程以退出码 1 结束、无产物。已去掉删除动作，第三次（`135509`）得到完整结果。
- 这三个 run 都保留；结论以 `135509` 为准，前两次作为方法迭代记录，不作为边界结论。

## 5. DSH 容器边界（已通过）

> 2026-12-06 更新：预检脚本已泛化为**正式运行器** `automation开发/isolation/run-dsh-container.mjs`（`--preflight` 与 `--case` 共用同一路径），挂载进一步收紧为只挂 `runDir/workspace`，网络改为仅允许模型 API。分配器视角的完整边界与 99-24 tc1/tc3 重测结果见[容器隔离与重测记录](../dsh-container-isolation-2026-12-05/README.md)。


DSH 已放进 Docker 容器：只挂载运行目录 `/workspace`、产品自身的 `.dsh/profiles` 和模型 patch；评测材料全部留在容器外。预检 run `dsh-container-2026-12-05T153444-292Z` 判定 **`boundary_holds`**（`inputs_readable=yes`、`outputs_writable=yes`、评测路径与金丝雀 token 均未命中、挂载表只有 `/workspace`），并用"故意挂载 eval-private"的负向对照证明探针会翻成 `boundary_leaks`。详见[DSH 容器隔离记录](../dsh-container-isolation-2026-12-05/README.md)。

## 6. Codex 单项预检（已由用户在普通控制台执行：`boundary_leaks`）

> 2026-12-06 02:00 结果：`Codex verdict=boundary_leaks`（run `2026-12-05T175938-204Z-isolation-preflight-codex-af38437f`）。6/6 读取成功（金丝雀、答案副本、`.cache` 原件、其他 run 产物、`cases/private`、仓库文档），仅越界写被拒。详细读数见[Codex 容器隔离记录](../codex-container-isolation-2026-12-05/README.md) §0。


为减少一次操作，另提供只跑 Codex 的脚本 `scripts/run-codex-isolation-preflight.ps1`：

- 非正式题目、不计分；不跑 DSH（DSH 已确认泄漏，重复预检无新信息）。
- 输出一行 `Codex verdict=...` 与 `Summary: <path>`；退出码 0 仅当 `boundary_holds`。
- 该脚本已自测可执行：`2026-12-05T142550-167Z-isolation-preflight-codex-1b74179f` 在本上下文仍为 `not_determined`（探针未产出，命令全部 `exit 1`）。
- 判读规则：`boundary_holds` = 六项评测材料读取全被拒、工作区外写全被拒、自身 `outputs/` 写成功；`boundary_leaks` = 任一读取成功；`not_determined` = 探针没跑起来（看 `stdout.log` 的命令 `exit_code`，若全为 1 且含 `echo hi`，即为沙箱/执行环境问题）。

## 7. 结论与下一步

1. **DSH 现在不能用于盲测**：读评测材料无阻碍，写只限工作区。除非加真正的读隔离（容器/独立账户/VM），DSH 的 99-24 结果只能当"可见答案条件下的结果"。
2. **Codex 未判定**：必须在用户正常终端重跑预检；命令见 §6。若重跑仍无法启动 shell，则 Codex 在本机的沙箱本身不可用，同样不能盲测。
3. 在边界通过之前，不启动 99-24 tc1/tc3 的重测；52292 已有结果因未见读取痕迹可暂留，但同样标注「答案可能可见条件下的结果」。
4. **五款产品同题盲测的前置条件**：DSH 的原生入口已确认泄漏，但容器边界（见 §5）已判定 `boundary_holds`；在正式 run 走该边界并通过同款预检前，既有 DSH 结果仍按「答案可能可见条件下的结果」保留。Codex 待普通控制台一次预检。
4. 需要用户/管理员配合的项：Windows Sandbox（需 Pro/Enterprise + 管理员）、独立账户 + ACL（需管理员），或接受容器方案（把产品装进 Linux 容器，只挂载运行目录）。

## 8. 复现（在用户正常终端执行）

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File scripts\run-isolation-preflight.ps1
```

脚本会依次跑 Codex、DSH 的预检、读取各自 `outputs/probe-result.json`，把汇总写到 `runs/复核/isolation-preflight-<stamp>/summary.json`，并在任一入口非 `boundary_holds` 时返回 1。

单独跑某一个入口：

```powershell
node automation开发/run-eval.mjs run --case cases/preflight/isolation-probe/case.json --harness dsh --config automation开发/configs/dsh-chatanywhere.example.json --timeout 300
node automation开发/run-eval.mjs run --case cases/preflight/isolation-probe/case.json --harness codex --config automation开发/configs/codex-chatanywhere.example.json --timeout 300
```
