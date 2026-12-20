# 58296 本地重算评分器 · 独立盲审包

包版本：2026-12-15（W2-20261215-01）。作者：Worker2（构造了 scorer、校准样例与四份产物的初判）。

## 你（评审者）要做什么

1. **先读任务，再跑工具，最后才看比对表。** 你提交的判断必须在你见到作者结论之前独立完成。本包**不含**作者对四份产物的最终判定，也不含任何 README 结论或面板交接内容。
2. 跑通环境（下文"环境"），跑 `selftest` 确认重算真实发生。
3. 独立判读 27 个校准样例：对每个样例，先自己读任务/输入/答案，说出你认为该样例应该得到的判定；再运行 scorer，把脚本输出与你的判断分别记录。两者都写进复核表。
4. 独立判读四份产物：先只看任务（prompts）、输入、参考答案和产物本身，给出你自己的判定（通过/失败/阻塞 + 理由 + 重算值）；然后运行 scorer，记录脚本 verdict 与你的独立判断是否一致、差异是什么。
5. 把 `review-form-blank.md` 填好另存为 `review-form-<评审者>.md`，交回主对话。主对话在你提交之后才会把作者初判给你比对。

## 材料

| 路径 | 内容 |
|---|---|
| `materials/prompts/prompt-1.md` | 实例 1 冻结提示词；对应 `58296_1_output.xlsx`（SHA 见清单） |
| `materials/prompts/prompt-2.md` | 实例 2 冻结提示词；对应 `58296_2_output.xlsx`（SHA 见清单） |
| `materials/prompts/prompt-3.md` | 实例 3 冻结提示词；对应 `58296_3_output.xlsx`（SHA 见清单） |
| `materials/prompts/prompt.md` | 历史保留副本（实例 3）；审阅请以编号文件为准 |
| `materials/inputs/` | 三实例冻结输入工作簿 |
| `materials/answers/` | 三实例参考答案工作簿 |
| `materials/artifacts/` | 四份待盲审产物（文件名含产品与实例，仅供运行 scorer 定位；不代表任何结论） |
| `materials/calibration/instance-{1,2,3}/` | 27 个校准样例（每实例 9 个） |
| `materials/calibration-expected.json` | 校准样例的**预期 verdict**（作者事先写定的合同，供你比对脚本行为与合同，不是你的预期答案） |
| `setup/recalc_engine.py` | 重算引擎封装（含 `info` / `recalc` / `selftest`） |
| `setup/score_58296_recalc.py` | 被审评分器（local_58296_recalc_v03_candidate） |
| `setup/calibrate_58296_recalc.py` | 校准样例构造脚本（可重新生成样例并核对） |
| `setup/lo-profile-frozen-registrymodifications.xcu` | 冻结 post-init profile 快照 |
| `review-form-blank.md` | 空白复核表 |
| `SHA256SUMS.txt` | 本包全部文件的 SHA-256 |

## 环境

- Python ≥3.11，`openpyxl`（评分器与工具只用标准库 + openpyxl）。
- LibreOffice 25.8.7.3。仓库内已有解包副本：`.cache/tools/libreoffice/program/soffice.bin`（二进制 SHA-256 `98e923c72399aea4cfcdae9cb4b31a267cd0b9dd3282fb9017402f7590f1849a`）。若版本不同，记录你的版本并注明。
- 把 `setup/lo-profile-frozen-registrymodifications.xcu` 复制到你的 profile 位置 `…/lo-profile/user/registrymodifications.xcu`；引擎每次运行前会把冻结快照恢复进活动 profile。**评分指纹 = 快照 SHA-256 `6d2a74871c6d7eeece48302d183d1c59e80e11837bd886512c5f548ca7bddc55`**；LibreOffice 运行中会改写活动副本，活动文件哈希不是指纹。
- Windows 提示：`soffice.exe` 启动器可能缺 DLL，请用 `soffice.bin`；PDF 导出需要可写的 `%TEMP%`（本包只用 xlsx 导出，不受影响）。
- 引擎与 profile 路径按脚本内 `REPO = parents[4]` 解析：脚本需放在与 `58296-recalc/` 相同的目录层级下运行（即仓库的 `runs/review/2026-12-14-worker2-anomaly-review/`），或自行设置路径。

## 常用命令

```bash
# 0. 引擎指纹与自证（重算真实发生：删缓存后 8/8 恢复）
python setup/recalc_engine.py info
python setup/recalc_engine.py selftest \
  --src materials/answers/1_58296_answer.xlsx \
  --cells G4,G5,G6,G7,G8,G9,G10,G11 --workdir <临时目录>

# 1. 校准样例：先自己判断，再跑（27 例；样例也可由 setup/calibrate_58296_recalc.py 重新生成）
python setup/score_58296_recalc.py --case <样例名> \
  --input materials/inputs/<N>_58296_input.xlsx \
  --answer materials/answers/<N>_58296_answer.xlsx \
  --output materials/calibration/instance-<N>/<样例>.xlsx \
  --out <你的输出>.json

# 2. 四份产物
python setup/score_58296_recalc.py --case <case 名> \
  --input materials/inputs/<N>_58296_input.xlsx \
  --answer materials/answers/<N>_58296_answer.xlsx \
  --output materials/artifacts/<产物>.xlsx \
  --out <你的输出>.json
```

`score_58296_recalc.py` 的判定合同（verdict 枚举与含义）见脚本 docstring 与代码；`--emit-score` 默认关闭，`score` 恒为 null，官方分恒为 null。

## 盲审边界（本包排除了什么）

- 不含作者对四份产物的 verdict 记录（`records/*.json` 未放入）。
- 不含 58296-recalc/README.md、本目录上层任何 README、handoff、OpenSpec proposal/design/tasks。
- 不含校准的**实际结果** JSON（只有预期 verdict 合同）。
- 你提交判断之前，主对话不得向你出示上述任何材料；提交后比对由主对话记录。

## 已知限制（如实告知，不构成倾向）

- 引擎等价性只对 58296 的 `SUMIFS + 结构化引用/绝对区域` 公式类做过参考缓存交叉校验，不是通用等价声明。
- 题面要求的文字解释（"为什么错、如何避免"）没有机器评分，`explanation_text` 恒为 `unknown_not_machine_checkable`。
- 四份产物的会话级输入附件字节、隔离边界沿用原批记录，本包不提供。

## 评分口径（主对话 2026-12-15 裁定，供你校准判断用）

1. 重算值作为**本地重算候选（非官方）**内容依据，官方分 null。
2. 任务要求公式：结构化引用与覆盖同一数据区的等价绝对区域都接受；只填数值不算通过。
3. 输入被改写导致的数值差异，归因到输入，不归因到公式，也不记 0/作弊。
4. 校准样例与四份产物都通过盲审后，scorer 才可冻结。
