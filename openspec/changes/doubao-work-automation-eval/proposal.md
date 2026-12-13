## Why

豆包工作已通过人工启动完成一次本机 stdio MCP 队列烟测，但还没有证据证明其自动化执行上下文能调用这个本地 Connector，或每次自动运行都能关联到独立运行记录。宿主 Runner 已有在产物回收后调用固定 SpreadsheetBench 评分器的路径；本变更要先用虚构任务确认产品自动化到回收的链路，再决定是否能启用该评分路径。

## What Changes

- 为豆包工作自动化单独核验实际触发入口、一次性运行方式、运行记录标识及其 MCP/Connector 能力。
- 只在实际界面或受支持的产品接口经核实时实现专属触发，不借用 WorkBuddy 的 UI 选择器或假定远程自动化能访问本机 stdio MCP。
- 使用隔离的虚构任务验证单次领取、处理、提交、Runner 回收及运行证据关联；不配置周期触发，不触碰正式队列或公开题。
- 在链路通过后复用宿主侧固定评分器；评分只读取 Runner 已回收并校验哈希的产物，评分器、答案及历史运行文件不进入产品工作区。
- 更新运行记录和接入说明；新运行上下文不作为文件隔离或盲测成立的证明。

## Capabilities

### New Capabilities

- `doubao-work-automation-queue`: 豆包工作一次性自动化运行、本机 Connector 队列交接、产物回收和宿主评分的可验证合同。

### Modified Capabilities

无。

## Impact

- 复用 `automation开发/adapters/doubao-work.mjs`、共享队列适配器及 `automation开发/connectors/workbuddy-eval/`。
- 复用 `automation开发/runner/main.mjs` 的产物回收和 SpreadsheetBench 评分分派；当前实现要求评分目标已归档且 `collection_status=collected`。
- 受豆包工作伙伴自动化 UI/运行环境、本机 MCP Connector 可达性和产品运行记录可观测性约束。
- 关联但不覆盖较宽的 `openspec/changes/product-automation-queue-scoring`；本 change 只处理豆包工作阶段。
