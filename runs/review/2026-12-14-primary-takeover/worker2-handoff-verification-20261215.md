# 主对话复核：Worker2 异常处理与评分研究

复核日期：2026-12-15。对象：Worker2 的 58296 重算引擎与评分器 v0.3 候选、OOXML 交付规范化、股票分析整页渲染、493-18 与 160-6 复核。

## 复核结果

| 项目 | 主对话复核 | 结论 |
|---|---|---|
| 重算引擎身份 | `.cache/tools/libreoffice/program/soffice.bin` 存在，SHA-256 `98e923c7…849a`；`recalc_engine.py info` 报告 LibreOffice 25.8.7.3，二进制哈希与预期一致 | 通过 |
| 27/27 校准 | 读取 `calibration-instance-1/2/3.json`，每份 9 个样例、9/9 匹配、`all_matched=true`，合计 27/27 | 通过 |
| 58296 四份产物 | 读取 `58296-recalc/records/*.json`：WorkBuddy tc1、豆包 tc1、豆包 tc3 为 `pass_content` 8/8；WorkBuddy tc2 为 `fail_input_rewrite` 7/8，E4 由 44008 改为 43983 | 通过，按本地候选理解 |
| OOXML 扫描 | `scan-all-runs-20261214.json` 扫描 880 份，4 份有 XML 不良构/未声明前缀；全部在 `docProps/custom.xml` 的 `vt` | 与报告一致 |
| 规范化器 | `normalizer-selftest.json` 6/6 通过；4 份原件副本只改 1 个成员，其余成员逐字节一致；原件未改 | 通过，仅诊断 |
| 股票整页渲染 | `render-record.json` 显示 Codex 6 页、豆包 5 页、DSH 5 页，`command_ok=true`；14 页 PNG、PDF 与嵌入位图存在 | 通过 |
| 股票 CSV | 主对话独立比对：三款 CSV 的 6 个数值列与冻结输入两位小数一致（每款 3,735 行）；`Date` 由带时区时间戳改为日期，属于表示差异；列集合、列序和派生列不同。报告“共有列全等”应注明排除了 Date 的格式差异 | 结论成立，表述需收窄 |
| 493-18 / 160-6 | 493-18 官方 11/15 与四例布局差异、160-6 文件名含字面 `${i}` 的证据与既有记录一致 | 通过 |
| SHA-256 清单 | `SHA256SUMS.txt` 72 条；目录实际 101 个文件，其中 28 个 `calibration-work/` 生成样例和清单本身未列入 | 主要证据已哈希；需说明可重建文件范围 |
| 修改边界 | 新增 `runs/review/2026-12-14-worker2-anomaly-review/` 与 OpenSpec 变更；未发现改写既有运行、评分或面板 | 通过 |
| OpenSpec | `openspec validate recalculation-and-delivery-conformance --type change --strict --no-interactive` 失败：变更没有 `specs/` 下的 delta，No deltas found | 不通过，需补 spec |

## 发现的问题

1. **profile 不是单一固定哈希。** `58296-recalc/records/*.json` 中 `profile_sha256` 至少出现 `e96566…`、`b8b6b0…` 两个值；当前 `.cache/tools/lo-profile/user/registrymodifications.xcu` 的哈希是 `6d2a74…`；README/design 写的固定值又是 `215af11d…`。`recalc_engine.py` 每次运行会重写 profile，LibreOffice 启动后会继续改写该文件。因此“固定 profile”目前只是设置了重算模式，不能声称 profile 文件哈希固定。需要冻结 post-init profile 并让四次评分使用同一份只读 profile，或在每条记录中保存固定的重算设置摘要和每次实际 profile 哈希，重新生成记录。
2. **OpenSpec 缺少 spec deltas。** 目前只有 proposal/design/tasks；严格校验失败。需要补 `specs/.../spec.md`（至少覆盖重算内容分、公式与数值、规范化诊断、拒绝路径），并重新校验。
3. **SHA 清单覆盖范围需要说明。** 72 条覆盖主要证据；28 个可重建的 `calibration-work/` 文件未列入。若这些样例作为校准证据保留，应纳入清单或在 README 明确“可删可重建、不计入证据完整性”。
4. **股票 CSV 的 Date 表示差异需写明。** 数值列 3,735/3,735 相等；Date 的时区时间戳到日期转换属于清理表示，不能笼统写成全部共有列逐字相等。

## 主对话裁定

1. **58296 内容分口径：接受本地重算值作为内容正确性依据，非官方分。** 官方比较器的原始结果保留，不覆盖；新的本地重算分标“本地重算候选（非官方）”，官方 `benchmark_score` 仍为 null。该题仍只有四份既有产物，不因本次重算变成五款共同题，也不恢复正式准入。
2. **58296 公式要求：必须有可接受公式。** 任务围绕 SUMIFS 公式，结构化引用与等价绝对区域公式都可接受；只填数值不通过，记 `values_ok_formula_needs_review`，不得写成通过。表头文字改写和公式文本差异按 Worker2 记录的维度保留，不单独冒充总分。
3. **四份产物本地候选结果：** WorkBuddy tc1、豆包 tc1、豆包 tc3 为本地候选通过；WorkBuddy tc2 为本地候选失败，原因是产物改写输入 E4，不是公式错误，不记作弊或 0 分。四份结果的独立复核未完成前，只能以候选状态展示。
4. **交付规范化：不作为批级评分规则。** 元宝 Excel 12-05/12-13 和 565-19 tc2 原件继续 `blocked_delivery_defect`，不记 0；规范化副本只作 `normalized_copy_diagnostic`，不替代原件分。若未来要把它作为批级规则，需新版本合同、对同一批全部产品同一流程处理、独立复核与主对话/人工批准。
5. **股票分析当前版本：不进入五款能力比较。** CSV 清理后的 schema 在题面中未定义，而评分器要求与冻结输入逐字相等；CSV 项改记“口径未定/阻塞”，不作为三款产品的失败项。既有本地 7/8、2/8 保留为历史过程记录，不重算成新总分。Codex 四页图内裁切、DSH 容器字体导致乱码、豆包五页无新增缺陷的观察可展示；整页渲染器已排除。
6. **493-18、160-6、565-19、元宝 Excel：** 维持既有裁定。493-18 当前版本不进入能力排名；160-6 Codex 收回异常归任务/收件名合同；565-19 与 Excel 原件保持 blocked；规范化副本仅诊断。
7. **独立复核：** 58296 的新评分器与四份结果尚未完成独立盲审。冻结为正式本地 scorer 前，需要由未参与构造的独立评审者按 Worker2 的校准集和四份产物复核，记录独立意见、分歧和处理。

## 下一步

- Worker2：补 OpenSpec spec deltas；修正 profile 指纹与记录；更新 SHA 覆盖说明；按以上裁定调整 `handoff/panel-handoff.md`；准备不含结论的 58296 独立盲审材料包。
- Worker3：在面板按裁定标注 58296 本地候选、元宝规范化诊断、股票 CSV 口径和当前版本不排名；修复 269-43 workflow 文案；不改官方分和历史分。
- Worker1：等待独立盲审包后对 58296 的 27 个校准样例和四份产物做独立复核；未复核前不冻结正式 scorer。
- 不启动新产品运行。

## 证据

- [Worker2 逐题记录](../2026-12-14-worker2-anomaly-review/README.md)
- [Worker2 58296 重算说明](../2026-12-14-worker2-anomaly-review/58296-recalc/README.md)
- [Worker2 面板交接](../2026-12-14-worker2-anomaly-review/handoff/panel-handoff.md)
- [OOXML 交付记录](../2026-12-14-worker2-anomaly-review/ooxml-delivery/README.md)
- [股票分析记录](../2026-12-14-worker2-anomaly-review/stock-analysis/README.md)
- [OpenSpec 提案](../../../openspec/changes/recalculation-and-delivery-conformance/proposal.md)
- [主对话评分口径裁定](../../../docs/2026-12-15-评分口径与交付裁定.md)
