# 设计

## 预检结果合同

元宝适配器继续返回 `status` 和原有字符串 `missing` 以保持现有调用方兼容，并新增 `blockers`。每个 blocker 包含 `field`、`reason` 与 `detail`：

- `not_reviewed`：case/prompt/input 哈希没有获准的能力映射。
- `unsupported`：产物合同或请求的界面配置不在适配器支持范围内。
- `not_integrated`：当前适配器尚未实现该原生工具调用。
- `unknown`：适配器无法证明运行环境具备指定能力。
- `not_configured`：必需的本地配置缺失。

E8 的命令工具接入与 Runner workspace 访问是两个不同条件。即使命令工具将来出现，只有在同一 run、同一会话和该 run 隔离工作区绑定上取得证据，workspace 能力才可更新为已确认。

## Runner 兼容性

Runner 优先消费 `preflight.blockers`，逐项复制状态到 `run.missing`；没有结构化 blockers 的既有适配器继续使用 `preflight.missing`，字符串项沿用现有 `unknown` 默认值。顶层执行状态仍为 `not_admitted`，不创建产品会话、不发送 prompt。

## 约束

预检只描述适配器已知能力和证据缺口，不推断元宝产品本身不支持。原始 run/trace 保持不可变；历史记录不补写或迁移。任何未来 E8 支持必须另外实现命令工具接入、workspace 绑定、初始工具回执捕获和 JSON 产物回收，并经独立准入，不由本变更自动开放。
