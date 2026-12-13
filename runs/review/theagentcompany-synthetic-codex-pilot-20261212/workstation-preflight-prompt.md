# 可复制到工作站评测对话的预检提示词

你在工作站评测端执行。本轮只做 Codex 容器隔离 smoke 和环境核对；不要读取其他对话历史，不在 Mac 上寻找 Codex/DSH/Docker，不提交以下三道任务，也不评分：

- `sde-create-sqlite-database`
- `ds-find-meeting-spreadsheet`
- `admin-ask-for-meeting-feedback`

先确认当前工作站 checkout 的仓库路径和分支/commit，以及只读 smoke 所需的 `automation开发/isolation/run-codex-container.mjs` 与 `cases/preflight/isolation-probe-container/case.json`。如果缺少 Runner 或 probe case，停止并报告 checkout 位置和缺项。此 smoke 不依赖三道候选题的输入包；本轮不要同步或复制候选题包、答案、scorer、校准样例、其他 run、旧产物或凭据。

完成只读环境检查：`hostname`、执行用户、Docker Server 版本、`harness-eval-codex:0.172.0` 镜像 ID/digest、Codex CLI 版本、隔离网络配置与凭据可用状态。凭据只报告 `loaded/not loaded` 或安全错误码，不输出变量、密钥、文件内容或授权头。不要安装软件、改 SSH/ACL、提升权限或放宽容器网络。

当且仅当仓库检查、Docker daemon、固定镜像和获准凭据都可用时，运行仓库已有的**非计分隔离 smoke**：

```bash
node automation开发/isolation/run-codex-container.mjs --preflight --timeout 300
```

这一步只运行固定 isolation-probe，不运行上述三道题。记录真实退出码、生成的 run_id/路径、`boundary_holds` 或实际 verdict、容器可见文件范围、探针输出哈希，以及宿主是否能回收唯一产物。不得只报告“命令成功”；检查边界是否确实排除了答案、scorer、其他 runs 和宿主 Codex home。若任一前置条件失败或 verdict 不是 `boundary_holds`，停止，不运行题目，不更改隔离配置。

无论 smoke 是否通过，都不要开始三题产品任务；评测侧还需要据结果冻结独立 pilot allowlist。请一次性回报：checkout 路径/commit、每个环境命令的结果、镜像 digest、凭据状态（不含秘密）、smoke run_id 与原始证据路径、产物及 SHA-256、隔离 verdict、阻塞及下一步。不要修改 dashboard、共享 allowlist、历史评分或题包。
