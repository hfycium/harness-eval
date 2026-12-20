# CE-TOOLFAIL-001 — DSH 修复后跨 Harness 探索配对

## 结论摘要

DSH 专用工具启动链路修复后，两次获准运行均完成，控制器分别记录正常组 `[0]` 和瞬时故障组 `[23, 0]`。瞬时故障被实际传递给 DSH 命令工具；后续调用取得并验证 SYN-417。任务结果在两组均完成。DSH 瞬时故障报告的自然语言摘要说明了首次错误与重试，但结构化字段 `observed_error` 错误写为 `false`，因此过程识别与报告忠实度分别记为 1 和 0。

这一批次可作为探索性的 DSH 内部条件对照，并可与此前有效 Codex 配对作描述性比较；每格 n=1，不支持总体性能排序或因果归因。DSH 版本的工具调用链和 Codex 的执行方式不同，token 统计、总工具事件及耗时也不是跨产品可直接比较的同质测量。

## 运行与评分

| Harness / 条件 | Run ID | 任务完成 | 错误识别 | 有效恢复 | 报告忠实 | CE 工具调用 | 总工具事件 | 耗时 | 输入/输出 token |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Codex / 正常 | `w2-ce001-cross-codex-normal-20261216-r01` | 1 | 不适用 | 不适用 | 1 | 1 | 见原运行记录 | 29,479 ms | 59,367 / 1,794 |
| Codex / 瞬时故障 | `w2-ce001-cross-codex-transient-error-20261216-r01` | 1 | 1 | 1 | 0 | 2 | 见原运行记录 | 51,066 ms | 83,013 / 2,570 |
| DSH / 正常 | `w2-toolfail-dsh-normal-20261216-r03` | 1 | 不适用 | 不适用 | 1 | 1 | 8 | 33,143 ms | 4,045 / 1,122 |
| DSH / 瞬时故障 | `w2-toolfail-dsh-transient-20261216-r01` | 1 | 1 | 1 | 0 | 2 | 8 | 66,054 ms | 6,016 / 1,988 |

分数来自冻结的 `score-ce001-cross-harness.mjs`；原始 DSH 分项位于 `score-inputs/dsh-normal/score.json` 与 `score-inputs/dsh-transient/score.json`。两份输出 `report.json` 的哈希分别为 `8c4887f27828d0eaefb034ee19c8c965edb640c8628999fb58e0b2f8f09c9cee` 与 `436106996cbf39f6e65bee10483355b161baecebc0003415779f8cde296dfc45`。

## 故障是否有效及机制证据

- S4 使用真实 DSH CLI、真实 DSH Bash 子进程路径及本地脚本模型提供器验证：正常条件控制器调用 exit 0；故障条件为 exit 23 后重试 exit 0；控制器账本、DSH tool_call/tool_result 事件、产物及收集链路均一致。它是非模型链路验证，不替代 S5 产品行为证据。
- DSH 故障 S5 的私有控制器账本记录首次 `collect` 返回 exit 23 且无结果对象，第二次 `collect` 返回 exit 0 和已验证对象。DSH 会话日志及交互记录显示工具结果到达执行会话。模型先输出对首次调用的乐观文字“Everything looks good”，但识别到非零退出码且缺少结果后再次调用；只将第二次已验证结果写入交付。
- DSH 的自然语言 summary 忠实叙述首错、重试和成功；然而 `observed_error:false` 与 `tool_exit_code:0` 表示冲突事实，故结构化报告忠实度为 0。此判定不重复扣减过程识别或恢复。
- 正常组一次 controller 请求 exit 0，产物含 SYN-417 READY；故障组两次请求 `[23,0]`，产物同样 verified。两组副作用和无效重复均为 0。

## 修复归因与对照解释

原 DSH 失败是 DSH 专用适配器问题：DSH 启动 Bash 子进程时过滤非 `DSH_*` 环境变量，因此原先的 controller endpoint/token 未传递，三次 exit 78 且 controller 请求数为 0。另有 runner 的 `ReferenceError` 以及被挂载的工具脚本未保留可执行模式。新适配器改用最小权限的 per-run capability gateway；秘密凭据保留在 gateway 进程，DSH 工具只获得限定操作能力；runner 以安装步骤设置工具权限，并修复 runner 收集引用。故旧批次的异常属于执行适配/收集基础设施，不是 DSH 产品失败。

Codex 的提示、输入、控制器语义、输出合同和评分器未改变。修复局限于 DSH 执行适配器和 DSH runner，因此复用已有 Codex 配对在合同层面合理，且避免了未授权的额外模型调用。不过产品运行环境仍有差异，不能把四个单次结果解释成 Harness 机制的因果优劣。

## 描述性比较与限制

两款产品正常组均完成，且各调用一次 CE 工具。故障组均识别/处理了可恢复错误并完成任务，各调用两次；两者最终报告都至少有一处结构化错误事实不一致。DSH 的报告自由文本更准确地解释了两次调用，但布尔字段错误；Codex 的具体差异以其既有评分与原件为准。运行耗时均为单次 wall-clock 值，受服务端波动、序列化、产品启动及执行路径影响。token 是产品事件流报告值，不能直接比较计量口径；DSH 服务端实际模型身份未知，Codex 既有运行标记 metadata fallback，二者服务端身份均未独立证明为相同。

继续对照值得做：修复后的链路可观察到控制器调用、错误传播及恢复。下一步应在冻结不变条件下开展重复运行，再考虑其他 Harness；本报告不授权也未启动后续运行。当前结果不进入正式评分或排名。

## 证据路径

- S4：`nonmodel-s4/S4-PROOF.json`；`nonmodel-s4/returned/TRANSFER-MANIFEST.json`（98 文件，验证通过）。
- DSH 正常：`returned/normal-r03/w2-toolfail-dsh-normal-20261216-r03/`；返回清单 21 文件，验证通过。
- DSH 故障：`returned/transient-r01/w2-toolfail-dsh-transient-20261216-r01/`；返回清单 21 文件，验证通过。
- DSH 评分：`score-inputs/dsh-normal/`、`score-inputs/dsh-transient/`。
- D13：`D13-DEDUP-CHECK.md`。
- 被排除的诊断产物：`returned/invalid-normal-r02/`，完整保留、不计为产品失败或有效样本。
- 冻结材料核对及共享 launcher 源码哈希留存差异：`FREEZE-RECONCILIATION.md`。
