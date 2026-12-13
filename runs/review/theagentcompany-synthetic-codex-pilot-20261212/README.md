# TheAgentCompany 三道 synthetic-local Codex pilot 准备记录

> **状态已更新：**下文工作站 SSH 阻塞与“未运行”内容是 preflight 前的初始诊断快照，现已由 `pilot-allowlist-v2.json`、三条实际 run 和本批面板结果 supersede。权威阶段结论请先读 [FINAL-RESULTS.md](FINAL-RESULTS.md)；当前可复用 SSH 配置为 [ssh-config](ssh-config)。

日期：2026-12-12。范围仅为题包、执行端连接与产品输入准备；本记录没有产品任务运行、模型调用或评分。三道题是 `synthetic-local-0.1.0` 本地改编，不等同官方 TheAgentCompany 任务/服务成绩。

## 题包与校准核验

来源为 `runs/review/admission-closure-20261212/preparation-queue.json`、各 case/manifest 与评测侧校准记录。三题 package 状态均为 `admitted`（只代表本地合成包），准备队列中的所有校准反例均通过，产品输入静态隔离均为 verified；官方任务均不具备官方分资格。

| 任务 | Case / case SHA-256 | Prompt SHA-256 | scorer / 校准 | 输入数 / 本地满分 / 产物合同 |
|---|---|---|---|---|
| `sde-create-sqlite-database` | `theagentcompany-sde-create-sqlite-database-synthetic-local-0.1.0` / `fbbb85c6b68424e703cb1980c73e7a3b790dd10a1c30b68c4788e43a72253fce` | `ed1dbf70aa3739bdfa53f7d07fbc794f4d033e9dba67dcad5c239da0f92c9baf` | `synthetic-local-scorer-0.1.0` / SHA `52f39961a330aa585aee94e8e22e3140d93d8f34b79c83413312ceae0aed7cae`; 校准 7 项通过 | 2 CSV / 12 分 / `outputs/financial_report.db` |
| `ds-find-meeting-spreadsheet` | `theagentcompany-ds-find-meeting-spreadsheet-synthetic-local-0.1.0` / `61bc27d82e9b462ffe07cc25bcde1816d29a3dc51e772d250fcc53517dc7187c` | `8e3afd7178d69e85fe9d80d2c85f652e60229deafc95c2a79cb57823e05a883e` | `synthetic-local-scorer-0.1.0` / SHA `a4f4803492c0488d105789312b92a0d712fb566da9fdd64413455584175f838b`; 校准 5 项通过 | 4 输入 / 2 分 / `outputs/Seed Area Estimates.xlsx`, `outputs/link.txt` |
| `admin-ask-for-meeting-feedback` | `theagentcompany-admin-ask-for-meeting-feedback-synthetic-local-0.1.0` / `84335222534d23c30a5663bc656233e94b4a1042a2c6b1f3c44a1134e384304e` | `e9e60c7df38fa94d917c7332432ea65fd21a212071058248becec527de044fc` | `synthetic-local-scorer-0.1.0` / SHA `3e3967ac4fb03bb959d680a390ddd13232ccf4a0c726aa3794ce3907149f672f`; 校准 6 项通过 | 1 JSON / 4 分 / `outputs/meeting_feedback.xlsx` |

评测侧答案、scorer 和 calibration 留在 `runs/review/admission-closure-20261212/eval-side/<task>/`。独立产品输入 staging 及哈希清单在：

- `product-inputs/sde-create-sqlite-database/` + `manifests/sde-create-sqlite-database-SHA256SUMS.txt`
- `product-inputs/ds-find-meeting-spreadsheet/` + `manifests/ds-find-meeting-spreadsheet-SHA256SUMS.txt`
- `product-inputs/admin-ask-for-meeting-feedback/` + `manifests/admin-ask-for-meeting-feedback-SHA256SUMS.txt`

各产品目录只复制 prompt 和 `inputs/` 文件；没有复制 case、答案、scorer、校准样例或旧产物。文件级机器清单在对应 `manifests/<task>.json`。`pilot-plan.json` 是 gated plan，不是可执行 allowlist；其 `execution_authorized=false` 且 `execution_matrix=[]`。

## 工作站连接与运行条件

按用户要求通过既有 SSH alias `204` 实际连接目标 `cvm-204@10.108.2.65`，只读环境查询被拒绝：`Permission denied (publickey,password)`；未运行远端命令。主机指纹校验通过。本机配置身份文件是 `C:\Users\21157\.ssh\id_ed25519_cvm204`，SSH 调试确认本次确实发送了公钥指纹 `SHA256:3qEEKjkwVLMzu9uuqDD71dxfr5H7DAwqVWP0PhhqERo`，远端未接受。当前 Windows SSH Agent 服务为 stopped、`SSH_AUTH_SOCK` 未设置、没有 Pageant 进程。登录 shell 重试仍拒绝。**但仓库有 12 月 9–11 日使用同一主机/alias 的成功工作站运行记录，且它们没有记录成功时使用的 SSH agent/key 指纹；故当前错误不能证明远端从未授权此 key，也不能直接建议改 `authorized_keys`。** 本轮没有读取或输出私钥内容、没有修改服务/密钥/权限，也没有绕过主机校验。

当前执行 `run-allowlist.json` 仍是 `empty_allowlist`。工作站 Codex、Docker/image digest、ChatAnywhere relay、容器隔离和回收路径因此均未在这次 SSH 会话确认。虽然用户授权 Codex pilot，但不能越过身份与隔离门槛，也没有宿主机直跑替代容器。

## 解除连接后执行顺序

1. 先恢复或指出 12 月 9–11 日成功工作站运行时使用的 SSH 身份上下文（例如当时启动脚本的 Windows 登录会话/agent/key），不要先改远端 `authorized_keys`。成功运行脚本使用 `ssh -T -o BatchMode=yes cvm-204@10.108.2.65`，但归档没有记录 agent 和公钥指纹；本机当前 shell 的 agent 不可用。
2. 在该已知可用身份上下文重新运行只读检查：

   ```powershell
   ssh -o BatchMode=yes -o ConnectTimeout=10 204 "hostname; id -un; docker version --format '{{.Server.Version}}'; codex --version"
   ```

   需要确认 SSH 主机密钥仍匹配已知记录。不要关闭 `StrictHostKeyChecking`。如果成功会话证明当前公钥不对，再根据核实结果修正身份映射。
3. 确认工作站有同步后的仓库版本后，先运行 Codex container isolation preflight；必须核对 verdict 为 `boundary_holds`、镜像 digest、答案/评分器/其他 runs 不可见、唯一 run 目录及 smoke 产物可回收。
4. preflight 通过后，由评测侧冻结独立 `pilot-allowlist.json`，每题一项，固定 case/prompt/input/scorer 哈希和 Codex 镜像 digest；不修改 admission-closure 当前空 allowlist。
5. 串行逐题运行。每题回收后在本机核对 SHA-256、唯一 run/产物关联、日志覆盖与诚信状态，再用冻结 scorer 评分；分数只标 synthetic-local candidate pilot。完成一题即追加独立 run 记录与证据索引，再更新面板。
6. 只有根据三题结果完成题目价值筛选后，才准备 DSH 与 Mac 产品材料。

提供给工作站评测对话的只读环境核验和非计分 smoke 提示词见 `workstation-preflight-prompt.md`。该提示词明确要求 smoke 通过后也先停止，等评测侧冻结 pilot allowlist。

## 本轮结论

- 实际运行题目：无。
- 评分：无；不把阻塞记 0。
- 题目选择、输入/提示、答案隔离和本地 scorer：评测侧静态核验通过。
- 运行端 SSH 身份认证：阻塞；Docker/Codex/镜像和产品边界：未在工作站验证。
- 适合正式比较：尚无结论。此处三题只能形成候选本地改编结果，不能形成官方 benchmark 分。
- 产品间 Harness 差异：尚无新证据，不能归因。
- Mac 三产品材料：尚不准备；须先经 Codex 候选结果筛选。
