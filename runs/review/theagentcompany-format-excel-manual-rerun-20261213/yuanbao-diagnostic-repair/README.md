# 元宝 2026-12-13 原件：修复副本诊断评分

日期：2026-12-13。本目录只做**修复副本诊断评分**。未运行任何产品、未改面板、未改历史评分或 run 记录，未覆盖原件及其 `score.json`。

**结论：这是诊断分，不是原件分。原件仍保持 `blocked`、不记 0 分。**

## 1. 前置核对（只读，全部通过）

| 项 | 记录值 | 实测 | 结论 |
|---|---|---|---|
| 原件存在 | `yuanbao/respondent_counts.xlsx` | 11,114 B | 存在 |
| 原件 SHA-256 | `5c519a7af39e5de7cea6f292802016d3cabd848da7d79d171795d64669cd8f57` | 完全一致 | 通过 |
| 原件 `score.json` | status `blocked` | 文件 mtime 17:05（本次未触碰） | 通过 |
| 固定 scorer | v0.2 / `a5bf5180…26f0` | 一致 | 通过 |
| 参考件 | `be71871d…c043` | 一致 | 通过 |

`docProps/custom.xml`（4,508 B，SHA-256 `2af3f0227a60eac1a017c3c11d89e51bb7ecaa921b5ef43a418f739c9d29415d`）的报错确认为**未声明的 `vt` 前缀**：根元素 `<Properties>` 只声明了默认 `xmlns="…/custom-properties"`，而正文 10 处 `<vt:lpwstr>` 无对应声明。

- `xml.etree.ElementTree`：`unbound prefix: line 4, column 4`
- `openpyxl`/lxml（原件评分）：`Namespace prefix vt on lpwstr is not defined, line 4, column 15`

两种独立解析器都失败，说明这不是单一 scorer 的私有解析问题，而是该 XML part 不满足良构命名空间语法。

## 2. 诊断副本与修复

副本：`diagnostic-copy.xlsx`，10,709 B，SHA-256 `200562750510141c5c2957b23cc5920e9b2194398c56a28b24b68bfcffedf720`。

唯一改动：在 `docProps/custom.xml` 根元素补一条声明，未改该 XML 的其他内容、未改工作簿数据或样式。

| 对象 | 修复前 | 修复后 |
|---|---|---|
| `docProps/custom.xml` 大小 | 4,508 B | 4,588 B（+80 B，仅声明文本） |
| `docProps/custom.xml` SHA-256 | `2af3f022…415d` | `a6fae69d5400d57c92b3868eb005a6d15456f3f7de5e14bb1586ab9532f859e1` |
| XML 解析 | `malformed_xml`（unbound prefix） | `well_formed` |
| 整包 SHA-256 | `5c519a7a…8f57` | `2005627505…f720` |

补入的声明：

```xml
xmlns:vt="http://schemas.openxmlformats.org/officeDocument/2006/docPropsVTypes"
```

### ZIP 成员差异

11 个成员，顺序一致，**仅 `docProps/custom.xml` 载荷变化**；其余 10 个成员未压缩内容逐字节一致（逐个比对了 SHA-256 与 CRC32）。

容器层需说明的一点：重新打包使用默认压缩级别，且原件成员带数据描述符标志（`flag_bits=8`），副本为 0，因此整包由 11,114 B 变为 10,709 B。这是 ZIP 容器封装的差异，成员负载内容未变，不影响 XML 语义与评分结果。逐成员明细见 `repair-record.json`。

原件在修复前后哈希均为 `5c519a7a…8f57`，未被写入。

## 3. 诊断评分（固定本地 scorer v0.2）

`status=scored`，`official_behavior_local_score = 3 / 4`，`strict_local_score = 3 / 4`，`official_benchmark_score = null`。

| 检查点 | 得分 | 证据 |
|---|---|---|
| 1 源 `unformatted` 表值未变 | 1/1 | 21 行 × 11 列逐格比对，0 差异 |
| 2 `formatted` 表值与源表一致 | 1/1 | 0 差异，无新增非空单元格 |
| 3 官方填色行为 | **0/1** | 18 个指定单元格颜色正确，但另有 12 个不在清单内的单元格被改为 `#87CEEB` |
| 4 非空单元格居中 | 1/1 | A3:K21 无未居中非空单元格 |

checkpoint 3 失败的具体位置：`A6`、`A9`、`A12`、`A13`、`A16`、`A19`、`B6`、`B9`、`B12`、`B13`、`B16`、`B19`。这些单元格原为 `FFEEEEEE` 浅灰，副本中变为 `FF87CEEB`；内容分别是分组标题（`Aged 2 to 8 years`、`Aged 9 to 18 years`、`Aged 19 years and older`、`Both sexes`、`Males`、`Females`）及其右侧空白的 B 列单元格。

即：产品把人口分组标题行也刷成了天蓝色。上游 evaluator 对 `cells_to_modify` 清单之外的颜色变化判失败，所以丢 1 分。`missing_solid_fill` 与 `wrong_skyblue_color` 均为空，说明失败原因纯粹是**多涂**而非漏涂或色值错误。

## 4. 异常与边界

1. **原件 XML 缺陷（阻断原件评分，不影响诊断）**：`docProps/custom.xml` 缺 `xmlns:vt`，为产品可见的交付文件格式异常；根因落在产品生成、导出或其他内部环节仍未确定。
2. **多涂 12 格（诊断分丢分点）**：见上表，属可观察的产物行为差异。
3. **不可比的历史结果**：2026-12-06 的诊断修复副本针对另一份原件（`3749dd5a…`），当时诊断分 4/4。本次原件是新运行产物（`5c519a7a…`），两个诊断分不可互相引用，也不代表元宝在不同批次间"退步"——因为 scoring 对象不同。
4. **未验证项**：Excel/LibreOffice 对原件的打开或自动修复行为未测；官方 evaluator 未运行；官方分为 null。

处置不变：原件保持 `blocked`，不作通过/失败判定，不记 0 分；本目录的 3/4 不得回填历史记录或面板。若日后要评价元宝的修复效果，应另开新产品运行并独立验证可打开性。

## 5. 命令与环境

```bash
# 生成副本（只读原件，写本目录）
python runs/review/theagentcompany-format-excel-manual-rerun-20261213/yuanbao-diagnostic-repair/make_diagnostic_copy.py

# 评分（离线，包来自本地缓存）
uv run --no-project --offline --with openpyxl python automation开发/scorers/score-theagentcompany-format-excel.py \
  --reference cases/private/theagentcompany-ds-format-excel-sheets/respondent_counts.xlsx \
  --answer runs/review/theagentcompany-format-excel-manual-rerun-20261213/yuanbao-diagnostic-repair/diagnostic-copy.xlsx \
  --output runs/review/theagentcompany-format-excel-manual-rerun-20261213/yuanbao-diagnostic-repair/score.json
```

命令执行退出码 0（`status=scored`）。环境：本机 Python 3.13.14（`C:\Users\21157\.workbuddy\binaries\python\versions\3.13.12`），uv 0.10.9，`--offline` 未联网安装。未使用此前返回 Access denied 的 `AppData\Local\Programs\Python312` 路径。

## 6. 文件清单

| 文件 | 大小 | SHA-256 |
|---|---:|---|
| `diagnostic-copy.xlsx` | 10,709 B | `200562750510141c5c2957b23cc5920e9b2194398c56a28b24b68bfcffedf720` |
| `score.json`（原始评分输出） | 5,743 B | `3886ea8bda97c97f40ee1f130fc954156e57b0971e97ddd5138954580c38bfe9` |
| `scorer-stdout.log`（同内容 stdout） | 5,743 B | `3886ea8bda97c97f40ee1f130fc954156e57b0971e97ddd5138954580c38bfe9` |
| `repair-record.json`（修复与 ZIP 差异） | 6,139 B | `80e02a409bd108fb0b32004bcfbc267a566d8659332ae2c711e74f7d1c5d938f` |
| `provenance.json`（哈希、命令、环境、标签） | 7,306 B | `283a309dbce2eabd679dfa7a65d2610d58ef6ff01941af1c085af63bf9bdaff2` |
| `make_diagnostic_copy.py` | 6,287 B | `c768b6804d166168ba6a9615c719fee89fd8f6992ee14a19f5a33891bf59b0b9` |
| `record_provenance.py` | 9,159 B | `bd58b360b28d99c33e233650807fdd3041cd645f8b0500e8418903f1d24a5603` |

原件（未改）：`../yuanbao/respondent_counts.xlsx`，11,114 B，`5c519a7af39e5de7cea6f292802016d3cabd848da7d79d171795d64669cd8f57`。
