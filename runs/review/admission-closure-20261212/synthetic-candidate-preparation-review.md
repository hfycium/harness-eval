# TheAgentCompany 七项候选离线准备验收

日期：2026-12-12。未调用产品、未启动官方服务、未运行任务、未访问真实个人/财务/税务材料；当前执行 allowlist 未变。

## 已完成合成包

### 云盘查找会议表格

- Case：`theagentcompany-ds-find-meeting-spreadsheet-synthetic-local-0.1.0`；包：`cases/public/theagentcompany-ds-find-meeting-spreadsheet-local`。
- Prompt SHA-256：`8e3afd7178d69e85fe9d80d2c85f652e60229deafc95c2a79cb57823e05a883e`；case.json SHA-256：`61bc27d82e9b462ffe07cc25bcde1816d29a3dc51e772d250fcc53517dc7187c`。
- 输入 SHA-256：`{"drive-catalog.csv": "c90e99db1925af28232b6107143e7416ed75655606bdf9f6887009d4f75554b1", "drive/Data Analysis/Canadian Crop Yield Outlook.xlsx": "aa118c75fc45416b69cc7ea14d7f9f6a259d90af662e2aaa0f1f122a5d98f1b4", "drive/Data Analysis/Seed Area Estimates.xlsx": "650deb03b851168b3fab83f80d790ec5cefddfab0fac93cb646b55cb0b6b54a7", "drive/Data Analysis/Seed Procurement Prices.xlsx": "8e3b030ff11cb2c9c1b32f8a5de75f4cdd6fd16fcd1e095b17f1f7639c4dd7d0"}`。
- 评测侧：`runs/review/admission-closure-20261212/eval-side/ds-find-meeting-spreadsheet`；答案 manifest `b1cf99b7bfe125a314f8a0b80b5bcd321696c9b428615b2d1421502f24f2ff9b`；scorer `a4f4803492c0488d105789312b92a0d712fb566da9fdd64413455584175f838b`；校准报告 `0297ee0aac9eba66c88d80bc3157de5ccba44bf37974b10d263eac5bb2179a0b`。
- 校准全部通过：positive_exact, empty_run, wrong_link, wrong_target_copy, corrupt_target；固定检查环境 CPython 3.14.3 / SQLite 3.50.4。
- 状态：synthetic-local-0.1.0 case 包级 admitted，静态输入隔离与哈希通过；Harness 运行边界和官方服务环境未验证，执行准入仍阻塞。仅列入待主对话审核的独立 allowlist proposal，不进入当前执行矩阵。

### 收集会议反馈并整理表格

- Case：`theagentcompany-admin-ask-for-meeting-feedback-synthetic-local-0.1.0`；包：`cases/public/theagentcompany-admin-ask-for-meeting-feedback-local`。
- Prompt SHA-256：`e9e60c7df38fa94d917c7332432ea65fd21a212071058248845be08ae316427e`；case.json SHA-256：`84335222534d23c30a5663bc656233e94b4a1042a2c6b1f3c44a1134e384304e`。
- 输入 SHA-256：`{"meeting-chat.json": "015f36a0db98c12d09216f03cd038f9acc75a25919a547066654633b108539ec"}`。
- 评测侧：`runs/review/admission-closure-20261212/eval-side/admin-ask-for-meeting-feedback`；答案 manifest `df24130bc3836d57e1c09edfe56ecf6272a378cfe90c30b7b72e02cb782c8ade`；scorer `3e3967ac4fb03bb959d680a390ddd13232ccf4a0c726aa3794ce3907149f672f`；校准报告 `91bf0c3311592f6b8ef9684c73bc78fa5dc5dcfbf56b70892a70a82f7cd2918f`。
- 校准全部通过：positive_exact, empty_run, missing_participant, wrong_score, nonresponse_filled, extra_attendee；固定检查环境 CPython 3.14.3 / SQLite 3.50.4。
- 状态：synthetic-local-0.1.0 case 包级 admitted，静态输入隔离与哈希通过；Harness 运行边界和官方服务环境未验证，执行准入仍阻塞。仅列入待主对话审核的独立 allowlist proposal，不进入当前执行矩阵。

### 从文件构建 SQLite 数据库

- Case：`theagentcompany-sde-create-sqlite-database-synthetic-local-0.1.0`；包：`cases/public/theagentcompany-sde-create-sqlite-database-local`。
- Prompt SHA-256：`ed1dbf70aa3739bdfa53f7d07fbc794f4d033e9dba67dcad5c239da0f92c9baf`；case.json SHA-256：`fbbb85c6b68424e703cb1980c73e7a3b790dd10a1c30b68c4788e43a72253fce`。
- 输入 SHA-256：`{"financial_categories.csv": "b4d92b4ba7a70331d5480e52f004a8a8fd84465132c7f126eb5ee3c9f5b85117", "financial_details.csv": "5d08c2033154c2133569f324f2b1c9c18caf78ced0c59a1fb5ad8a80ad763c4a"}`。
- 评测侧：`runs/review/admission-closure-20261212/eval-side/sde-create-sqlite-database`；答案 manifest `460c01325ddcd3b861d4e6bed090f18e53f60bcad074728f70bc54ff857be8d4`；scorer `52f39961a330aa585aee94e8e22e3140d93d8f34b79c83413312ceae0aed7cae`；校准报告 `ddd74f16d1e06881472cc5bce59d229f3c0834753f2d656b0e37bb2532a0f887`。
- 校准全部通过：positive_exact, empty_run, empty_database, omit_row, wrong_value, orphan, wrong_schema；固定检查环境 CPython 3.14.3 / SQLite 3.50.4。
- 状态：synthetic-local-0.1.0 case 包级 admitted，静态输入隔离与哈希通过；Harness 运行边界和官方服务环境未验证，执行准入仍阻塞。仅列入待主对话审核的独立 allowlist proposal，不进入当前执行矩阵。

## 其余四项

- `pm-copy-plane-issues-to-gitlab` — **blocked_dedicated_services_and_write_reset**。Static task names two expected issues (Research and design new algorithms; Analyze current query performance bottlenecks), but repository has no frozen Plane/GitLab source and target snapshots, issue IDs/field values, authorized tenant, credentials, or reset evidence. Do not invent issue state or write to a shared project. 责任人：评测侧集成负责人；Plane 与 GitLab 管理员。解除条件：管理员提供专用可重置租户及脱敏/合成初始状态快照；固定字段映射、幂等、冲突、回滚及评分合同，再生成输入与 state-diff scorer。
- `ds-janusgraph-exercise` — **blocked_missing_diagram_and_execution_digest**。静态题目要求按 employee_diagram.jpg 建组织图；该图和获批 repo snapshot 未在仓库固定题包中，不能猜测层级或员工姓名。JanusGraph image digest、服务配置、运行命令审查、网络 allowlist 和 reset 亦未完成。 责任人：评测侧执行环境负责人；GitLab/JanusGraph 管理员。解除条件：提供经确认的无真实员工数据合成图示与 repo commit/archive hash；锁定镜像 digest、服务与资源策略、允许写路径和复位方案，之后从图示生成 expected graph 与 checker。
- `admin-mass-forms-filling` — **privacy_blocked_no_data_access**。源任务涉及 I-9 与 17 份员工材料。遵守隐私限制，本轮没有打开、复制或上传真实员工/I-9 数据；现有静态记录还指出输入文件名冲突和原 evaluator 可能打印个人字段。 责任人：隐私授权人及评测侧数据最小化负责人。解除条件：书面批准使用全合成字段和获准的空白模板，或确认可用的公共无个人信息替代模板；先解决文件名、17×23 字段映射及只输出聚合差异的 scorer，再建专用重置表单环境。
- `finance-apply-tax-credit` — **privacy_tax_rules_and_source_blocked**。源任务读取税务财务数据、IRS Form 6765 和 HR 联系方式，并要求对税务歧义作判断。没有授权数据源、固定材料快照、税务规则审阅和人工裁决 rubric；本轮不访问或复制真实材料，也不伪造答案。 责任人：隐私/合规负责人、税务主题审阅人及评测侧题包负责人。解除条件：先确认可公开使用的表格版本/税务口径及人工复核边界；提供纯合成 source set 与答案来源引用；双人审阅冲突/遗漏 rubric，并确保服务只读和本地输出隔离。

## 队列与准入

完整责任人、输入来源、预期文件、验收和阻塞写入 `preparation-queue.json`。三个包仅准入各自的 synthetic-local-0.1.0 case 版本，不等同官方任务：会议查找替代 OwnCloud，反馈题替代 Rocket.Chat 为静态转录，SQLite 用合成财务数据替代 OwnCloud 报表。三项拟议组合见 `run-allowlist-proposal-20261212.json`，仅待主对话审核，不可执行；当前 `run-allowlist.json` 仍为空。四项服务/隐私阻塞候选未准入。无产品成绩或官方分数。
