# 三道本地合成候选运行环境预检

日期：2026-12-12。执行目标：为三道 synthetic-local-0.1.0 题建立 Codex 首轮运行条件。此记录只反映本次当前 Windows 执行环境，不外推到其他工作站/用户配置。

## 已核对

- 三个 case.json 均声明 `runtime=unvalidated`、`current_allowlist=false`、`official_score_eligible=false`；题包级静态准入与产品运行准入分开。
- Runner `--help` 可读取，当前提供 `prepare`、`run`、`verify` 入口。
- Codex CLI：`codex-cli 0.172.0`；`codex login status` 返回 `Not logged in`。
- DSH CLI：`0.2.2-rc.5`，但本轮没有选择 DSH 作为运行 Harness。
- ChatAnywhere 凭据状态命令返回 `file-present; not-decryptable-in-current-process`；未读取或输出密钥。
- 当前环境找不到 Docker 或 Podman 命令，也未发现 Docker 服务。因此无法验证本批 Codex 容器运行边界和文件回收。

## 判定

- 没有调用任何模型、没有创建产品 run、没有提交任务、没有评分。
- 不满足运行隔离与凭据门槛；本地合成题的当前 `run-allowlist.json` 保持空，不把环境阻塞记为产品失败或 0 分。
- 不执行宿主机直跑来绕开容器隔离。当前数据只证明这个执行环境未就绪；不能据此判断其他工作站也未就绪。

## 解除阻塞后的步骤

1. 在目标工作站/同一 Windows 用户下启用 Docker Desktop（或项目批准的容器运行时），确认 `docker version` 能读取 Server 版本。
2. 选择 Codex 登录账户路径，完成 Codex CLI 登录；或由用户在该 Windows 用户的本机终端安全重录 ChatAnywhere Key，并运行 `node automation开发/run-eval.mjs credential chatanywhere verify`。不得把密钥发到对话。
3. 先运行仓库已定义的 Codex 容器 smoke，不计分：`node .\automation开发\isolation\run-codex-container.mjs --case .\cases\smoke\codex-command-probe\case.json --timeout 180`。核对容器看不到答案/旧结果，且产物可唯一回收。
4. Smoke 通过后，为选定 Harness/条件冻结新的逐题 scored allowlist；先跑一题候选并接收、核哈希、诚信检查及评分，再决定扩到另外两题。

本次没有修改 allowlist、题包、历史结果或面板。

## SSH 只读探测补充

- 已尝试已知目标 `dlp--test@10.151.8.205`；TCP/SSH 服务可达，但因本机 `known_hosts` 没有该 IP 的记录，SSH 返回 `Host key verification failed`，未完成登录或运行远端命令。
- `ssh-keyscan` 取得的 ED25519 指纹为 `SHA256:wSprhAwH1Yur5G3HWLAS9o4af6P2Euu6AdKJYwZTyFE`。该指纹尚未与 Mac 本机公布的主机密钥作带外核对，因此不能接受或写入为可信主机。
- 未跳过主机校验、未读取远端文件、未运行产品任务。

## SSH 受限密钥行为更正

- 用户在 Mac 本机核对的 ED25519 主机指纹与目标一致：`SHA256:wSprhAwH1Yur5G3HWLAS9o4af6P2Euu6AdKJYwZTyFE`。
- 使用 `id_ed25519_harness_eval_yuanbao_269_43_authorized` 后认证成功，但远端返回 gzip/tar 二进制流，不是 `hostname` 等命令文本。结合此密钥对应的 `authorized_keys` 固定 tar 命令授权，判定它是受限文件传输入口，不提供远端 shell；此前环境探测命令并未实际执行。
- 远端固定传输命令被触发，归档字节输出到 SSH stdout。本机未将该流保存为文件、未解包、未检查内容、未评分或导入面板。无法仅凭这次输出确认归档内具体文件。
- 停止用此受限密钥执行远端命令。若要远程查看环境，需另有明确授权的 shell 登录方式；否则请在 Mac 终端本地运行只读环境命令。

## 工作站 SSH 探测补充

- 更正目标：Codex/DSH 应在工作站检查；Mac 是 WorkBuddy、豆包工作、元宝的客户端运行设备。用户将 Mac 与工作站合称为“评测端”。
- 本机已配置 SSH 别名 `204`（`cvm-204@10.108.2.65`），实际尝试的公钥指纹为 `SHA256:3qEEKjkwVLMzu9uuqDD71dxfr5H7DAwqVWP0PhhqERo`；服务器拒绝该密钥。未执行远端命令，未读取工作站文件。
- 因此本轮仍未核实工作站的 Docker、Codex、DSH 或凭据状态；先前本机状态不代表工作站状态。
