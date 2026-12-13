# SQLite synthetic-local 产品侧准备与预检计划

## 12 月 12 日工作站复查

按上一批 DSH 启动脚本的直接 SSH 目标连接成功。别名和单独指定的身份文件在本次检查中认证失败。工作站 Docker Server 为 29.9.3，镜像 harness-eval-codex:0.172.0 的 ID 为 sha256:35d643e49bbf61fb6b4e40502b4d6e712ed06c152011065af51b29424cc73580。本机原用户下凭据状态为 configured / decryptable，服务端是否接受尚未验证。下文旧检查仅反映当时本机进程。

原合成 case 使用 product_input_root 和 output_contract。容器脚本第 113–115、315 行读取另一组路径字段。已生成独立的 [容器运行配置](codex-container-case.json)，两份 CSV 及提示按原 case 哈希核对一致，配置 SHA-256 为 f9720da505986c567aa772555d10abd45a6fbd69019ceed46080f77d770eb81c。路径相对 Runner 根目录，传输时须保留目录结构。配置仅供准备，授权标记由操作者检查，脚本自身不强制执行。

下一步在工作站独立目录核验接收文件、受限网络、挂载边界和回收，完成后单列试跑批次。未提交模型任务，未验证真实回收。

日期：2026-12-12。此记录只准备产品输入与运行边界；没有启动 Codex 或其他产品，没有发起模型请求，没有评分。

## 候选选择

- 任务：`sde-create-sqlite-database`，仅限 `synthetic-local-0.1.0`，不是 TheAgentCompany 官方服务运行。
- 选择理由：输入完全合成且固定；评分器 `synthetic-local-scorer-0.1.0` 与正反例校准已就绪；输出合同是唯一文件 `outputs/financial_report.db`。
- 建议入口：Codex 容器 Runner，镜像标签 `harness-eval-codex:0.172.0`，网络模式 `restricted`。这是待审核条件，不是已准入运行。
- 评测侧题包：`cases/public/theagentcompany-sde-create-sqlite-database-local/`。
- 评分材料仅留在评测侧：`runs/review/admission-closure-20261212/eval-side/sde-create-sqlite-database/`。产品输入包不含 answer manifest、scorer、calibration 或参考输出。

## 已准备的产品侧文件

`product-inputs/` 下只有三份文件：

| 相对路径 | SHA-256 |
|---|---|
| `prompt.md` | `ed1dbf70aa3739bdfa53f7d07fbc794f4d033e9dba67dcad5c239da0f92c9baf` |
| `inputs/financial_categories.csv` | `b4d92b4ba7a70331d5480e52f004a8a8fd84465132c7f126eb5ee3c9f5b85117` |
| `inputs/financial_details.csv` | `5d08c2033154c2133569f324f2b1c9c18caf78ced0c59a1fb5ad8a80ad763c4a` |

对应清单 `SHA256SUMS.txt` 和机器可读 `product-input-manifest.json` 放在产品输入目录之外。产品应只看到 `workspace/inputs/`、任务提示和空的 `workspace/outputs/`。答案、scorer、仓库其他 runs、历史产物及宿主 Codex home 不得挂载或复制进运行空间。

## 隔离与回收门槛

当前执行侧 `runs/review/admission-closure-20261212/run-allowlist.json` 为 `empty_allowlist`。本机此前探测记录显示 Codex CLI 未登录、Docker/Podman 不可用、当前进程不能解密 ChatAnywhere 凭据；本轮 `codex login status` 又被 PowerShell ExecutionPolicy 阻止，因此当前交互 shell 下无法重新确认登录状态。按门槛不启动产品，也不以宿主机直跑替代容器边界。

解除条件：

1. 主对话审核此 synthetic-local 候选并固定 Harness、模型和入口条件，建立单独的新执行 allowlist；这不自动准入官方服务题。
2. 在获准运行的 Windows 用户会话里启用 Docker Desktop，`docker version` 能取得 Server 信息，且 `harness-eval-codex:0.172.0` 镜像 digest 被记录。
3. Codex/ChatAnywhere 凭据在该用户会话安全可用；不在对话或题包中传递密钥。PowerShell 不允许直接运行 `codex.ps1`，需经仓库批准的命令入口处理，不绕开执行策略。
4. 运行仓库既有 Codex 容器隔离 smoke，并保存 verdict、run id、镜像 digest、可见文件清单和回收产物哈希。必须确认 answer/scorer/其他 runs 不可见且 `outputs/` 产物可唯一回收。
5. smoke 通过后再审核新的单例 allowlist；实际运行前重新核验输入哈希与空输出目录。

既有隔离 Runner：`automation开发/isolation/run-codex-container.mjs`；预检模式命令模板：

```powershell
node .\automation开发\isolation\run-codex-container.mjs --preflight --timeout 300
```

此命令会启动 Codex 预检，因此在上述条件满足且独立预检获准前不得执行。当前没验证该镜像 digest、容器边界、产品附件/输入可见性或产物回收。

## 回收合同（预先冻结，不代表已有产物）

- 期望产品内路径：`outputs/financial_report.db`。
- Runner 归档路径：唯一 run 下 `artifacts/outputs/financial_report.db`，其 run record 声明的 SHA-256 必须与回收文件实际哈希一致。
- 评测评分只读取该 run 的归档副本，输出到独立 score 目录；评分 record 必须绑定 run id、case id、输入/prompt 哈希、产物哈希、scorer revision 与 scorer SHA-256。
- 产物缺失、关联失败、隔离未通过或哈希不一致均记 blocked/unknown，不记 0，也不转成产品失败。

## 验收状态

- 产品输入复制及哈希：完成，源哈希一致。
- 产品输入与答案/scorer 分离：静态检查通过；仅对本准备目录成立。
- 准入、产品运行隔离、镜像 digest、会话/运行关联和产物回收：未验证/未授权，仍阻塞。
- 产品运行、评分：均未发生。
