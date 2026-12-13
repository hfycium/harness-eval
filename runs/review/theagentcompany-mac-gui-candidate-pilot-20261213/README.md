# TheAgentCompany 三道 Mac GUI 合成候选材料交接

日期：2026-12-13。此批仅为 Mac GUI 候选运行准备与安全传输记录，不代表任何产品已运行。

## 材料与边界

- 三道任务均为 `synthetic-local-0.1.0`：SQLite、会议表格、会议反馈。
- `product-inputs/` 有 3 个 prompt 和 7 个合成输入，共 10 个文件；没有答案、答案 manifest、scorer、校准样例、历史产物或凭据。
- [MAC-RUN-CARD-v2.md](MAC-RUN-CARD-v2.md) 规定每个 Harness × 任务独立空白会话、附件门槛、运行记录和停止条件；[MAC-CODEX-PILOT-PROMPT.md](MAC-CODEX-PILOT-PROMPT.md) 是发给 Mac Codex 的可复制指令。
- [mac-gui-pilot-matrix-v1.json](mac-gui-pilot-matrix-v1.json) 是条件矩阵，不是已满足边界条件的执行 allowlist。WorkBuddy 有既有越界读取证据，暂不提交；豆包工作与元宝也需逐 Harness 检查可见的工具/连接器边界。当前 GUI 隔离未验证，未启动任何产品。

## SSH 与传输

- 本机项目专用 SSH 配置：[ssh-config-mac](ssh-config-mac)，主机公钥记录：[mac-known_hosts](mac-known_hosts)。Mac 主机 ED25519 指纹 `SHA256:wSprhAwH1Yur5G3HWLAS9o4af6P2Euu6AdKJYwZTyFE` 与仓库中此前由用户在 Mac 端带外核对的指纹一致。配置指向用户专用私钥 `D:\temp\harness-eval-mac-ssh-20261209`，不含私钥内容，不更改全局 SSH 配置。
- 配置文件在本机和当前仓库克隆中持久存在；`ssh-config-mac` 当前未跟踪。换克隆/设备不会自动带过去，且其中的本机密钥路径只适用于本机。
- 首次只读目标检查确认目录不存在。首个压缩包的 `SHA256SUMS.txt` 使用 CRLF，Mac `shasum -c` 全部报文件名不可读。未据此验收；保留首目录和失败回执，不覆盖、不清理。
- 修正后改传新目录：`/Users/dlp--test/HarnessEval-Manual-Candidates-20261210/theagentcompany-mac-gui-candidate-pilot-20261213-v2/`。Mac 端 13 条文件哈希全部 `OK`，共 14 个文件（13 项被校验材料 + 清单），其中输入文件 10 个；接收目录文件清单与材料合同相符。
- 传输归档 `mac-gui-transfer-v2.tar.gz` SHA-256：`2c5661a6faac3cca947f484e2ae73b2470cdaeea83bf924918a42ff597f3845b`。归档不含 SSH 配置、known_hosts、答案、scorer、校准数据、Codex/DSH 产物或凭据。

## 当前状态与下一步

- Mac 侧材料：已传输并在接收端逐项验哈希。
- Mac 侧产品运行：0。没有可用的本轮 Mac Computer Use 控制接口；不能声称已创建对话或提交任务。
- 交给 Mac Codex 后，必须先执行操作卡中的边界预检。若不能证明产品当前不可读未上传评测材料，则在提交前阻塞该 Harness；不将缺失证据写成隔离通过。
- 每个有效候选产物回传后，由 Windows 评测侧核 run/session、哈希、完整性与 scorer 版本，再本地评分；官方分保持 null。
