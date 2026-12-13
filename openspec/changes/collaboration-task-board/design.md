# 设计

## 隔离边界

新增 `collaboration.html`、`collaboration.js`、`collaboration.css`、`collaboration-store.js`。新页不加载 `styles.css`、记录页脚本或评测数据。`index.html` 只增加一个导航链接。

## 持久化合同

浏览器存储键为 `harnessEval.collaboration.tasks.v1`，内容 envelope 包含 `schemaVersion`、单调递增 `revision`、`tasks`、`events` 和更新时间。页面只调用 `HarnessCollaborationStore` 接口；存储接口可由后续 SQLite/API adapter 替换。当前存储仅在同一浏览器 profile/origin 可用，不提供跨设备同步。

写入采用单写入者原则：通过 Web Locks API 获取独占锁；若运行环境不支持锁，则拒绝写操作。调用者提交预期 revision；锁内 revision 不符时抛出冲突，不静默覆盖。页面监听 `storage` 事件后提示数据已在其他标签页更新，并要求重载。

## 数据模型

任务包括：`id`、`title`、`goal`、`owner`、`executorThread`、`inputs[]`、`outputs[]`、`deliverables[]`、`acceptanceCriteria[]`、`dependencies[]`、`status`、创建/更新时间、结构化 `submission`、验收信息和取消信息。文件引用只保存路径/URL及必要元数据，不拷贝私人对话。

事件为只追加记录：`id`、`taskId`、`type`、`actor`、`at`、`changes`。任何业务操作均不修改既有事件。

## 状态和权限

主流程为 `draft → ready → assigned → in_progress → submitted → accepted`。异常状态为 `blocked`、`changes_requested`、`canceled`。每次迁移在存储层校验。提交结果只能将任务置为 `submitted`。只有 `primary` actor 可执行 `accepted`、`changes_requested`、`canceled`。尚未 accepted 的依赖会阻止任务进入 `ready` 或 `assigned`。依赖校验拒绝自依赖、未知 ID 与循环。

浏览器本地角色校验属于流程约束，不是身份认证或安全边界。

## 导入导出

导出当前 envelope 为 JSON 文件。导入执行 schema/version、任务关系和事件引用校验，先返回新增/冲突预览；仅允许合并没有相同 ID 的任务和事件，不覆盖冲突数据，并把导入作为新事件追加。UI 在用户确认预览后才执行导入。

## 验证

使用 Node 内置测试运行存储合同测试；用本地 HTTP Server 访问页面；检查主要表单和状态流程，并在桌面及窄视口验证布局。最后对照受保护文件哈希基线和 Git 状态。
