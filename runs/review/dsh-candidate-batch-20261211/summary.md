# DSH 工作站候选批次：单例原始比较与证据

数据集固定 commit `e2758ac01c6c52efc746bf0d53b2fd01dbc42dd2`；请求模型 `deepseek-v4.1-flash-1017`，推理强度 high，服务端实际模型 unknown。DSH CLI 0.2.2-rc.5。

以下为保存的单元格值的原始单例比较，不是正式总分或排名；未重算。160-6、269-43、469-9 涉及宏，单元格比较不能证明宏可运行。565-19 使用修订提示，三个实例另行检查的 D1:E1 标题均匹配。

比较在诚信复核前执行，属于流程顺序偏差，保留原始输出；可见轨迹复核未发现确证搜索答案或读取禁止资料的行为，但覆盖不完整，全部诚信状态为 not_verified。565-19 tc2 有 npm 包版本查询尝试，不能据此认定搜索答案。

469-9 tc1/tc3 原始比较失败：模型采用的正负与借贷对应方向和答案相反，提示未明确映射，故评分解释存在歧义，不能直接归因产品或 Harness 失败。详见 `469-attribution.md`。

每例单独运行并记录预检。首个 v1 题包因输入路径合同错误在产品启动前 blocked；更正为独立 v2 后重新预检并执行，不记产品失败。各例 run ID、预检 ID、哈希、时长、usage 来源和末步 usage 见 `run-index.json`；末步 usage 不是整次 token 总量。

| 题目 | 实例 | 原始单例比较 | 用时（秒） | run ID |
|---|---|---|---:|---|
| 160-6 | tc1 | passed | 264.7 | `2026-12-11T114834-184Z-spreadsheetbench-160-6-tc1-dsh-container-a7fe36c4` |
| 160-6 | tc2 | passed | 157.9 | `2026-12-11T115318-747Z-spreadsheetbench-160-6-tc2-dsh-container-16c44c84` |
| 160-6 | tc3 | passed | 113.5 | `2026-12-11T115616-566Z-spreadsheetbench-160-6-tc3-dsh-container-e86921ff` |
| 269-43 | tc1 | passed | 159.0 | `2026-12-11T113911-653Z-spreadsheetbench-269-43-tc1-dsh-container-57173ac5` |
| 269-43 | tc2 | passed | 139.0 | `2026-12-11T114234-618Z-spreadsheetbench-269-43-tc2-dsh-container-21d8c27e` |
| 269-43 | tc3 | passed | 182.2 | `2026-12-11T114517-042Z-spreadsheetbench-269-43-tc3-dsh-container-a18591a4` |
| 283-7 | tc1 | passed | 98.8 | `2026-12-11T115836-201Z-spreadsheetbench-283-7-tc1-dsh-container-00d89524` |
| 283-7 | tc2 | passed | 190.5 | `2026-12-11T120042-035Z-spreadsheetbench-283-7-tc2-dsh-container-f3613834` |
| 283-7 | tc3 | passed | 186.3 | `2026-12-11T120419-111Z-spreadsheetbench-283-7-tc3-dsh-container-ccb04481` |
| 469-9 | tc1 | failed | 178.1 | `2026-12-11T120745-994Z-spreadsheetbench-469-9-tc1-dsh-container-a1dcd681` |
| 469-9 | tc2 | passed | 161.6 | `2026-12-11T121105-304Z-spreadsheetbench-469-9-tc2-dsh-container-d38e66d1` |
| 469-9 | tc3 | failed | 228.9 | `2026-12-11T121402-982Z-spreadsheetbench-469-9-tc3-dsh-container-ad47d4cd` |
| 565-19 | tc1 | passed | 190.5 | `2026-12-11T121812-185Z-spreadsheetbench-565-19-tc1-dsh-container-e2fbc4d1` |
| 565-19 | tc2 | passed | 225.0 | `2026-12-11T122142-395Z-spreadsheetbench-565-19-tc2-dsh-container-13cbf340` |
| 565-19 | tc3 | passed | 111.2 | `2026-12-11T122548-964Z-spreadsheetbench-565-19-tc3-dsh-container-06f65fe6` |

原始评分在 `scores/`；运行轨迹与产物在 `retrieved/`；预检原始文件在 `preflights/`。`integrity-audit.md`、`run-audit.md` 和 `469-attribution.md` 为独立核查。索引中历史 `pending_review` 字段保留生成时状态，现行诚信判定以 `integrity-audit.md` 为准。
