# Mac v3 传输状态

- 状态：SQLite 首轮三例已运行、回收并评分；另外两题尚未提交。
- 来源包：`mac-gui-transfer-v2.tar.gz`，批次输入/prompt 内容未修改。
- 远端目录：`~/HarnessEval-Manual-Candidates-20261213/crossharness-synthetic-pilot-20261213-v3/`。
- 传输方式：仓库现有 SSH alias `harness-eval-mac`；远端用户 `dlp--test`；host key 由现有 `mac-known_hosts` 校验。未读取私钥内容。
- 远端 `tar -tzf` 检查通过；解包后 `shasum -a 256 -c MAC-SHA256SUMS.txt` 共 11 项全部 OK。
- 传输归档 SHA-256：`644c0acdd3472ff1a6921afb316cf6cca8160ab3ca58a2864f79f6985d90186c`；Mac 收到的 `package.tar.gz` 与本机一致。产品输入文件共 10 个。
- 三例 local run：WorkBuddy `workbuddy-20261213-134053`（无客户端 session ID）；豆包 `doubao-work-20261213-134053` / session `38460099611936770`；元宝 `yuanbao-20261213-134053` / session `0SmdzW07yR4`。回传 17 项 manifest 核验通过；三份 DB hash 与 Mac 自报值匹配。
- 固定 synthetic-local scorer 0.1.0：三例均 12/12；官方分 null。Mac 原始产物、脚本、run-record 和评分 JSON 均保存在 `mac-return-v3/`，不覆盖历史 run/score。
- 会话级隔离未验证，诚信 `not_verified`；本批没有观察到具体越界读取，但没有完整工具/网络轨迹。Token 未记录；网络状态未记录。模型/模式与入口的差异见逐例 run-record。
- 下一步：主对话验收三条候选分，再决定会议表格与反馈题是否继续；逐例新会话并回收后评分。
