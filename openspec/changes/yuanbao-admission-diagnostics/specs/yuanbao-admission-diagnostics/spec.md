## ADDED Requirements

### Requirement: 预检应区分准入阻塞的证据状态

元宝适配器 SHALL 为每个预检阻塞返回机器可读的字段、原因状态和说明，并保持现有 `missing` 列表兼容。`not_reviewed`、`unsupported`、`not_integrated`、`not_configured` 与 `unknown` SHALL 表示不同情况。

#### Scenario: E8 请求需要未集成的命令工具

- **WHEN** E8 请求经元宝网页适配器预检
- **THEN** Runner SHALL 保持 `not_admitted`，记录 `native_command_tool` 为 `not_integrated`、Runner workspace 命令访问为 `unknown`、能力映射为 `not_reviewed`，且不启动产品会话或提交 prompt

#### Scenario: E8 声明 JSON 产物

- **WHEN** 元宝适配器当前只支持已审查的 TXT/XLSX 文件产物
- **THEN** JSON 产物合同 SHALL 标记为 `unsupported`，不得归并到通用 `unknown`

#### Scenario: Runner 遇到旧版适配器预检

- **WHEN** 既有适配器只返回字符串形式的 `missing`
- **THEN** Runner SHALL 继续记录这些字段，并保持兼容默认状态

### Requirement: 准入诊断不得误称产品能力失败

系统 SHALL 将适配器未集成、任务未审查和运行时能力未知描述为准入或证据状态；不得将未提交运行记录为产品任务失败。

#### Scenario: 预检拒绝任务

- **WHEN** 一个任务在产品会话启动前被拒绝
- **THEN** 运行记录 SHALL 保留 `submission=unconfirmed`、`execution=not_admitted`，不得产生产品评分
