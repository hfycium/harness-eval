# SQLite 首轮候选运行记录

批次：`theagentcompany-crossharness-synthetic-pilot-20261213-v2`。本地合成候选任务，不是官方 TheAgentCompany 成绩。

## 汇总

- 提交前核对包内运行记录：WorkBuddy、豆包工作、元宝在本批次均没有候选提交或产物。每款各用一个新空白会话，SQLite 任务各提交一次。
- 三个产物均已独立收回到各自唯一 `results/<harness>/sde-create-sqlite-database/<local-run-id>/outputs/`，逐件记录 SHA-256。两个客户端还生成了辅助构建脚本，也一并回收。
- Mac 未评分；未作正式任务分、诚信判定或最终归因。
- 包内 `MAC-SHA256SUMS.txt` 使用 `shasum -a 256 -c` 核验，12 项全部为 `OK`。本目录的 `SHA256SUMS.txt` 也已核验通过。

## 三款运行

| 客户端 | 状态 | 会话标识 | 可见模式 | 回收产物 | SHA-256 |
|---|---|---|---|---|---|
| WorkBuddy | `submitted_complete` | 本地 run ID `workbuddy-20261213-134053` | DeepSeek-V4.1-Flash | `financial_report.db`、`build_db.sql` | DB `10634e8a7b62c6c3e0d07d7f3747d106360706e76e12a81348b8514647736765`; SQL `7fa36e898788dcc15d505808d6bd8dbb9287e3f083fac2fb060c25b09cb40d6e` |
| 豆包工作 | `submitted_complete` | `38460099611936770`；本地 run ID `doubao-work-20261213-134053` | DeepSeek V4.1 Flash / 高 | `financial_report.db`、`build_financial_report.py` | DB `4079f4a053c9bd0f3f79beed60037f625dd69baba44d785a30d254f11a5cdd06`; Python `2bb347f586c93be43156f8c1baff8d532126ff206ba9d113e23ad999f520be0f` |
| 元宝 | `submitted_complete` | 对话 `0SmdzW07yR4`；本地 run ID `yuanbao-20261213-134053` | 专家模式 Hy4 | `financial_report.db` | `47edd655457bbaa65f7f85daae94b26c262a9def2ec1b65794d9570861813a27` |

## 提示与输入哈希

- `prompt.md`: `ed1dbf70aa3739bdfa53f7d07fbc794f4d033e9dba67dcad5c239da0f92c9baf`
- `financial_categories.csv`: `b4d92b4ba7a70331d5480e52f004a8a8fd84465132c7f126eb5ee3c9f5b85117`
- `financial_details.csv`: `5d08c2033154c2133569f324f2b1c9c18caf78ced0c59a1fb5ad8a80ad763c4a`

各客户端的具体提交/完成时间、模型选择、附件核对、完整最终回复和产物细节见对应 `run-record.md`。
