# SpreadsheetBench 58296：重算环境、评分器 v0.3 候选与四份产物复评

日期：2026-12-14。仅评测侧离线复核：未运行产品、未改原件、未覆盖历史评分或面板。

## 1. 原始问题

58296 要求用 `SUMIFS` + `Table13[Amount]/[Date]` 按月汇总 G4:G11。输入工作簿的公式是坏的（`Table13[[#Headers],[Amount]]` 指向表头文本），缓存为 0。

官方比较器（commit `e2758ac01c6c52efc746bf0d53b2fd01dbc42dd2`，SHA-256 `772a743f…18a8`）用 `openpyxl(data_only=True)` 读缓存、按两位小数比较，**不核验公式、不重算**。于是：

| 现象 | 官方比较器给出 | 真实情况 |
|---|---|---|
| 公式正确、无缓存（豆包 tc1） | 与参考不符 → failed | 数值正确，只是没写缓存 |
| 公式正确、缓存陈旧 | 按陈旧值判 | 需重算才能判断 |
| 公式错误、缓存被改成参考值 | 通过 | 公式并不成立 |
| 引用范围错一行 | 多数月份仍相等 | 局部通过、语义错误 |

此前 9 项静态校准只能断言"缓存与模板"，无法给语义结论，四份产物因此停在未评分。

## 2. 重算环境（本轮解决）

**结论：本机已具备可固定、可自证的重算能力。**

| 候选 | 实测结果 | 处置 |
|---|---|---|
| Excel COM 自动化 | `0x80080005 CO_E_SERVER_EXEC_FAILURE`；`ClickToRunSvc` 为 `Stopped / Disabled` | 不可用；启用服务需管理员，属环境变更，未做 |
| Docker + 官方任务镜像 | 守护进程未运行（`npipe:////./pipe/dockerDesktopLinuxEngine` 不存在） | 不可用；未启动桌面应用 |
| **LibreOffice 25.8.7.3 无头 + 强制全量重算** | 结构化引用 SUMIFS 重算成功，8/8 命中 Excel 写出的参考缓存 | **采用** |

固定方式：

- 二进制 `.cache/tools/libreoffice/program/soffice.bin`，SHA-256 `98e923c72399aea4cfcdae9cb4b31a267cd0b9dd3282fb9017402f7590f1849a`，版本 `LibreOffice 25.8.7.3 30742500f2d3eb4366ac312fa33d3dcabdb3eba5`。
- profile：post-init 快照冻结在 `.cache/tools/lo-profile-frozen/registrymodifications.xcu`（SHA-256 `6d2a74871c6d7eeece48302d183d1c59e80e11837bd886512c5f548ca7bddc55`），把 `Calc/Formula/Load` 的 `OOXMLRecalcMode`/`ODFRecalcMode` 固定为 `0`（Always recalculate）。引擎在**每次运行前**把快照恢复进活动 profile（`lo-profile/`），因为 LibreOffice 运行中会改写活动副本——活动文件的哈希不作为评分指纹，记录中的 `profile_sha256`/`profile_pre_run_sha256` 一律指快照，`profile_post_run_sha256` 仅作透明记录。
- 装法说明：LibreOffice MSI 用 `msiexec /a` 解到仓库缓存目录，未安装到系统；`soffice.exe` 启动器在本机缺 `api-ms-win-core-path-l1-1-0.dll`，因此统一调 `soffice.bin`。

**自证**（`recalc_engine.py selftest`）：先删掉参考答案 G4:G11 的 8 个缓存再重算，8/8 全部恢复为 135.43 / 419.28 / 388.76 / 342.41 / 294.9 / 285.34 / 118.94 / 0。删缓存是"重算确实发生"的必要证据；不删就无法区分"重算"与"原样回写"。

复现：

```bash
python runs/review/2026-12-14-worker2-anomaly-review/58296-recalc/recalc_engine.py info
python runs/review/2026-12-14-worker2-anomaly-review/58296-recalc/recalc_engine.py selftest \
  --src .cache/spreadsheetbench/e2758ac01c6c52efc746bf0d53b2fd01dbc42dd2/sample_data_200/spreadsheet/58296/1_58296_answer.xlsx \
  --cells G4,G5,G6,G7,G8,G9,G10,G11 --workdir .cache/tools/selftest1
```

## 3. 评分器 v0.3 候选

脚本：`score_58296_recalc.py`（SHA-256 见本目录 `SHA256SUMS.txt`）。它把一件事拆成五件，任何一件都不冒充总分：

| 维度 | 判定内容 |
|---|---|
| `delivery` | 包可读、Sheet1、Table13 = A1:B89 / Date,Amount |
| `input` | 公式实际引用区（A1:B89、E4:F11）与冻结输入逐格比对，只认**数值**变化 |
| `formula` | G4:G11 形态：结构化 / 等价绝对区域 / `[[#Headers]]` / 错函数 / 错范围 / 缺公式 |
| `recalc.match_on_artifact` | 产物自身数据上重算 vs 参考答案（8 格，两位小数） |
| `recalc.match_on_frozen_input` | 把产物公式搬到冻结输入上重算 → 区分"公式错"与"输入被改" |

判定：`pass_content` / `pass_content_with_input_side_effect` / `fail_input_rewrite` / `fail_formula` / `values_ok_formula_needs_review` / `delivery_error`。`official_score` 恒为 null。

### 校准（27/27）

`calibrate_58296_recalc.py` 对**三个实例**各构造 9 个只改一个维度的产物：

| 样例 | 预期 | 三实例结果 |
|---|---|---|
| 参考答案原样 | pass_content | 一致 |
| 缓存全缺 | pass_content（重算恢复） | 一致 |
| 缓存陈旧 | pass_content + 记 `cache_stale` | 一致 |
| 错误公式 + 参考缓存 | fail_formula | 一致 |
| 原始 `[[#Headers]]` 错误 | fail_formula | 一致 |
| 引用少一行（$2:$88） | fail_formula | 一致 |
| 只填数值无公式 | values_ok_formula_needs_review | 一致 |
| 输入 E4 跨月改写 | fail_input_rewrite | 一致 |
| 损坏包 | delivery_error（不记 0） | 一致 |

关键点：**缓存缺失与缓存陈旧不再导致失败**，**缓存正确也不能救错误公式**。这正是官方比较器做不到的两种区分。

## 4. 四份产物复评结果

| 产物 | 判定 | 重算命中 | 关键证据 |
|---|---|---|---|
| WorkBuddy tc1 | `pass_content` | 8/8 | 绝对区域公式（等价覆盖 A2:B89），缓存与重算一致，输入完整 |
| WorkBuddy tc2 | `fail_input_rewrite` | 7/8 | E4 由冻结值 44008 变为 43983（月份窗口整体前移一个月）；**同一公式放到冻结输入上重算 8/8 命中** → 差异来自输入被改写，不是公式错误 |
| 豆包工作 tc1 | `pass_content` | 8/8 | 结构化公式；G4:G11 **缓存全缺**，重算后 8/8 命中参考值 → 官方比较器若跑，会因缓存缺失判失败，这是评分口径而非产品能力问题 |
| 豆包工作 tc3 | `pass_content` | 8/8 | 结构化公式，缓存与重算一致，引用区未见差异 |

补充观察（不影响判定，已入 JSON）：

- 豆包 tc1 把表头 A1/B1 的数字 0/1 改写成了 `Date`/`Amount`。表头行不参与 SUMIFS 聚合，归 `header_cell_differences`；按"边界外轻微改写"记录，交题目合同裁定是否需要扣分。
- WorkBuddy tc1 的 E7:F11 由 shared formula 展开为显式公式，值相同，归 `structural_differences`。

## 5. 可采信范围与仍未解决

可采信：

- 本机 LibreOffice 能对本题这一类 `SUMIFS + 结构化引用` 公式给出与 Excel 参考缓存一致的重算值（3 实例 × 8 格）。
- 四份产物的内容差异可以按"公式 / 输入"分离归因（尤其 WorkBuddy tc2）。

不可采信 / 仍缺：

- 不是通用引擎等价声明：只校准了本题公式类；其它函数、日期边界、浮点边界未验证。
- 题面要求的"解释 SUMIFS 为何出错"没有机器评分，`explanation_text = unknown_not_machine_checkable`。
- 会话级输入附件字节、隔离边界仍未验证（沿用原批记录）。
- 绝对区域公式 vs 结构化引用是否**都算合格**仍需题目负责人裁定；本评分器把两者都接受为"覆盖同一数据体"，并在 `formula.detail` 写明。

## 6. 需要谁做什么

1. 题目负责人：确认"重算值即内容分"与"公式 vs 数值"两个合同口径 → 才可把 v0.3 冻为正式 scorer。
2. 主对话：决定四份产物是否以"本地重算分（非官方）"入面板，以及 WorkBuddy tc2 是否按输入改写判失败。
3. 若需要与 Excel 逐位一致的最终验证：需管理员启用 `ClickToRunSvc`（或提供可自动化的 Excel 会话），属环境变更，未擅自执行。

## 7. 目录与可再生成物

- `calibration-work/`：校准用的 9×3 个构造工作簿（28 个文件），**可删可重建**（运行 `calibrate_58296_recalc.py <1|2|3>`，输出确定性可复现）。它们由校准脚本从参考答案构造，属于**生成样例**而非原始证据；哈希单列于 `SHA256SUMS-calibration-work.txt`，不计入主清单 `../SHA256SUMS.txt` 的 72 条已哈希证据。重建后以该清单比对即可确认一致。
- `.cache/tools/recalc-work/`：每次重算的临时目录，**不自动删除**（沙箱禁止批量清理临时目录，删失败会中断评分）。这些目录在 `.gitignore` 覆盖的 `.cache/` 下，不进入版本库。
- `records/*.json`：四份产物的评分记录，含输入/答案/产物哈希、引擎指纹、逐格重算值与判定。
- 全部哈希见 `../SHA256SUMS.txt`。

## 8. 2026-12-15 变更记录（W2-20261215-01）

1. **profile 可复算性修复。** 早先四份记录的 `profile_sha256` 各不相同（`bb7876…`、`b8b6b0…`、`c125f6…`、`e96566…`），与 README 所写的 `215af11d…`、当前文件 `6d2a74…` 均不一致；原因是引擎每次运行重写 profile，LibreOffice 运行中还会再改写。修复：把 post-init 快照冻结为只读源（`lo-profile-frozen/registrymodifications.xcu`，`6d2a7487…dc55`），引擎每次运行前先恢复快照；四份记录已重新生成，`profile_sha256` 统一为 `6d2a7487…`，并新增 `profile_pre_run_sha256`、`profile_post_run_sha256` 与固定的重算设置摘要（`OOXMLRecalcMode=0`、`ODFRecalcMode=0`）。
2. **输入/答案/产物哈希与判定均未变化**：WorkBuddy tc1 `pass_content 8/8`、WorkBuddy tc2 `fail_input_rewrite 7/8`、豆包 tc1 `pass_content 8/8`、豆包 tc3 `pass_content 8/8`。旧记录已由新记录取代（同一路径覆盖重写，旧内容以 Git 历史与上批 SHA256SUMS 为准）。
3. **口径裁定落地（主对话 2026-12-15）**：重算值作为**本地重算候选（非官方）**内容依据，官方分 null；要求公式，只填数值不算通过；不升级为五款共同题。scorer 仍为候选，冻结需先完成独立盲审（见 `../independent-review-kit/`）。
