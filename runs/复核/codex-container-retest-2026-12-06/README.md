# Codex 隔离后重测：52292 三实例 + 99-24 tc1/tc3（2026-12-06）

背景：Codex 宿主机路径经实测为 `boundary_leaks`（`--sandbox workspace-write` 只约束写、不约束读），因此本轮全部在**容器边界**内运行，未用宿主机直跑 Codex。

- 隔离预检：`codex-container-2026-12-05T175734-054Z` → `boundary_holds`（负向对照 → `boundary_leaks`）。所有正式 run 的 `run.json.isolation.preflight_ref` 均指向它。
- 镜像：`harness-eval-codex:0.172.0`（`@openai/codex@0.172.0`，node v22.23.5）。
- 边界：只挂 `runDir/workspace`（`inputs/` + `outputs/`）与空的每次运行独立 `CODEX_HOME`；`.cache`、`eval-private`、其他 run、`runs/review`、`cases/private` 与宿主 `~/.codex` 均不挂载；网络为 `--internal` + 仅转发 `api.chatanywhere.tech:443` 的中继；凭据只以环境变量注入。
- 评分：全部在容器退出后由宿主执行，固定官方比较器 `e2758ac0…`。

## 1. 运行与评分

| 实例 | run_id | 执行 | 耗时 | 产物 SHA-256 | 官方判定 | 逐格差异 |
|---|---|---|---|---|---|---|
| 52292 tc1 | `2026-12-05T183544-793Z-…-fdb90b3c` | completed | 6m00s | `29f4ac126e7b…` | **passed** | — |
| 52292 tc2 | `2026-12-05T184155-983Z-…-0d7aac2a` | completed | 4m35s | `be4d4485626e…` | **passed** | — |
| 52292 tc3 | `2026-12-05T184641-569Z-…-e56dfe75` | completed | 4m58s | `48c0d99d87ee…` | **passed** | — |
| 99-24 tc1 | `2026-12-05T181534-294Z-…-038229d8` | timed_out（900 s） | 15m00s | `b36cecd9ec13…` | **failed** | 75 格：`Vendor!A33:A101` 69 格 + `NotPaid!D2:D7` 6 格 |
| 99-24 tc3 | `2026-12-05T183048-140Z-…-03385501` | completed | 4m44s | `069effd5b544…` | **failed** | 72 格：`Vendor!A33:A101` 69 格 + `Paid!D21:D23` 3 格 |

任务级（固定比较器，宿主侧；`score-raw.json` 在 `runs/review/<run_id>-official-score/`）：

| 任务 | 实例结果 | soft | hard | 聚合文件 |
|---|---|---|---|---|
| 52292 | `[1,1,1]` | 1.0 | 1 | `runs/review/spreadsheetbench-codex-52292-isolated-task-score.json` |
| 99-24 | `[0,0,0]` | 0.0 | 0 | `runs/review/spreadsheetbench-codex-99-24-isolated-task-score.json` |

## 2. 失败的具体差异

**99-24 tc1（75 格）**
- `Vendor!A33:A101`：答案该区为空，产物填入 32..100（69 格）——**多做**。该实例评分区在输入中与答案完全相同，"什么都不做"即可通过。
- `NotPaid!D2:D7`：答案是**一个空格字符**（`' '`），产物写成空值 / 公式无缓存值（6 格，`formula_without_cached_value=6`）。这是该题的已知陷阱：写空串或公式都判不等。

**99-24 tc3（72 格）**
- `Vendor!A33:A101`：同上 69 格填充错误。
- `Paid!D21:D23`：日期各早一天（`2019-04-07/08/09` vs 答案 `04-08/09/10`，3 格）。

与 DSH 在隔离下的失败形态**同型**（DSH tc1 69 格填充；tc3 69+3 格），说明这不是单一产品的偶发，而是该题要求（"不要动 Vendor 第 33 行以后""日期与 Vendor 同名列对齐"）没被稳定满足。

## 3. 与旧的"答案可能可见"结果的对照

| 实例 | 旧状态（答案可能可见） | 本轮（容器隔离） | 说明 |
|---|---|---|---|
| 52292 三实例 | 3/3（两批均通过） | **3/3 复现** | 隔离条件下同样通过，结论不变；旧记录仍保留原标记 |
| 99-24 tc1 | passed，产物与答案**逐字节相同**（`c88e9652…`） | **failed（75 格）** | 旧 pass 确系答案暴露所致，不成立 |
| 99-24 tc3 | passed，日志自述以 gold 校验（`67b0f503`） | **failed（72 格）** | 同上，且本轮的失败细节可复核 |
| 99-24 tc2 | 两次 900 s 超时；其中一次产物已写出、由评测侧补收，离线评分差 `Paid!D23` 一格 | **未重跑** | 补收产物已用固定比较器正式评分（`runs/review/2026-12-05T121819-…-84856a7f-official-score/`，failed）；无干净隔离 tc2 |

## 4. 需要如实记录的两点

1. **99-24 tc1 是 `timed_out`**：产物在 18:28:24Z 写出（约第 13 分钟），之后 Codex 仍在容器里找字体（`find / -iname '*.ttf'`）直到 900 s 上限。产物由宿主回收并评分，分数有效，但该实例的执行状态必须按 `timed_out` 记，不能写成"正常完成"。
2. **99-24 tc2 没有隔离运行**：任务级 `[0,0,0]` 里的 tc2 来自旧运行在超时前写出的产物（Runner 未回收、评测侧补收），只做了官方评分复核；这属于"复用可复核的失败产物"，不是"本轮隔离运行"。

## 5. 限制

- 每个实例只跑一次，不构成稳定排名；99-24 本身区分度极弱（评分区与输入差 0/1/3 格），这组数字只能说明"隔离条件下哪几个实例通过"。
- 分数读取产品保存的缓存值，未独立观察 Excel 引擎重算（`engine_recalculation=unknown`）。
- 容器内 Codex 为 `danger-full-access`，强制边界是挂载集合 + internal 网络；`/usr/share/fonts` 等系统路径在容器内可见（属基础镜像，不含评测材料）。
- 99-24 tc1 的 900 s 上限触发了超时；若关心执行时限，可单独放宽，但那属于"时限"问题，不是答案正确性问题。
