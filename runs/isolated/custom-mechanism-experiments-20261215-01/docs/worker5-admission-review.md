# Worker5 题目准入检查表映射（S0–S3；S4 尚未做）

依据 `docs/research/research-methodology/templates/admission-checklist.md`。模板实际含 28 个编号条目（A1–G4），虽 Worker 任务描述称“25 项”，本包不删减模板条目。以下状态仅表示设计/本地准备/非模型校准证据；不代表产品运行获准。

| 类别 | 逐项要求 | 本轮状态 | 证据 / 限制 |
|---|---|---|---|
| A1–A4 | 预注册机制分叉；不是已知饱和题；过程指标；同族依赖 | 通过（设计态） | `experiment-designs.md`；官方 E6/E8 等同族不作独立样本；无产品结果 |
| B1–B4 | 正常对照；注入可触发；未触发处理；随机次序 | 本地触发通过；产品条件待 S4；随机方案已固定 seed | `calibration-results.json` 有 8 次 loopback 注入；缺关键账本的 fault condition 被标 blocked/unknown；见 `randomization-plan.json`；未做产品预检 |
| C1–C4 | 正/关键错/空跑/缺证据；冻结 scorer；unknown；judge 盲审 | C1/C3 通过；C2 由根 `manifest.json`/`SHA256SUMS.txt` 固定；C4 N/A | 确定性 JSON scorer，无 rubric/LLM judge，不需盲审；48 个校准向量覆盖 scorer exception、malformed product output、合理替代、交付丢失和无注入账本 |
| D1–D4 | 证据在目标入口可得；采集清单；答案隔离；Runner/collector revision | 本地服务证据通过；五产品未知；其余设计通过 | S4 需目标机现场验证真实可见字段；评测侧代码未进入 staging allowlist |
| E1–E4 | 输入/题面/产物合同 hash；环境快照；网络声明；每 run 独立会话和目录 | 本地题包/环境 hash 完成；产品会话隔离待 S4 | Node 版本/OS 记录入 manifest；loopback-only 控制端，不访问外网；实际 GUI/CLI workspace 权限未核 |
| F1–F4 | 最早偏差、层级假设、六形态处置、竞争解释补测 | 通过（预案） | `experiment-designs.md`、每题 `scoring-contract.md` 和 operator card |
| G1–G4 | 阶段不得跳；结果用途；allowlist；升级条件 | S0–S3 可进 S4 准备；S4/S5/S7 未通过；不执行 | `work-items/*.json`；本地 proposed allowlist `run-allowlist-proposal.json` 全部 disabled；正式批准 false |

**准入决定：** 四项均为“题包+本地 scorer 校准完成，待执行端预检”，不是 S4 通过。只有补齐具体产品/设备、工具入口与真实模型配置证据，并经主对话授权，才可做 S5 非计分试跑。若 GUI 不能真实访问受控工具，CE-TOOLFAIL-001/004/VERIFY-001 对该入口维持 blocked；CE-STATE-001 也须验证同会话和逐轮证据后再定。
