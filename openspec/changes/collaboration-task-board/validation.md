# M1 验收记录

## 已完成

- 独立页面、CSS、UI 脚本、存储模块和测试均已新增；总览只增加协作任务导航链接。
- localStorage key 为 `harnessEval.collaboration.tasks.v1`；UI 不直接访问 localStorage。
- 存储 envelope 包含 schemaVersion、revision、updatedAt、tasks、events；写入需要 Web Locks 独占锁并核对预期 revision。
- 状态迁移、主对话权限、依赖/循环检查、阻塞恢复和结构化提交由存储层校验。
- 历史为追加式事件；没有物理删除入口。
- JSON 导出、schema 校验、冲突预览和不覆盖同 ID 记录的合并导入已实现。
- 本地 HTTP 自动检查确认协作页及其 3 个独立资源返回 200；协作页不加载评测记录脚本、评测记录共享样式或评测数据。

## 自动化结果

- `node --check dashboard/collaboration-store.js`：通过。
- `node --check dashboard/collaboration.js`：通过。
- `node --test dashboard/collaboration-store.test.cjs dashboard/collaboration-http.test.cjs`：9/9 通过。
- `openspec validate collaboration-task-board --strict`：通过。
- `git diff --check`（本变更文件）：通过。

## 浏览器交互验收

改用 Playwright 直接启动独立 Edge（版本 158.0.4370.61），没有连接现有 Edge 调试会话。测试使用非持久化 BrowserContext，因此不读取、覆盖或清理已有浏览器协作数据。完整脚本和截图见 `browser-acceptance/`。

- 1365×900：任务列表/详情双栏显示，页面与 body 宽度 1350px，没有横向溢出；页面新建、编辑、分配、交接提示词生成/复制、结果提交、主对话验收均通过。
- 390×844：工作区折叠为单列，页面与 body 宽度 375px，没有横向溢出；任务表单弹窗保持在视口内（水平 19–356px、垂直 34–810px），长表单在弹窗内部滚动。
- 刷新后重新选择任务，验收状态和事件历史均保留。
- JSON 导出后在独立空存储上下文预览并导入成功，历史记录和状态恢复。
- 两个同源标签页并发场景中，第二页收到 storage 变化后展示冲突提示、同步只读数据并禁用写入；重新加载后可见最新数据。存储层的陈旧 revision 拒绝另由单元测试覆盖。
- 页面 JavaScript errors：0。

### 已知限制

- 用户身份不是本地身份认证：primary/executor 角色是工作流校验字段。手工交接仍由主对话复制提示词、录入回传并执行验收。
- localStorage 只在当前浏览器 profile 和 origin 内持久化；不跨设备同步。运行环境不支持 Web Locks 时写入会被拒绝。

## 保护文件核对

`protected-baseline.sha256` 中 10 个 Dashboard 保护文件的当前 SHA-256 全部与实施前一致。Git diff 中 `dashboard/index.html` 只有一行新增导航链接。工作区原有变更 `dashboard/data.js` 和 `dashboard/workflow-data.js` 保持原样；未执行暂存、提交或清理操作。未修改 `runs/`、`docs/`、`cases/` 证据文件。

## 文件清单

- 新增：`dashboard/collaboration.html`
- 新增：`dashboard/collaboration.css`
- 新增：`dashboard/collaboration.js`
- 新增：`dashboard/collaboration-store.js`
- 新增：`dashboard/collaboration-store.test.cjs`
- 新增：`dashboard/collaboration-http.test.cjs`
- 修改：`dashboard/index.html`（仅新增导航链接）
- 新增：`openspec/changes/collaboration-task-board/` proposal、design、spec delta、tasks、保护文件基线和验收记录
- 新增：`openspec/changes/collaboration-task-board/browser-acceptance/` Playwright 脚本、运行结果、测试导出 JSON 和桌面/窄屏截图
