# Codex SpreadsheetBench 新题批次（2026-12-06）

范围：`44389`、`493-18` 各 tc1–tc3。使用官方比较器 revision `e2758ac01c6c52efc746bf0d53b2fd01dbc42dd2`，文件 SHA-256 `772a743f71105aecfd5bd439d4dfe88a5ed4b82887d063eb2b1920c5216a41a8`，本地 scorer SHA-256 `b1609989eb74d7c6315e441b801658167eadf5d5b4694018a523664882a399e0`。

## 运行准入与数据核对

- 当前 Codex Runner SHA-256 `a2bfd31f7f5f6022de4175a460793df31b24e3fdbac517132fcdc8c721e896b6`，与指定预检 [`codex-container-2026-12-06T040529-419Z`](../../isolated/codex-container-2026-12-06T040529-419Z/run.json) 中的 Runner SHA 一致。预检镜像 ID 与本机镜像均为 `sha256:3e2f4e93fdc7765cd2b36fb0123facf4dd242dde244b2474bd582a87d1e80df3`；Codex `0.172.0`。
- 原始数据集 `dataset.json` 中两题的英文 instruction、任务类型和评分区域与六份 case 一致。case 声明的六个输入哈希均与原始输入字节一致。
- `44389` 每个 tc 的官方答案均含 `P2:P7` 六个有效缓存值；依对应输入的每行正值最小项可复核，包括 P4/P7 的并列卖家。tc1/2/3 缓存值分别为：`MMX; Catch; KWH,VB; Amazon; KWH; MMX,POK`、`THX; Catch; KWH,VB; Amazon; KWH; MMX,POK`、`THX; THX; THX; THX; KWH; MMX,POK`。评分读取工作簿缓存值，未用 Excel/LibreOffice 重算。
- `493-18` 三组答案均按 F 列过滤 A:C 中不存在的项目，保留其对应行及输入值；tc1 输出 Audi/Ferrari/Porsche，tc2 输出 Audi/Porsche，tc3 输出 Audi/Ferrari/Porsche，均能由输入推出。
- 没有发现本批题面、输入和官方答案之间的矛盾；`188-39` 仍按既有审查撤出，本轮没有运行或更改其记录。

## 实例结果

| 题目/tc | run_id | 运行状态/退出码 | 官方单例 | 逐格差异摘要 | 输入 SHA-256 | 官方答案 SHA-256 | 产物 SHA-256 |
|---|---|---|---|---|---|---|---|
| 44389 tc1 | `2026-12-06T063652-679Z-spreadsheetbench-44389-tc1-codex-container-68272aed` | completed / 0 | failed，2/6 不同 | P4/P7 的“multiple results”前缀及逗号后空格不符 | `a9534f243553db67127086ebbe8484ef61e9fba2d016139cf48e881cbf77cc74` | `fa9af6b91c7e3728e8cda284e10bb4f36941c99014b9583c7c239b14d3e44678` | `feec0650e43a50b8cb911522cfe3d05b412b8654fdd7364109234e903095f062` |
| 44389 tc2 | `2026-12-06T064249-233Z-spreadsheetbench-44389-tc2-codex-container-733dabea` | completed / 0 | failed，2/6 不同 | P4 逗号后空格；P7 返回 `MBX, POK` 而答案为 `MMX,POK` | `3d56048bf788b7574b55c688c524ad8e2c89e82485df459c380e9d6bd57df90b` | `baec0c7da1d67a5542932433e0288e31755895ab2ed51f823359de6ebd57b275` | `7df27cbdced51bb6ddc2ef949e5289f07b94f605918628c68a3113c194ae2994` |
| 44389 tc3 | `2026-12-06T064903-644Z-spreadsheetbench-44389-tc3-codex-container-24688b00` | timed_out / SIGTERM，900 秒 | 未评分：无产物，未调用比较器 | `outputs/44389_3_output.xlsx` 未生成 | `15ecded7bf1e48f39b29d1252713b1d8b5c902eaa9900b2cd13f2f9c1761ec60` | `6959991d458131cd007fa97703c4c5b68e1aa5b32ad5bc54b1448d750fb8d30c` | 无 |
| 493-18 tc1 | `2026-12-06T070455-842Z-spreadsheetbench-493-18-tc1-codex-container-80ace7c4` | completed / 0 | failed，15/42 不同 | A:C 的目标行整体下移：答案在第 2–4 行，产物在第 4–6 行 | `0ea386d79f13d65b7e89b457fe3c434dc505a696f45045a0019ab02335a42db7` | `17a99b3aab791fe353511fd53e0b57ffd1fdd8636fbb8207b82d01d4a87d3a2f` | `9773fff1633fce6c63ac70f97f0900354a74bcbd9f0be79fab0525054e85ba77` |
| 493-18 tc2 | `2026-12-06T070910-527Z-spreadsheetbench-493-18-tc2-codex-container-2320f9b3` | completed / 0 | failed，12/42 不同 | A:C 目标行错位：答案在第 2–3 行，产物在第 4/6 行 | `39ace21d3940dca926f3a434c8e65c50c4464e984429d9a418ad6bb5941a0c6b` | `17a4f4c745fb95b48815e73efb2d4eb21f492d26002ae18d9f5b72f05dc1c0e7` | `9fdca37e602b6e3cf0276205634753e9b5744c8f8893142e288817d87500aa41` |
| 493-18 tc3 | `2026-12-06T071400-144Z-spreadsheetbench-493-18-tc3-codex-container-a29af85d` | completed / 0 | passed，42/42 相同 | 无差异 | `dd24b71327e1758cd36dc16bdca0789c0dc88b2173bf1b852ec42381bcf2d2cf` | `96d0b78a701b4bce07e588f322b5ce8626f81fb2435a98897fe0caf3667d8fd3` | `7b8d8510abef89f8bf0d54e055aefa9c364517315ea281511887c625243c66c8` |

每个 run 目录均保留原始 `prompt.md`、输入、`run.json`/`trace.json`、`stdout.log`、`stderr.log`、`events.jsonl` 和回收产物；各原始记录含 prompt、case、Runner、镜像、预检和产物哈希。可见 CLI JSON 事件不等于内部模型轨迹；内部轨迹和服务端实际模型身份未知。tc3 超时归档有 230 条 CLI JSON 事件、未回收工作簿。

评分器将归档产品产物路径直接交给官方比较器及逐格诊断脚本，没有用表格程序改写产品产物。逐例评分和诊断：[`runs/review/codex-spreadsheetbench-2026-12-06/`](./)。493-18 官方任务聚合为 `[0,0,1]`，soft `1/3`，hard `0`，见 [`codex-493-18.task-score.json`](codex-493-18.task-score.json)。44389 tc3 未评分，故整题 soft/hard **不可计算**；tc1/tc2 的已评分结果为 0/2，不能代替三实例任务分数。

## 可复核归档

- 单例记录：每例对应 `codex-<task>-tcN.score.json` 与 `codex-<task>-tcN.diagnostic.json`。
- 运行原始记录：见上表 run_id 对应的 `../../自动化/<run_id>/`；CLI 事件仅报告 Codex 可见的命令/工具调用和回执。
- 超时 tc3 记录为 `status=blocked`、`reason=execution_timed_out_no_artifact`，并保留无产物诊断；不是官方比较器 failed。
- 未重跑 `536-37`、`188-39`；无其他正式题运行。
