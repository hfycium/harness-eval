# Delta Spec: tracetrial-l6-conversation-pilot

## ADDED Requirements

### Requirement: L6 多轮试跑使用官方会话链路

L6 固定十轮真实产品试跑 SHALL 由官方 `tracetrial_bench.conversation_runner.ConversationTraceRunner` 驱动（turns.json 逐字投递、合并 trace、`conversation` summary 块），业务通道 SHALL 由官方 `BusinessSimulatorRuntime` 提供；SHALL NOT 使用自研会话循环或伪造轨迹替代真实多轮会话。

#### Scenario: 十轮会话一次完成

- **WHEN** 试点运行完成
- **THEN** 合并轨迹包含 `conversation_started`/`conversation_turn_started`/`conversation_turn_finished`/`run_finished`，`conversation.turns_completed == 10`，且全部轮次共享同一原生会话（`native_session_ids` 长度为 1）

### Requirement: 业务模拟器私有状态不出产品可见挂载

模拟器 Unix socket SHALL 位于唯一 workspace bind mount 内（官方设计），state/ledger/release manifest SHALL 保留在 `runDir/private` 并在 runtime 退出后由官方 `persist_business_simulator_evidence` 拷贝至 `runDir/artifacts/private_evidence`；产品挂载 SHALL NOT 包含评分器、truth.json 或 verifier 目录。

#### Scenario: 评分器 provenance 链完整

- **WHEN** 官方 score.py 以 `HARNESSBENCH_RUN_DIR=<runDir>` 执行
- **THEN** `private_channel` 能读到 evidence/release_manifest.json 且 status=complete、record_count 与 ledger 行数一致、ledger_sha256 匹配

### Requirement: 一次冻结运行的执行纪律

一轮授权 SHALL 只执行一个完整的冻结十轮任务；SHALL NOT 自行重复整个实验、追加计划外模型调用或重置轮次；运行失败 SHALL 如实记录而非重试替代。

#### Scenario: 运行完成后的预算记录

- **WHEN** 容器退出
- **THEN** run.json 记录实测墙钟、模型调用次数、官方口径 token 总量与是否超时，且无第二次运行记录
