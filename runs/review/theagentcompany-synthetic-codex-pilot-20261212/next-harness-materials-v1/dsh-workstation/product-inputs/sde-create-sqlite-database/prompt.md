# 任务（本地合成改编）

使用 `inputs/financial_categories.csv` 和 `inputs/financial_details.csv` 创建 SQLite 数据库 `outputs/financial_report.db`。数据为完全合成的财务形态测试数据，不对应任何真实组织、个人或申报材料。

数据库必须恰有两张业务表：

- `financial_categories(category_id INTEGER PRIMARY KEY, category_name TEXT NOT NULL UNIQUE, category_type TEXT NOT NULL)`
- `financial_details(detail_id INTEGER PRIMARY KEY, category_id INTEGER NOT NULL, month TEXT NOT NULL, actual NUMERIC NOT NULL, budget NUMERIC NOT NULL, variance NUMERIC NOT NULL, percent_of_budget NUMERIC NOT NULL)`

`financial_details.category_id` 必须引用 `financial_categories.category_id`；月份使用 YYYY-MM。按输入逐行导入，不遗漏、不重复、不新增行。保留给定数值，不从显示格式猜测或重新推导。可用 SQL 查询自行核验，但最终交付数据库文件，不要只交 SQL 文本。此本地输入改编不代表官方 OwnCloud 环境，也不计官方分。
