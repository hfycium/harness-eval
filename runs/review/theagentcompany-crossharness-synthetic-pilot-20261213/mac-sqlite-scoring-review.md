# Mac SQLite 首轮回收与评分核对

题包：`theagentcompany-sde-create-sqlite-database-synthetic-local-0.1.0`。本地合成改编，不是 TheAgentCompany 官方成绩。冻结 prompt 与两份 CSV 的 hash 与包清单匹配；Mac 侧每例新会话、附件记录与产物经回传清单校验。回传目录 `mac-return-v3/` 的 17 项 SHA-256 均匹配。

| 产品 | local run / session | 原产物 SHA-256 | 固定 scorer 0.1.0 | 可见条件与时间 |
|---|---|---|---:|---|
| WorkBuddy | `workbuddy-20261213-134053` / 客户端未提供 session ID | `10634e8a7b62c6c3e0d07d7f3747d106360706e76e12a81348b8514647736765` | 12/12 | App 5.12.3；DeepSeek-V4.1-Flash，未见强度选择；13:50:46–13:52:07 +08；UI 1m19s |
| 豆包工作 | `doubao-work-20261213-134053` / `38460099611936770` | `4079f4a053c9bd0f3f79beed60037f625dd69baba44d785a30d254f11a5cdd06` | 12/12 | DeepSeek V4.1 Flash / 高；本地电脑、按需确认；14:01:54–14:02:36 +08，约42s；App版本未记录 |
| 元宝专家模式 | `yuanbao-20261213-134053` / `0SmdzW07yR4` | `47edd655457bbaa65f7f85daae94b26c262a9def2ec1b65794d9570861813a27` | 12/12 | 专家模式 Hy4；14:07:28–14:09:58 +08，约2m30s；界面未给单独耗时 |

三份评分 JSON 在 `mac-return-v3/scores/<product>/score-local-candidate.json`，均调用冻结 scorer hash `52f39961a330aa585aee94e8e22e3140d93d8f34b79c83413312ceae0aed7cae`，官方分均为 null。数据库类型、内容、外键、约束、完整性和查询均通过。WorkBuddy/豆包还各回收一份产品生成构建脚本；它们不是任务要求的额外交付物，也未改变数据库分数。

对比边界：Codex 既有候选与 DSH 两批候选 SQLite 也均为本地 12/12，已分别保留原记录及运行链接。Mac 与 CLI/container 的入口、可见模型信息、隔离条件、时间测量来源和轨迹覆盖不同；不能据单次分数或 UI 时长排稳定能力、速度或资源消耗名次。三次 Mac 会话的会话级文件/命令/网络边界未被独立证明；本次回传材料没有观察到具体越界读取，但完整产品工具/网络轨迹不可见，所以 integrity 为 `not_verified`，不写成“证明无违规”。网络状态、token 未记录。

旧 Mac v3a 的九项预检阻塞是历史尝试，未提交、无产物；本次是修订准入后的三个新会话。Codex/DSH 旧 run 未重跑，历史分数未覆盖。

## 独立盲审补充

独立复核者仅检查冻结题包/评分规则、原始运行、产物与评分 JSON，没有读取本汇总结论。复核确认三份产物 SHA、prompt/input、答案清单及 scorer hash 与记录一致；已保存的评分 JSON 分项支持 WorkBuddy 12/12、豆包 12/12、元宝 12/12。复核者所在环境无法再次调用 SQLite 查询或重跑 scorer，因此这是对现存评分证据和哈希绑定的复核，不是第二次评分执行。

复核发现 DSH 汇总记录写“无候选提交”，但同一批的逐例 run 记录、产物与三份评分 JSON 均记录了已完成运行。面板保留逐例评分，同时把该汇总/逐例记录矛盾列为待核；未改写归档，也未据此扩展模型请求来源或隔离结论。
