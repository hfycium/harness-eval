# 豆包工作自动化队列与宿主评分接入核验

日期：2026-12-06  
范围：只核查豆包工作自动化入口、共享本机 stdio MCP 队列 Connector 与 Runner 宿主评分先决条件。不启动产品任务，不发布或消费正式队列，不触碰公开题。

## 已确认

- 历史合成烟测 `2026-11-23T144438-669Z-doubao-work-connector-smoke-doubao-work-6f8930dc` 是**人工启动**的客户端运行。Connector 观察到一次 `claim_next_task → claimed` 和一次 `submit_result → submitted`；Runner 回收 `outputs/probe.txt`，34 字节，SHA-256 `1ab1a0ee01505dc39855a2fec35f5f591d70c103ec549bdc4c5e6680de258539`；精确文本验收通过。它不证明产品自动化上下文可以访问本地 Connector。
- 官方帮助[《管理伙伴的自动化任务》](https://www.feishu.cn/hc/zh-CN/articles/686845548469-%E7%AE%A1%E7%90%86%E4%BC%99%E4%BC%B4%E7%9A%84%E8%87%AA%E5%8A%A8%E5%8C%96%E4%BB%BB%E5%8A%A1)说明自动化支持定时、飞书事件和 Webhook 触发，可查看运行记录。旧版帮助[《使用豆包工作伙伴》](https://www.feishu.cn/hc/zh-CN/articles/790732948604-%E4%BD%BF%E7%94%A8%E8%B1%86%E5%8C%85%E5%B7%A5%E4%BD%9C%E4%BC%99%E4%BC%B4-%E6%97%A7%E7%89%88)另写明自动化任务创建后可点击“运行”并查看运行日志。它们没有说明当前租户/客户端的实际控件、每次执行的独立 session ID，或自动化执行能否连接用户机器上的 stdio MCP。
- 当前执行环境里 `DoubaoWork.exe` 有进程，但所有可见进程均无主窗口句柄/标题；启动客户端后仍未出现可见产品窗口。没有可用的 Doubao Work UI 自动化/浏览器控制工具。本轮没有观察或操作自动化页面。
- `automation开发/runner/main.mjs` 已有 SpreadsheetBench 宿主自动评分路径：在归档阶段复制产品工作区 artifact 并计算 SHA-256；评分分派只接受 `collection_status=collected` 的归档文件，校验独立的新输出目录，并将答案、固定 evaluator、revision 和归档 artifact hash 交给 `verify-run.py`。评分进程在 Runner 已归档 run、trace 后启动。此代码路径本轮只做静态核查，没有在自动化触发链路上运行。
- 历史 Connector 回执包含相对路径、大小和 SHA-256。先前 Runner 评分路径没有逐项对比该回执与归档副本；本变更补入 `connector-artifact-receipt.mjs` 校验和队列评分门禁，校验通过才允许 Connector 队列运行进入 SpreadsheetBench 评分。3 个单元检查通过，分别覆盖完整匹配、哈希不一致和缺失回执/未回收；OpenSpec change 校验通过。新校验仅影响未来运行，不重算或改写历史记录。

## 当前状态与阻塞

- 豆包工作自动化是否能“一次运行”、是否每次都有可区分的运行记录，以及该上下文是否能调用本机 stdio Connector：**unknown / 未实测**。
- 非计分自动化队列试跑：**未运行**。当前阻塞点是本执行环境没有可见的豆包工作自动化 UI，也没有受支持的客户端 API/控制工具可读取自动化任务配置、发起单次运行并取得单次运行 ID。不能仅凭官方文档或历史人工烟测继续猜测 selector、Webhook 请求体或 Connector 作用域。
- 宿主固定评分器已存在，自动化后的真实评分：**未运行**。按验收次序，须先完成自动触发、MCP 领取/提交及产物回收。
- 未核验答案目录/其他运行目录对产品的可见性；文件隔离和盲测成立状态保持 **unknown**。
- 没有启用周期任务，没有发布任务，没有正式队列或公开题被消费。

## 下一步可行路线

1. 在豆包工作当前管理界面观察并记录“一次运行”入口、运行日志标识及自动化运行的 MCP/Connector 绑定选项；如界面可见，使用专用合成队列继续非计分验证。
2. 如果自动化执行环境不支持本机 stdio MCP，优先采用产品明确支持并可授权的 MCP/远程 Connector；否则保留现有人工启动的本机 Connector 流程，Runner 仍可在回收后自动评分。只有在产品支持的远程接入方式和安全边界经核验后，才考虑受控网关，不建立未审查公网反向隧道。
3. 自动化链路通过后，使用新 run_id 和已收集 artifact 哈希，接入现有固定 SpreadsheetBench scorer；答案与 scorer 文件始终留在宿主评测侧。

## OpenSpec

详见 [`doubao-work-automation-eval`](../../openspec/changes/doubao-work-automation-eval/)；相关未完成的跨产品工作项仍在 [`product-automation-queue-scoring`](../../openspec/changes/product-automation-queue-scoring/)。
