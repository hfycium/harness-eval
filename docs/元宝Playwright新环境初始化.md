# 元宝网页适配器：新环境初始化

本文用于在新电脑、新工作区或新对话连接的干净副本中恢复元宝网页适配器的运行依赖。仓库不会包含 `node_modules`，所以“源码已拉取”不代表 Playwright 已安装。

## 前置条件

- Windows、Node.js/npm，以及已安装的 Microsoft Edge。
- 首次安装依赖时需要 npm 能访问配置的包源。
- 元宝网页适配器使用系统 Edge（Playwright 的 `channel: 'msedge'`），不需要下载 Playwright 自带浏览器；不要额外运行 `npx playwright install`。
- 登录状态保存在仓库外的持久化浏览器目录中。不要把该目录提交到仓库、复制给他人或放进评测证据包。

## 安装并检查

在交付仓库根目录的 PowerShell 中执行：

```powershell
Set-Location '.\automation开发\tools\yuanbao-playwright-probe'
npm.cmd ci --ignore-scripts
node -e "console.log(require.resolve('playwright'))"
```

`npm ci` 按 `package-lock.json` 安装锁定版本，当前 `package.json` 固定 Playwright `1.56.1`。如果锁文件或固定版本变更，按变更后的仓库文件为准。`--ignore-scripts` 与探针现有安装说明一致。

## 设置独立登录目录并打开浏览器

回到仓库根目录后设置一个绝对路径。目录应位于仓库之外，并由当前用户单独访问：

```powershell
Set-Location 'F:\大学\大三上\Harness评测-交付'
$env:YUANBAO_PROBE_PROFILE = 'F:\HarnessPrivate\yuanbao-profile'
npm.cmd --prefix .\automation开发\tools\yuanbao-playwright-probe run open
```

首次打开后由操作员手动登录。保持该目录不变可以复用登录状态；新机器需重新登录。若目录不存在，浏览器会创建它。不要将 Cookie、登录数据或密码写入评测记录。

## 适配器预检与故障定位

- 适配器通过 `automation开发/tools/yuanbao-playwright-probe/package.json` 解析 Playwright。新工作区若未执行上述安装，预检可能报告 `playwright_dependency`。
- 如果提示找不到 Microsoft Edge，先确认 Edge 已安装；本流程不通过 Playwright 下载浏览器。
- 如果提示 profile 未设置或浏览器目录不可用，检查 `YUANBAO_PROBE_PROFILE` 是否为有效的仓库外绝对路径。
- 登录失效、页面选择器变化、上传/提交/下载异常应分别记录为真实运行状态；不要把依赖安装成功当作产品任务通过。
- 人工登录、确认提交及任务完成状态仍由操作员完成或确认。适配器的 UI 可见记录不等同于产品原生工具轨迹。

## 本机状态核验

从仓库根目录运行以下只读检查，可确认本工作区的依赖和 Edge 命令可见：

```powershell
node -e "console.log(require.resolve('./automation开发/tools/yuanbao-playwright-probe/node_modules/playwright'))"
Get-Command msedge -ErrorAction SilentlyContinue
```

若第二条没有输出，可在 Edge 已安装但未加入 `PATH` 时继续使用 `channel: 'msedge'`；最终以适配器启动预检和浏览器实际启动结果为准。
