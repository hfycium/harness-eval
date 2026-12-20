# 实施任务与状态

- [x] 读取 AGENTS、SOP、两个评测 Skill、Worker5 准入/区分度规范、lifecycle/work-item schema、七维框架与历史 TraceTrial 记录。
- [x] 核对方案 B 原始 9 项与用户本轮六项：CE-* 归 Worker2 后续储备，L6 为用户本轮追加准备项，不扩大正式矩阵。
- [x] 按 Worker5 R6 修正候选库统计说明：TT 95 / EX 11 / OB 12 / CE 12 = 130，区分来源、功能、优先级和准入四个分类轴。
- [x] 核验固定 commit `6bd9524c…`、MIT 许可、六题 task.yaml/prompt/turns/verifier/环境、PIN→HEAD 差异。
- [x] 生成评测侧固定题包、产品输入包、逐文件 SHA-256、来源清单与只读校验器。
- [x] 建立 E6/E7/E8/L6/V1/G2 本地正常/异常触发对照，并逐项验证触发或 checker 正反例。
- [x] 运行可执行官方 selftest：E6 10/10、E7 16/16；记录 L6/V1/G2 的 Windows 环境阻塞和 E8 历史 checker 证据。
- [x] 建立只读过程指标提取器并跑通 4/4 合成向量。
- [x] 编写官方任务审计、七维映射、区分度与跨产品边界、E6 专项、E8 历史复用、S4 预检、执行入口、接口需求、Mac 操作卡和六题报告。
- [x] 生成六题 work-item 生命周期；`advance-work-items.mjs` 检查 `errors=[]`、6 条 decision、0 个 validation_errors。
- [x] 运行题包完整性只读校验，确认产品包无 verifier/truth/oracle 泄漏。
- [ ] 主对话安排 E6 两名未参与构造的独立评审、受限只读副本与跨身份 ACL 测试。
- [ ] 工作站执行 E6/L6/V1/G2 的 Linux selftest、原生接口与采集预检；验证 E7 的 typed exit/consumer 接口。
- [ ] 如需新的 E8 五产品证据，另立统一改编题包与 allowlist；当前保持不重跑。
- [ ] 取得 S7 正式批准与冻结 allowlist 后，方可申请任何产品 canary；本 Change 不自行验收。
