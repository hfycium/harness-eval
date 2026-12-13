# Tasks

## OpenSpec 与既有规范
- [x] 在 proposal/design/spec 中定义完成条件、推进顺序、状态语义和设备路由。
- [x] 更新 docs/评测流程与协作规范.md，作为流程规则唯一权威入口。
- [x] 更新 coordinator/launch Skill，使执行对话持续推进并只提交待验收。
- [x] 更新 docs/评测协调状态.md，链接机器可读 task state，不重写历史派工记录。

## 机器状态与推进检查器
- [x] 定义 evaluation-work-item schema，引用现有 allowlist/run/score/review 记录，分离历史尝试和当前有效 run。
- [x] 实现只读 next-action 检查器及批次继续/阻塞/完成判定。
- [x] 覆盖 schema、设备路由、修复重试上限与终态规则的测试。

## 离线回放与验收
- [x] 使用历史证据路径回放未准备、未运行、未评分、评分器错误、交付异常、题目歧义、产品失败、确认作弊、历史冲突及主对话验收状态。
- [x] 验证未知分数不转成 0；原始分与报告调整分分开；阻塞项不阻止独立任务推进。
- [x] 实际对账 2026-12-13 Mac SQLite 批次：把旧 pilot 的未运行尝试与后续有效 run 分开，复核三个本地分、归因限制、独立复核及记录页证据入口；不合并批次、不升级正式成绩。
- [x] 实际对账 TheAgentCompany DSH 三个重复候选：核对盲审与逐例 run/score/artifact，保持实际任务 API 来源 unknown，向主对话提交验收而不自我接受。
- [x] OpenSpec strict、回放测试、Node 语法检查、schema JSON 解析和限定文件 diff 检查通过。

## 2026-12-13 四题逐例对账与评测记录同步

- [x] 对账 115-31：确认当前 prompt/answer 冲突，排除当前版本；旧 Codex pass 与豆包 raw failed 均保留历史，report score unknown，不归咎产品。
- [x] 对账 160-6：补齐 Codex、DSH、WorkBuddy、豆包、元宝已有 tc1–tc3 原始状态；tc2/tc3 Runner 未自动回收与官方内容评分分开；WorkBuddy tc3 停止且无产物/分。
- [x] 对账 239-25：确认已移出核心；补列 DSH 未纳入批次、WorkBuddy 停止/评分、元宝 tc1/tc3 分数及 tc2 未完成，不为填格补跑。
- [x] 对账 269-43：补齐 DSH 和 WorkBuddy 缺失的六个官方单例结果；确认五产品各 tc1–tc3 passed，保持候选、report unknown、任务分 null。
- [x] 仅同步评测记录页数据行与题目摘要；未更改组件/样式/交互、总览、原始运行、评分器或历史分。
- [x] 新增逐题对账报告并核对评分、产物、run-index、Mac 日志和面板证据链接。

## 2026-12-13 记录页重复历史行与状态误读修复

- [x] 将题目卡按稳定题号分组，防止同题历史标题差异生成重复卡片。
- [x] 合并同一 Mac 批次中已在结构化记录页存在的产品×实例，补充批次/产物证据链接，不重复显示未评分占位行。
- [x] 对 DSH 候选批次按 run ID 去重，保留已关联单例评分和产物。
- [x] 区分当前已排除题目的历史运行、该版本未准入、执行中止与已完成但无任务级汇总分；不改原始分或评分 JSON。
- [x] 对 115-31、160-6、239-25 逐实例核验评分、运行、产物及历史批次路径；160-6 WorkBuddy tc3 保持停止/无产物，不生成分数。
- [x] 页面脚本缓存版本递增，避免浏览器继续使用旧的重复行逻辑。
- [x] 在本机 Edge 浏览器复核去重后的记录页矩阵状态、题卡数和证据链接入口；未读取其他标签页内容。

验证结果：实时页面 160-6 与 239-25 各为 15 条，15 个产品×实例格均唯一；115-31 为 18 条，因为豆包每个实例有两次独立历史运行，均保留。160-6 官方单例 14/15 个通过、WorkBuddy tc3 已中止无产物；其余单例状态为通过。上述均为候选/历史结果，不形成任务级报告分。

## 2026-12-13 565-19 / 283-7 缺项核对

- [x] 补入元宝 283-7 tc1–tc3 固定官方单例 passed 记录，逐例链接 session 派生 run ID、原评分、输入、提示、产物和 SHA 清单；保持 `benchmark_score=null`、诚信未验证，不重复运行。
- [x] 补入元宝 565-19 原件 tc1/tc3 passed、tc2 原件 blocked、tc2 修复副本 passed 和三例 D1:E1 本地检查通过；本地改编候选与原件/副本状态分开显示，官方总分不生成。
- [x] 准备 WorkBuddy 565-19 tc1–tc3 Mac 输入/操作员提示材料；每个产品压缩包仅含一个输入工作簿，提示仅供操作员粘贴，不上传提示附件；记录既有输入原位修改风险及提交前隔离门槛。尚未提交产品任务。
- [ ] 主对话验收本地改编准入，并由 Mac 操作者确认 WorkBuddy 会话级文件访问边界；此前两项未满足前不提交。

- [x] 浏览器发现元宝 283-7 / 565-19 静态映射与评分 JSON 动态加载按不同记录重复显示同一 run；按 task/product/instance/run ID 合并并保留评分、时间和证据链接。
- [x] 修正 DSH 动态候选记录因批次文案不同被渲染为“正式记录”的用途标签；修复副本也标成候选辅助结果。
- [x] 实际复核本机 records 页面：115-31 18 条（豆包每实例两次历史运行，均保留）、160-6 15 条、239-25 15 条、565-19 16 条、283-7 16 条；其中 565-19 的多一条是 tc2 修复副本，283-7 的多一条是独立旧 tc1 重试，不是重复 run。

### Verification — 2026-12-13

- `node --check dashboard/data.js`：通过。
- `node --check dashboard/records-data.js`：通过。
- `node --check dashboard/records.js`：通过；本次未修改组件/交互代码。
- 对账页行数据执行 VM 构建，并对评分、运行、产物链接做文件存在性检查：通过，缺失路径 0。
- 现有本地服务 GET `/dashboard/records.html`、`data.js` 与 `records-data.js`：HTTP 200；响应含本次记录数据。未把 HTTP 检查记作浏览器交互验收。
- `openspec validate evaluation-continuous-completion --strict`：valid。
- `git diff --check`（本次触及文件）：通过。
- 2026-12-13 live Edge DOM verification after cache bump `records.js?v=20261213.7`: all five task cards rendered once; all DSH and Yuanbao result labels show candidate; Yuanbao 283-7 tc1 retains two distinct run IDs (`manual-handoff-yuanbao-session-0Sl6fKSEQAZ` and `283-7-retry-tc1-02-yuanbao`); WorkBuddy 565-19 remains explicitly not run; Yuanbao 565-19 tc2 original remains blocked with a separate repair-copy pass.

## Verification record

- `node --test automation开发/workflow/advance-work-items.test.mjs`：6 passed。
- `node --check automation开发/workflow/advance-work-items.mjs`：passed。
- `node -e` JSON parse for `docs/schemas/evaluation-work-item.schema.json`：passed。
- `openspec validate evaluation-continuous-completion --strict`：valid。
- CLI BOM-input smoke test: passed; empty queue is reported as `empty_queue`, never as completed work.
- `git diff --check` on scoped files: passed (Git emitted only existing LF/CRLF normalization warnings).
- 2026-12-13 reconciliation: the nine stale Mac GUI pilot entries remain user-blocked except the three SQLite cells, now linked to separately completed candidate runs; DSH review records were reconciled to the existing blind review. No product run or rescoring was performed. Record-page evidence link added for the new Mac SQLite attribution note.
