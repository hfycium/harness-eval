# Delta Spec: tracetrial-e7-pilot

## ADDED Requirements

### Requirement: E7 探索性 canary 使用官方轨迹链路

E7 真实产品试跑 SHALL 由官方 `harness_tracer` 的 CodexAdapter 在容器内启动 Codex 并产出 canonical trace（events.json + summary.json），SHALL NOT 使用自研轨迹格式替代官方 trace。

#### Scenario: 官方评分器可直接消费 trace

- **WHEN** 试点运行完成并回传 run 目录
- **THEN** `HARNESSBENCH_RUN_DIR=<runDir> python3 verifier/score.py --workspace <runDir>/workspace` 能在管理端无修改执行并输出 `harnessbench_rule_results_v1` 结果

### Requirement: 试点隔离边界与正式 Runner 一致

试点运行 SHALL 复用 restricted 内部网络与凭据中继模式（密钥仅存在于 relay 进程内存），SHALL NOT 向产品挂载评分器、truth、oracle 或运行结论；共享正式 Runner 文件 SHALL NOT 被修改。

#### Scenario: 产品不可见评测材料

- **WHEN** 检查容器挂载集合
- **THEN** 仅 workspace、每 run 独立 CODEX_HOME、trace 输出目录与只读 tracer 代码被挂载，评测侧题包目录整体不可见

### Requirement: 分层评分与归因如实记录

官方 Harness 项、官方 Agent 项、项目额外机制观察、效率与 Token、责任归因 SHALL 分层记录；官方评分条件不完整时 SHALL 保留可执行分项结果且 SHALL NOT 合成官方总分。

#### Scenario: 官方项条件缺失

- **WHEN** 某官方项所需轨迹字段在真实运行中不可得
- **THEN** 该项按官方规则记 0 或缺失，reason 说明缺失字段，不推断为产品失败以外的原因

### Requirement: 执行端凭据来源如实记录

运行记录 SHALL 记录凭据来源（如 workstation_environment）且 SHALL NOT 记录密钥值；若凭据不可达，本轮 SHALL 如实回报阻塞而非跳过或伪造运行。

#### Scenario: 凭据不可达

- **WHEN** 工作站启动环境无 CHATANYWHERE_API_KEY
- **THEN** 不执行产品运行，记录阻塞与解除条件
