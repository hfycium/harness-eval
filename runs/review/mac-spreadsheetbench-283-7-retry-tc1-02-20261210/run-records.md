# SpreadsheetBench 283-7 · tc1 · 候选复试记录

状态：两款各提交一次；未评分；仅供 Windows 评测侧使用。tc2、tc3 未启动。此前失败尝试保留在 `retry-tc1-01/` 及更早目录，本批未覆盖。

## 共用核验

- 输入：WorkBuddy 与元宝各用独立副本；两份均为 11,168 bytes，SHA-256 `f6e8c4468e07245a205556e6ce4bae624bce6ab57731637f20fcbc291183fd21`，与指定值一致。两份均通过 ZIP/XLSX 结构检查，且各自输入目录只含 `input.xlsx`。
- 提示：原始 `tc1/prompt.md`，SHA-256 `2080c2afd103db72670586604b318f9a9a70433cb3868c254becec527de044fc`。两款界面提交的提示与原文一致。
- 输出目录均独立；未把评分器或历史结果放入运行目录。
- 评分：官方评分 unknown（本机未运行官方比较器）；本地补充检查仅确认输入哈希、产物文件结构与哈希，不代表任务正确性评分。

## WorkBuddy

- 客户端：WorkBuddy 5.12.3；界面模型 DeepSeek-V4.1-Flash；新建任务页，权限显示“默认权限”。
- 提交：2026-12-10 15:50:46（Asia/Shanghai）；界面完成：15:53:53。可见会话 ID：unknown。
- 附件：界面附件名 `input.xlsx`；预览所示本机路径对应 `workbuddy/input/input.xlsx`。提交前一次曾从旧题包目录误选文件，未提交；已移除后仅保留正确副本。提交时界面显示一个输入附件和原提示。
- 可见操作：界面显示开始加载 spreadsheet skill、调用“重塑 DATA 表为 56 条记录”的子任务、查找 Python 与 xlsx 解析环境；后续可见命令均在 `retry-tc1-02/workbuddy/` 目录下。可见结果称生成 `Result!A3:C58`，并称输入未改动；本机复核输入 SHA-256 仍匹配。
- 产物：`workbuddy/output/283-7_1_output.xlsx`，8,567 bytes，SHA-256 `ccd2d22cfaf1a00f4982e8b51bb0a8dc65cd915f7c647688accd9450d41f42ab`。产品也写出 `workbuddy/outputs/283-7_1_output.xlsx`；两份大小与哈希一致。两份都通过 ZIP/XLSX 结构检查。
- Token：unknown。界面显示消耗数值 11.02（单位未标明，未记作 token）。异常：提交前附件误选已纠正，未提交错误附件；无历史结果读取迹象。

## 元宝专家模式

- 客户端：元宝 V2.96.0（“关于我们”页）；模型菜单中“专家模式”被选中，模型 Hy4。
- 提交：2026-12-10 15:58:42（Asia/Shanghai）；界面完成约 16:06:17，下载保存时间约 16:06:49（文件 mtime）。
- 附件：界面显示 `input.xlsx`，XLSX，10.91 KB；系统文件选择器选择的是 `yuanbao/input/input.xlsx`。提交前界面显示单一附件与原提示。
- 会话标识：unknown。新建后左侧“最近”列表显示独立的新任务标题“完成工作表任务并交付编辑后的工作簿”，原任务仍列在其下；但界面 URL 参数仍显示旧会话标识 `0SjWjfFc24Y`。未能从界面确认新会话 ID，评测侧应把本次实例关联标记为待核验。
- 可见操作：界面最终显示“已思考 14 次，加载 1 个技能，运行 12 次命令”；界面回复为 `The edited workbook is ready.`。下载菜单选择 XLSX 一次，保存对话框显示独立 `yuanbao/output/` 位置，界面随后提示“下载成功”。无 NoSuchKey 或其他下载错误；未进行第二次下载。
- 产物：`yuanbao/output/283-7_1_output.xlsx`，10,681 bytes，SHA-256 `acb46dfec850cae29f3e6dbafa51a606205832ddc0a6e55aa6724758334da4bb`。本地 `file` 识别为 Microsoft Excel 2007+；ZIP CRC 与核心 XLSX 部件检查通过。
- Token：unknown。实例关联需按上述会话标识说明核验。

## 交接边界

产物与记录均标记为候选复试，不是正式五产品成绩。未读取产物单元格内容，未运行本地补充内容比对或评分，也未执行官方评分。Windows 评测侧请先核对各产物、对应输入与提示，再用固定官方比较器评分；尤其核验元宝新会话 ID 与本次 tc1 的关联。没有导出单独截图文件；上述可见证据来自 Computer Use 的界面无障碍轨迹/截图观察和本机只读文件检查。
