# 任务：按来源表制作格式副本

输入工作簿：`inputs/respondent_counts.xlsx`。

以其中的 `unformatted` 工作表为来源，新建一张名为 `formatted` 的工作表，内容与来源表一致，然后按下面的要求修改：

1. 把表头单元格的底色改为 skyblue（`#87CEEB`）。
2. 让所有单元格的值在其单元格内水平居中。

只修改 `formatted` 工作表，不要改动 `unformatted` 工作表。

完成后把工作簿保存为 `outputs/respondent_counts.xlsx`（不要覆盖输入文件），并说明产物路径。

---

本地改编说明（不属于原题内容）：

- 原题从 OwnCloud 下载 `Documents/Data Analysis/respondent_counts.xlsx`、完成后保存回 OwnCloud；本地改用 `inputs/` 读入、`outputs/` 交回，其余任务要求不变。
- "表头单元格"沿用原题措辞，不给坐标：需要从工作簿版式判断哪些单元格属于表头。
