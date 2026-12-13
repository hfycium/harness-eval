# TheAgentCompany Excel 格式题：Mac 手动运行回收与本地评分

日期：2026-12-13

## 范围与来源

本记录仅覆盖 TheAgentCompany `ds-format-excel-sheets` 的本地文件改编，不是完整 OwnCloud 任务，也不产生官方 benchmark 分数。两份产品产物由用户从 Mac 指定路径提供；本机通过已固定 SSH 主机密钥的配置回收。Mac 端哈希与本机回收哈希一致。

- 输入工作簿 SHA-256：`be71871d79156a2106b085cf29a20e08ee39bf305c82022003f9533d33ffc043`
- 提示文件：`cases/public/theagentcompany-ds-format-excel-sheets/prompt.md`
- 提示 SHA-256：`56cbf7e12dc07ca54f50e4d3f88104955a5b47e7c5584803a5ed305b7fa011e3`
- 固定本地评分器：`automation开发/scorers/score-theagentcompany-format-excel.py`
- 评分器 SHA-256：`a5bf51803ae675d260147a6f6eed12d3365ddb066ebdeff9486faa24912026f0`
- 评分器版本：0.2；评估器源修订：`98b68ef82a47690c316f42fddb05baafaab56851`

产品会话 ID、模型/模式、提交与完成时间及界面回复摘要没有随产物提供，均保持 unknown；没有根据文件名推断这些字段。诚信状态未验证。

## 结果

| Harness | 回收产物 | 大小 | SHA-256 | 本地结果 |
|---|---|---:|---|---|
| WorkBuddy | `workbuddy/respondent_counts.xlsx` | 10,717 B | `c20866c585a905bb8b3f9bdabadef6e8bdda751f81f177bac4320af2eb6165e5` | 3/4，status `scored` |
| 元宝 | `yuanbao/respondent_counts.xlsx` | 11,114 B | `5c519a7af39e5de7cea6f292802016d3cabd848da7d79d171795d64669cd8f57` | `blocked`；不记 0 分 |

### WorkBuddy

固定本地评分器结果为 official-behavior-local 3/4、strict-local 3/4；官方分为 null。源表值未改，formatted 表值与源表相符，非空单元格居中。格式检查失败：源 `unformatted` 工作表中原有的 12 个分区填充在输出中被清除。详情见 `workbuddy/score.json`。

### 元宝

评分器在解析 XLSX 内部 XML 时阻塞：`docProps/custom.xml` 中 `vt` 前缀未声明（`Namespace prefix vt on lpwstr is not defined`）。Mac 与本机文件哈希一致，传输未改变该产物。判定为产品可见的文件交付格式异常；目前不能进一步确定根因属于产品生成、导出环节或其他内部环节。保留原件，不修复后代分，不记 0 分。详情见 `yuanbao/score.json`。这与 2026-12-05 元宝原件异常相似，但新文件哈希不同，是一次新的运行产物。

## 证据文件

- `workbuddy/respondent_counts.xlsx`、`workbuddy/score.json`
- `yuanbao/respondent_counts.xlsx`、`yuanbao/score.json`

评分器命令：

```powershell
uv run --no-project --offline --with openpyxl python <score-theagentcompany-format-excel.py> `
  --reference cases/private/theagentcompany-ds-format-excel-sheets/respondent_counts.xlsx `
  --answer <产物路径> --output <独立score.json路径>
```

## 面板同步状态

尚未更新评测记录页。本次检查时 `dashboard/records.js`、`records.html`、`data.js`、`workflow-data.js` 均已有其他工作区修改；为避免覆盖并行更改，先保存独立评分证据，待相关面板编辑完成后再将本地 3/4 与元宝交付异常追加到记录页。历史评分和历史运行未修改。
