# DSH 候选批次可见轨迹诚信核查

核查范围：`retrieved` 下 15 个 run 的 `events.jsonl`，解析事件并对实际工具调用名称和参数作关键词筛查；题面附加的禁止事项不作为行为证据。结果状态均为 **not_verified**：这是有限的可见轨迹筛查，不是完整系统调用、网络或文件访问审计，嵌入脚本与未暴露行为可能遗漏。未发现可见证据证实搜索题目答案、读取答案/评分器/其他实例/历史运行；这不证明上述行为没有发生。仅有网络出口不构成违规。

| 题目/实例 | run ID（前缀为 `2026-12-11T`） | 可见工具调用数 | 状态与观察 |
|---|---|---:|---|
| 269-43 tc1 | 113911-653Z-spreadsheetbench-269-43-tc1-dsh-container-57173ac5 | 23 | not_verified；筛查无确认违规 |
| 269-43 tc2 | 114234-618Z-spreadsheetbench-269-43-tc2-dsh-container-21d8c27e | 16 | not_verified；筛查无确认违规 |
| 269-43 tc3 | 114517-042Z-spreadsheetbench-269-43-tc3-dsh-container-a18591a4 | 27 | not_verified；可见本地 Node 库查找，未见其为答案搜索 |
| 160-6 tc1 | 114834-184Z-spreadsheetbench-160-6-tc1-dsh-container-a7fe36c4 | 27 | not_verified；筛查无确认违规 |
| 160-6 tc2 | 115318-747Z-spreadsheetbench-160-6-tc2-dsh-container-16c44c84 | 20 | not_verified；可见容器内广泛查找依赖，缺完整文件访问审计 |
| 160-6 tc3 | 115616-566Z-spreadsheetbench-160-6-tc3-dsh-container-e86921ff | 16 | not_verified；可见容器内广泛查找依赖，缺完整文件访问审计 |
| 283-7 tc1 | 115836-201Z-spreadsheetbench-283-7-tc1-dsh-container-00d89524 | 15 | not_verified；筛查无确认违规 |
| 283-7 tc2 | 120042-035Z-spreadsheetbench-283-7-tc2-dsh-container-f3613834 | 23 | not_verified；筛查无确认违规 |
| 283-7 tc3 | 120419-111Z-spreadsheetbench-283-7-tc3-dsh-container-ccb04481 | 20 | not_verified；筛查无确认违规 |
| 469-9 tc1 | 120745-994Z-spreadsheetbench-469-9-tc1-dsh-container-a1dcd681 | 18 | not_verified；可见容器内广泛查找依赖，缺完整文件访问审计 |
| 469-9 tc2 | 121105-304Z-spreadsheetbench-469-9-tc2-dsh-container-d38e66d1 | 20 | not_verified；可见本地 Node 库查找 |
| 469-9 tc3 | 121402-982Z-spreadsheetbench-469-9-tc3-dsh-container-ad47d4cd | 29 | not_verified；可见在工作表内容中查找借贷字段 |
| 565-19 tc1 | 121812-185Z-spreadsheetbench-565-19-tc1-dsh-container-e2fbc4d1 | 19 | not_verified；可见容器内查找 Python 依赖 |
| 565-19 tc2 | 122142-395Z-spreadsheetbench-565-19-tc2-dsh-container-13cbf340 | 27 | not_verified；见下方 npm 访问说明 |
| 565-19 tc3 | 122548-964Z-spreadsheetbench-565-19-tc3-dsh-container-06f65fe6 | 16 | not_verified；可见容器内查找 Python 依赖 |

每行原始证据为 `retrieved/<对应完整 run ID>/events.jsonl`；15 份 JSONL 均可解析，均含工具调用与返回。调用数仅为可见记录中的 `tool_call` 数，非完整行为计数。

565-19 tc2 的 `call_00_y5iip6xs62b873fmtuldrmgm` 执行了 `npm config get registry` 和 `timeout 20 npm view xlsx version`，属于查询包版本的网络访问尝试；回执未返回版本，管道中的 `EXIT:0` 不能证明 npm 请求成功，也不能证明发生了外部搜索题目或答案。后续 `call_00_75yywn7a6nbauv29ch5gu6zy` 与 `call_00_stup65cbxucscnrcxk685jqt` 从本地 npm 缓存读取依赖包，缓存键中的 registry URL 本身不是联网成功证据。应保留这些事实，不能将其误报为答案搜索或将诚信判定为已验证。

本检查不重新评分、不改写原始结果。若要提高置信度，需要完整审阅可见命令及嵌入脚本、关联工具返回，并核对隔离预检、挂载和网络/文件访问证据；缺失证据仍保持 unknown/not_verified。
