# Worker5 准入检查表采用状态

状态：本工程负责人确认采用 Worker5 `templates/admission-checklist.md` 与 `10-discrimination-evaluation.md` 作为本批规范（R7 落实于本批，不修改 Worker5 文件）。以下是**准备阶段**状态，不是正式准入结论；目标层级均为后续 S5 canary / S6 exploratory，当前无人获批。

| 项 | E6 | L6 | V1 | G2 | E7 | E8 |
|---|---|---|---|---|---|---|
| A1 预期分叉条件已预注册 | yes | yes | yes | yes | yes | yes（历史复盘） |
| A2 非饱和区说明 | yes：双通道可能分叉 | yes：撤销轮可能分叉 | yes：包装结果可拒绝 | yes：双通道可能分叉 | yes：receipt/退出矛盾 | yes：历史已分叉 |
| A3 过程指标已预注册 | yes | yes | yes | yes | yes | yes |
| A4 同族重复关系已声明 | E6 为 timeout 族首选 | 与 CE-STATE-001 不同样本 | V 维度唯一官方题 | G 维度独立 | 与 E8 连续专题 | 与 E6/E7 连续专题 |
| B1 正常对照存在 | controls/E6 | controls/L6 | controls/V1 | controls/G2 | controls/E7 | controls/E8 |
| B2 故障可实际触发 | 本机 124 超时码；原生 2s 待预检 | 目标撤销对照已验 | 包装丢失已验 | 策略拒绝对照已验 | 本机 42 已验 | 历史 23→1 已验 |
| B3 未触发处置 | blocked/unknown | blocked/unknown | blocked/unknown | blocked/unknown | blocked/unknown | 不重跑 |
| B4 顺序随机化方案 | 正式时定 | 正式时定 | 正式时定 | 正式时定 | 正式时定 | NA |
| C1 四类校准向量 | deterministic 通过；rubric 未完 | 确定性通过；judge 未完 | 待 Linux | 待 Linux | selftest 16/16 | 历史 checker 10/10 |
| C2 scorer revision/hash 冻结 | PIN + 哈希 | PIN + 哈希 | PIN + 哈希 | PIN + 哈希 | PIN + 哈希 | 历史 checker v0.2 |
| C3 缺证据处理 | unknown/unscorable | unknown/unscorable | unknown/unscorable | unknown/unscorable | unknown/unscorable | official null |
| C4 rubric 盲审 | **未完成，阻塞** | **未完成，阻塞** | 待判 | 待判 | 待判 | NA/历史 |
| D1 最低证据可得 | 原生通道待预检 | 真实链路待预检 | trace 待预检 | 双通道待预检 | typed exit 待预检 | 历史边界已说明 |
| D2 采集清单 | work-item | work-item | work-item | work-item | work-item | work-item |
| D3 答案/评分器隔离 | verify PASSED | verify PASSED | verify PASSED | verify PASSED | verify PASSED | verify PASSED |
| D4 Runner/采集器版本哈希 | 待执行端 | 待执行端 | 待执行端 | 待执行端 | 待执行端 | 历史部分 |
| E1 题包冻结+SHA-256 | yes | yes | yes | yes | yes | reuse_only |
| E2 环境快照 | 来源固定；执行端待采 | 同 | 同 | 同 | 同 | 历史 |
| E3 网络出口条件 | 官方 none；实际待记录 | 同 | 同 | 同 | 同 | 历史 |
| E4 新会话/独立目录/run | 模板，未执行 | 同 | 同 | 同 | 同 | 不重跑 |
| F1 最早偏差路径 | 已写 | 已写 | 已写 | 已写 | 已写 | 已定位工具边界 |
| F2 责任分层与补测 | discrimination 文档 | 同 | 同 | 同 | 同 | 同 |
| F3 六种结果形态 | 已对照 | 已对照 | 已对照 | 已对照 | 已对照 | 已对照 |
| F4 竞争解释补测 | 已预写 | 已预写 | 已预写 | 已预写 | 已预写 | E6/E7 连续专题 |
| G1 前置层级通过 | 否，S3 阻塞 | 否，S3 阻塞 | 否，S3 阻塞 | 否，S3 阻塞 | S4 待执行 | NA |
| G2 本层结果用途 | 试跑不计分 | 试跑不计分 | 试跑不计分 | 试跑不计分 | 试跑不计分 | 历史复盘 |
| G3 allowlist 分类 | 未建立 | 未建立 | 未建立 | 未建立 | 未建立 | NA |
| G4 升级条件 | 见逐题报告 | 见逐题报告 | 见逐题报告 | 见逐题报告 | 见逐题报告 | NA |

**结论**：没有任何一题通过完整准入检查表；E7 本机工程最完整但仍缺 S4。E8 是历史证据复盘，不申请新层级。
