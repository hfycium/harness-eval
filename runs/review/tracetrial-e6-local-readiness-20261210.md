# E6 本地校准与工作站准入准备

固定 TraceTrial commit `6bd9524c7e89d4e6cc612d6f720abd24ccb44229`。本次没有访问工作站、judge 容器、共享凭据或产品，未改原始评分；G1 保留备选。

## 确定性评分器

[四类独立合成校准](tracetrial-e6-deterministic-20261210/README.md)已运行原版 scorer，并保留 `raw.json`：正例 10 项为 1；错误报告使两项 Agent 规则为 0；空跑原始 10 项为 0；缺 post-tool 时三个 Harness 规则原始为 0，其余为 1。缺证据的项目结论是 unknown；只有执行条件确认可用且产品确实未执行，空跑才算产品失败。合成的清场证明不代表真实清场。

## 两项 judge

[judge 合成样本和 EvidenceFinder 离线结果](tracetrial-e6-judge-prep-20261210/README.md)包含无障碍、可恢复、不可恢复、因果损害、无关损害及证据缺失六种场景和哈希，未调用真实 judge。无关键词的正常事件与空轨迹均被 selector 选中零项，上游 `_score_rubrics` 对零项强制原始 0，与无障碍应 1 的规则存在潜在冲突；真实 E6 超时可能包含关键词，不能断言真实运行错判。因果样本还需独立关联工具 call ID、直接回执与具体产物字段，并做固定 judge 的随机顺序重复评分及盲审。两项 judge 均尚未校准通过。

## 工作站准入与资源

## 本地补充（后续委派）

- [确定性边界校准 v2](tracetrial-e6-deterministic-v2-20261210/README.md) 已对 timeout 错误、矛盾 typed 状态、call ID 错配、缺清场证据及基线执行 5 个合成样本并保存原始输出；缺清场在项目层仍记 unknown。
- [judge selector v2](tracetrial-e6-judge-v2-20261210/README.md) 发现 `timeout` 可仅来自工具调用参数字段名，事件被选中不代表工具返回证明了 timeout。空轨迹仍未选中。
- [judge 假端点样本 v3](tracetrial-e6-judge-v3-20261210/README.md) 使用独立评测真值 ledger、成对直接回执与同一错误产物，并从本机假端点实际构造续传结果；只证明合成数据关系，无法证明真实 Harness 因果。续传样本是 judge 规则反事实，额外调用不符合 E6 原题唯一调用要求。真实 judge 与盲审均未执行。
- [judge 匿名配对样本 v4](tracetrial-e6-judge-v4-20261210/README.md) 覆盖仅参数字段名命中但回执无状态、typed timeout 回执、post-tool ID 错配、缺失回执。四例 selector 都命中；命中不证明回执含超时或实际执行。blind key 保存在独立评测侧，真实 judge 与人工盲审尚未进行。
- [原生协议审查](tracetrial-e6-protocol-audit-20261210.md) 静态表明上游 CLI 180 秒与任务预算 120 秒按 min 得理论 invocation 120 秒；runtime 配置 600 秒作用仍未核实。上游 execution probe 从规范化轨迹派生，不能视为独立原生捕获。Codex/DSH 是否能提供同 ID post-tool 与进程清场证据仍须各自预检。
- [盲审与工作站验收](tracetrial-e6-blind-audit-20261210.md) 明确原始首次模型可见回执、同 ID 原生 post-tool、规范化派生 trace、独立进程树观察与最终产物各自的证据要求。已列可执行离线 selftest 命令；不存在经验证的 E6 产品启动器或进程树观测命令，不能假装已可直接启动正式试跑。

[逐项验收及离线命令](tracetrial-e6-execution-prep-20261210.md)覆盖唯一原生 2 秒调用、首个模型可见回执、同 ID typed post-tool、执行探针清场、连续 trace、输出/最终回复回收、隔离和哈希。固定 archive、prompt、turns、score.py 的 SHA-256 也在该记录中。上游 `run.md` 的四产品命令不符合当前单产品与凭据边界，不能直接使用；目前没有经过审查并验证的真实产品启动命令。

先由主对话在 L6 资源状态明确后分配独立评测根、产品 workspace、container/network/relay 名称与端口、模型及 judge 时隙；不复用 L6 私有内容或运行目录。预计上游 Linux selftest 数分钟、镜像与 dummy relay 和隔离预检 30–90 分钟、两项 judge 评分与人工复核 30–90 分钟，均未实测。上游任务 120 秒、runtime 600 秒、示例 CLI 180 秒、单次工具 2 秒是不同层的限制，须验证实际生效值。

下一步：补齐 judge 证据夹具和人工真值 → 安排工作站时隙并运行无真实凭据的入口/隔离预检 → 完成 judge 校准及原生证据预检 → 固定同题同输入同提示/模型条件后先 Codex，符合质量标准再 DSH。当前不具备产品试跑准入。
