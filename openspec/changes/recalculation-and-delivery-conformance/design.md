# 设计：重算引擎与交付格式口径

## 一、重算引擎

### 选项与被否理由

| 方案 | 结果 | 结论 |
|---|---|---|
| Excel COM 自动化 | `Excel.Application` 创建失败：`0x80070520`（旧记录）/ `0x80080005 CO_E_SERVER_EXEC_FAILURE`（本轮）；`ClickToRunSvc` 为 **Stopped / Disabled** | 本机不可用；恢复需管理员启用服务，属环境变更，须用户授权 |
| Docker + 官方任务镜像 | Docker 守护进程未运行（`npipe:////./pipe/dockerDesktopLinuxEngine` 不存在） | 需用户启动 Docker Desktop；未启动 |
| 纯自写 SUMIFS 求值器 | 无法自证与 Excel 等价，且要自己实现日期/结构化引用语义 | 不采用（无法证明等价） |
| **LibreOffice 无头 + 固定 profile 强制全量重算** | 25.8.7.3 成功重算 `Table13[Amount]` 结构化引用 SUMIFS，8/8 命中参考答案缓存 | **采用** |

### 引擎固定方式

- 二进制：`.cache/tools/libreoffice/program/soffice.bin`，SHA-256 `98e923c72399aea4cfcdae9cb4b31a267cd0b9dd3282fb9017402f7590f1849a`。
- 版本串：`LibreOffice 25.8.7.3 30742500f2d3eb4366ac312fa33d3dcabdb3eba5`；`score` 记录里写入版本串与二进制哈希，版本不符即视为引擎漂移。
- profile：post-init 快照冻结在 `.cache/tools/lo-profile-frozen/registrymodifications.xcu`（SHA-256 `6d2a74871c6d7eeece48302d183d1c59e80e11837bd886512c5f548ca7bddc55`），把 `Calc/Formula/Load` 的 `OOXMLRecalcMode`/`ODFRecalcMode` 设为 `0`（Always recalculate）。引擎在**每次运行前**把快照恢复进活动 profile，再记录快照哈希——因为 LibreOffice 运行中会改写活动副本，活动文件的哈希不可作为指纹（2026-12-15 修复：早先记录里出现 4 个不同的 profile 哈希，均以快照哈希取代）。
- 平台事实（写进脚本注释，避免后来者重踩）：
  - `soffice.exe` 启动器缺 `api-ms-win-core-path-l1-1-0.dll`（本机 System32/SysWOW64 均无），`soffice.bin` 可运行；
  - `--convert-to pdf` 在 `%TEMP%` 不可写（`D:\temp`）时报 `SfxBaseModel::impl_store … Io Class:Write Code:16`，把 `TMP`/`TEMP` 指到仓库卷即恢复；xlsx/png 导出不受影响。

### 自证（这是"可靠"的证据，不是声明）

`recalc_engine.py selftest`：把参考答案 G4:G11 的 8 个 `<v>` 删掉再重算，8/8 全部恢复（135.43 / 419.28 / 388.76 / 342.41 / 294.9 / 285.34 / 118.94 / 0）。删除缓存是"重算一定发生过"的必要证据——保留缓存时无法区分"重算"与"回写原缓存"。

### 评分维度拆分

单例记录把一件事拆成五件，任何一件都不单独冒充总分：

| 字段 | 依据 | 用途 |
|---|---|---|
| `delivery` | 包可读、Sheet1 存在、Table13 元数据 | 交付是否成立 |
| `input` | 公式实际引用区（A1:B89、E4:F11）与冻结输入逐格比对 | 输入是否被改写 |
| `formula` | G4:G11 公式形态分类（结构化 / 等价绝对区域 / `[[#Headers]]` / 错函数 / 错范围 / 缺公式） | 公式语义是否成立 |
| `recalc.match_on_artifact` | 产物自身数据上重算 vs 参考答案 | 内容是否正确 |
| `recalc.match_on_frozen_input` | 把产物公式搬到冻结输入上重算 | 差异归因：公式错还是输入被改 |

### 判定规则（`verdict`）

- `pass_content`：8/8 一致 + 输入完整 + 公式形态可接受。
- `pass_content_with_input_side_effect`：8/8 一致，但目标区外有输入改写（逐格留证，交题目合同裁定）。
- `fail_input_rewrite`：产物自身数据上不一致，**但**公式搬到冻结输入上一致 → 数值差异来自输入被改写。
- `fail_formula`：公式形态不可接受（且重算值不符）。
- `values_ok_formula_needs_review`：数值对、公式不在接受集合内（含"只填数值无公式"）。
- `delivery_error`：包不可读（不记 0）。

### 为什么 `input` 只认数值差异

冻结输入把 E5:F11 存成 shared formula（依赖格 `t="shared"`、文本为空），多个产品把它们展开成显式公式、或直接写值。这些表示差异不改变数据。判"输入被改写"只看**数值**是否变化；公式/值的表示差异另列 `structural_differences`，不参与判定。

表头行（A1:B1，冻结文件里是 0/1 两个数字）同样不算数据：豆包把表头改写成 `Date/Amount`（与表格列名一致），不影响 SUMIFS，归 `<header_cell_differences>`。

## 二、交付格式口径

### 证据基础

- 全仓 880 份 OOXML（xlsx/docx/pptx）扫描：4 份 XML 不良构，全部为元宝产物，全部是 `docProps/custom.xml` 的未声明 `vt` 前缀。
- 4 份覆盖 3 道题（TheAgentCompany format-excel 两个批次、SpreadsheetBench 565-19、预实验 59196）、两个 KSO 构建（`1033-6.10.1.8197`、`2052-12.1.0.16729/16929`）。
- 同一批 `custom.xml` 里带 `KSOProductBuildVer` 与 `AIGC` 属性，`docProps/app.xml` 写 `Microsoft Excel Compatible / Openpyxl 3.1.5`。**推断**（非证实）：写入器在既有 custom.xml 里追加 KSO/AIGC 属性时没有补 `xmlns:vt`。
- LibreOffice 能正常打开并导出两份原件的内容（`orig.csv` 为完整表格）→ 缺陷不影响真实应用读取，只影响严格 XML 解析器。

### 规则（产品中立、可执行）

两级，缺一不可：

1. **原件状态**（默认、不改）：任何产物只要严格解析失败即 `blocked_delivery_defect`，不记 0、不出内容分。这条对任何产品一致，不需要逐案讨论。
2. **规范化内容分**（可选、批级）：用 `normalize_ooxml_namespace.py` 生成规范化副本后再评分，结果单列为 `normalized_copy_diagnostic`。启用条件：
   - 该批**全部**产物都走同一脚本（不论产品是否有缺陷），否则不得用于横向比较；
   - 规范化器必须 fail-closed：只碰 `docProps/*.xml`，只插入白名单内的标准 OOXML 命名空间声明，其余成员逐字节一致，已良构或其它 part 损坏一律拒绝；
   - 原件与副本同时入档，报告里两个字段并列，禁止用副本覆盖原件状态。

### 为什么这样算公平

- 缺陷归属于产品交付边界（`product_overall`），不是评分器错误：文件确实不满足 OOXML 命名空间良构要求，两个独立严格解析器都拒绝。
- 但"缺陷是否应抹掉内容分"不是产品能力问题，而是评分合同问题；把它写成一条**对所有产物机械适用**的规则，就不会出现"只救某一款产品"的偏差。
- 反向验证：规范化器在 4 份真实文件上只改 1 个成员；在 6 个合成负例上全部拒绝（工作表前缀损坏、custom.xml 截断、已良构、未知前缀、容器损坏）。它无法用来掩盖内容问题——参考分 3/4 与 4/4 是内容差异，不是修复差异。

## 三、风险

- LibreOffice 与 Excel 在极少数函数/浮点边界可能不同。本批用参考答案缓存做了交叉校验（3 实例 × 8 格全命中），但**不是**对全部函数类的等价声明；`limits` 里写明。
- 规范化降低"交付不合格"的代价，可能弱化对产品导出质量的督促。缓解：原件状态永远保留并显示为交付缺陷，规范化分只作诊断/批级比较。
