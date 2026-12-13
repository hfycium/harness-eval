## 适配器预检

- [x] 为元宝 E8 准入列出明确阻塞项，并保留原有 `missing` 字符串字段。
- [x] 将已知不支持、未审查、缺配置和未知访问权限分别编码为结构化 blocker。
- [x] Runner 兼容消费结构化 blocker，同时保留旧适配器字符串列表行为。
- [x] 用新的 E8 Runner run 复核结构化准入结果；未启动产品会话、未提交 prompt，状态保持 `not_admitted`。
- [ ] 完成适配器与 Runner 针对准入结果的回归检查；2026-12-05 运行适配器测试为 5/6，一项因 XLSX case/prompt 冻结哈希不匹配而失败，详见 `runs/复核/2026-12-05-yuanbao-admission-diagnostics-test.md`。E8 保持未提交。
- [ ] 更新本次 E8 preflight 记录和能力矩阵，不改写旧 run。
