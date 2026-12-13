# 2026-12-05 元宝准入诊断回归记录

## 测试范围

针对 Yuanbao Web Adapter 执行现有适配器回归测试，确认能力映射、文件产物合同和观察字段投影仍按预期工作。命令：

```powershell
node --test .\automation开发\adapters\yuanbao-web.test.mjs
```

## 结果

- 总计：6 项
- 通过：5 项
- 失败：1 项
- 通过率：83.3%

通过项覆盖固定文件能力映射、未知任务默认拒绝、59196 编辑用例映射、样式探针映射、观察字段投影。

## 失败项及原因

`reviewed XLSX case is bound to all three exact hashes and matching artifact format` 失败。该测试读取的当前 case 与 prompt 哈希分别为：

- case：`c16122cf63f561c9b19eb1ab1fa475751ec7fa151305cee5ce83ff7ff897aab6`
- prompt：`dbcbc94be735aa1588acf2cfe8daf31a9f29202aedcddf81d686af151a6914f1`
- input workbook：`209d1a6de8c8d2cbf31bc4075c9b2c2299817d3fedf748727249c01ac2730495`

现有冻结映射使用不同的 case/prompt 哈希，因此适配器正确返回 `not_admitted / capability=unknown`，测试所期待的 `xlsx_file_roundtrip` 未成立。输入工作簿哈希一致。该结果指向冻结映射与当前文件版本不一致；未修改映射，也未放宽准入。

## 与本次改动的关系

结构化 E8 准入诊断的 Runner preflight 记录已单独复核：E8 保持 `not_admitted`，`submission=unconfirmed`，没有产品会话或 prompt 提交。该记录不是元宝 E8 产品测试分数。现有适配器回归为 5/6，故 OpenSpec 中“适配器与 Runner 回归检查”任务保持未完成。
