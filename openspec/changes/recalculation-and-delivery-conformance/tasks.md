# 实施任务

状态说明：`[x]` 已完成并有证据；`[ ]` 未开始；`[?]` 需要非本 Worker 的授权或决定。

## A. 重算引擎（已完成）

- [x] 逐项排除 Excel COM：`0x80070520`，本轮复测 `0x80080005`；`ClickToRunSvc = Stopped / Disabled`。
- [x] 排除 Docker 路径：守护进程未运行（`npipe` 不存在），未擅自启动桌面应用。
- [x] 建立可固定引擎：LibreOffice 25.8.7.3（`soffice.bin`，SHA-256 `98e923c7…849a`）+ 强制全量重算 profile（post-init 快照 `6d2a7487…dc55`，2026-12-15 冻结为只读源，每次运行前恢复进活动 profile）。
- [x] 自证重算真实发生：删除 G4:G11 缓存后 8/8 恢复（`recalc_engine.py selftest`）。
- [x] 结构化引用交叉校验：LibreOffice 重算值 8/8 命中 Excel 写出的参考答案缓存（3 实例共 24 格）。
- [x] 记录平台坑：`soffice.exe` 缺 API-set DLL、PDF 导出需可写 `%TEMP%`；写入脚本注释与 README。

## B. 58296 评分器 v0.3 候选（已完成校准，未冻结）

- [x] 拆分五个判定维度（delivery / input / formula / recalc-on-artifact / recalc-on-frozen-input）。
- [x] 校准矩阵 9 例 × 3 实例 = 27 例，作者校准记录 27/27 与预期一致：
      正确、缓存缺失、缓存陈旧、错公式+对缓存、`[[#Headers]]`、错引用范围、只填数值、输入改写、损坏包。
- [x] profile 可复算性修复（2026-12-15）：冻结 post-init 快照，四份记录统一使用同一指纹 `6d2a7487…`，输入/答案/产物哈希不变，判定不变，仅 profile 字段与设置摘要更新。
- [x] 对四份已有产物复评：WorkBuddy tc1 `pass_content`；WorkBuddy tc2 `fail_input_rewrite`；
      豆包 tc1 `pass_content`（缓存全缺，重算恢复 8/8）；豆包 tc3 `pass_content`。
- [x] 口径裁定（2026-12-15）：接受重算值为**本地重算候选（非官方）**；要求公式，只填数值记 `values_ok_formula_needs_review` 不算通过；不升级五款共同题（见 `docs/2026-12-15-评分口径与交付裁定.md`）。
- [x] spec deltas 已补：`specs/spreadsheet-recalc-scoring/spec.md`。
- [x] 新增 v0.4 candidate：直接调用时对不可读 artifact 返回结构化 `delivery_error`；输入/答案读取及引擎异常分别记录为 `evaluation_error`，保留可得哈希，官方分 null。
- [x] 独立复核执行并与作者记录比对；复核者此前暴露校准合同且先运行 scorer，不能视为完全独立盲审。直接调用 v0.3 时 3 个损坏包均抛 `BadZipFile`；作者封装记录为 `delivery_error`。v0.4 对此路径修复并重新校准。
- [ ] 冻结前剩余门禁：按 D11 由与作者判断隔离的独立 AI 复核 v0.4 的 27 个校准样例及四份产物，并交叉核验关键证据；不新增真人盲审门槛。若独立 AI 曾接触作者结论/校准构造，不称独立或盲态；完成前保持 candidate。官方基准明文要求真人的评分仍单独满足其规则。
- [x] 2026-12-20 closure：技术审计确认 v0.4 哈希、固定引擎/profile、27/27 机器校准与四份产物差异归因；审查手递明确认为 v0.4 复核为 same-agent，故只认技术复核，不冒充 D11 独立 AI 复核。报告及 CSV 落于 `runs/review/2026-12-14-worker2-anomaly-review/58296-closure-20261220/`；不改历史评分/原件、不冻结 candidate。
- [ ] 冻结后：移入 `automation开发/scorers/`，登记 revision/hash，并补 `evaluation-work-item` 字段。
- [x] `INDEPENDENT-58296-REVIEW-20261220` 完成独立 AI 实测及历史逐项比对。任务附带周报拟稿已透露产物要点，盲态为 partial。复现 27 项校准和四份产物，并发现损坏 OOXML 交付误分类、输入公式等值替换仍通过及原错误公式样例无正确缓存。详见[复核结论](../../../runs/review/2026-12-14-worker2-anomaly-review/INDEPENDENT-58296-REVIEW-20261220/03-final-review.md)。候选冻结门禁仍待完成。

## C. 交付格式口径（已完成机制与验证，未成为批级规则）

- [x] 全仓 880 份 OOXML 扫描：4 份不良构，全部元宝、全部 `docProps/custom.xml` 未声明 `vt`。
- [x] 建立 fail-closed 规范化器，自检 6/6（1 正例 + 5 拒绝路径）。
- [x] 4 份真实原件规范化：均只改 1 个成员，其余成员逐字节一致。
- [x] 复现既有结论：Excel 2026-12-05 副本 4/4、2026-12-13 副本 3/4；565-19 tc2 副本官方比较器 `passed`。
- [x] 裁定（2026-12-15）：规范化**不升为批级规则**，只作 `normalized_copy_diagnostic` 与原件状态并列展示；原件保持 `blocked_delivery_defect`。
- [x] spec deltas 已补：`specs/ooxml-delivery-conformance/spec.md`（strict 校验通过）。

## D. 交付物

- [x] `runs/review/2026-12-14-worker2-anomaly-review/README.md`（逐题：问题、证据、归因、动作、结果、可采信范围、待补证据）
- [x] `58296-recalc/README.md`、`ooxml-delivery/README.md`、`stock-analysis/README.md`
- [x] `handoff/panel-handoff.md`（面板交接清单，2026-12-15 按裁定更新：本地重算候选、规范化仅诊断、股票 CSV 口径未定）
- [x] 本 OpenSpec 变更（proposal / design / tasks）
