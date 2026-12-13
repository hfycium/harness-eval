# 设计

## 协作入口

8000 与 8787 展示同一协作页面逻辑。前端以 8787 为共享 API origin，使用带凭据 CORS 请求；服务保留 Host 校验，只允许自身 origin 和明确配置的 loopback UI origin，拒绝任意 Origin，并处理 JSON POST 的 OPTIONS 预检。认证仍为服务进程内存中的 HttpOnly、SameSite=Strict cookie。`127.0.0.1` 与 `localhost` 都可用，但两个入口必须使用相同 hostname；服务绑定仍只限 IPv4 loopback，Host 校验对同一端口接受这两个 loopback alias。

静态页不再读取/写入 localStorage 作为任务库。若 8000 浏览器源残留旧 M1 snapshot，页面只读探测其固定 key，提供独立“导出旧浏览器副本”按钮；该副本保持原样，用户可在任一共享入口通过现有导入预览追加合并。同 ID 冲突显示并跳过，不覆盖任务或事件。API 无法连接、Origin/CORS 不匹配或初始化失败时，页面显示错误并禁用写入，不回退到本地存储。

8000 的 Python `SimpleHTTP` 不设置 `Cache-Control` 或 ETag，但返回 `Last-Modified`。协作 HTML 每次前端协议升级都会改变带 build id 的 CSS/JS 查询参数。普通刷新会重新验证 HTML；新版 HTML 引用的查询 URL 使浏览器绕开旧 API adapter 缓存，无需用户清除 localStorage 或浏览器缓存。

## 交接边界

交接文档不声明所有任务只读。目标、允许范围、禁止范围共同决定权限；任一明确只读限制或冲突优先。范围未记录时，检查可以继续，但写入前必须由主对话明确授权。

## 跨批身份与闸门

批次运行器为每个 job 读取 case、产品配置和输入材料，在仓库根目录约束下计算规范化身份：`case_id`、`case_version`、`product_id`、`instance_id`、输入内容哈希集合、提示原文 SHA-256、评分策略和评分器内容哈希。源路径/批次包装目录不参与内容身份。身份字段/材料缺失或内容不可读取时，不猜测为唯一，返回 `identity_unknown` 并不启动子进程。

SQLite ledger 使用 `BEGIN IMMEDIATE` 进行检查与登记。初次运行追加 claim；已有同 key 运行时默认拒绝。显式授权重跑必须同时提供非空 `reason`、`authorized_by` 和有效的 `rerun_of`，后者必须指向同 key 已登记 run；每次授权重跑追加新 run/事件，保留前次记录。重复检测覆盖同批次与跨批次并发。

未知身份仅可由显式未知身份授权（原因及授权者）启动，并以不可碰撞的 unknown key 单独登记，不宣称与历史不重复。审计 ledger 使用 `%LOCALAPPDATA%/HarnessEval/evaluation-dispatch-ledger.sqlite`（或 XDG 数据目录）；不触碰协作任务库、历史评分或运行目录。测试用例使用临时数据库。

## 验证

- 单元测试覆盖同一身份不同路径、完整匹配阻断、字段缺失 fail closed、显式 rerun 授权和并发 claim。
- 生成器测试覆盖有范围实现任务和明确只读任务边界。
- 浏览器在临时 context 与临时 SQLite 下从 8000 创建任务、在 8787 读取并修改、回到 8000 读取同一更新；核验旧 localStorage 保留及服务中断时禁用写入，不接触现有数据。
