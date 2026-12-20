# Mac 只读回报包（Worker1，2026-12-15）

## 待人工执行

| ID | 操作 | 当前证据 | 执行约束 | 回报后处理 |
|---|---|---|---|---|
| MAC-W1-01 | 从 Mac 原始来源重新导出两份被乱码覆盖的准备文档 | 本地 `README.md` SHA-256 `4781e5ac5d34699aadbaf93084f48edabc5d47ecc086abb62747eec02115dcb8`，369 B；`MAC-RUN-CARD.md` SHA-256 `37ff735aed2c68afef9376f8411047273db629f8044e5de7fe03004e7dbf475d`，1,379 B；两者 UTF-8 解码后分别有 193/581 个 `?`、0 个 CJK 字符。正确的 `MAC-RUN-CARD-v2.md` SHA-256 `9a2ddbb665c7927ea057dc4511835321c0b864d6efc78f9089587a39a55401dd`，是另一个版本，不能替代旧卡。 | 只从 Mac 已有原始副本复制/导出到新文件；不覆盖或修复本地历史件、不从 v2 反向重建旧版、不运行产品。返回时记录 Mac 源路径、导出时间、UTF-8 编码、字节数和 SHA-256。 | 收到后写入独立 `recovered-source/` 子目录；对照原文件版本与哈希后更新中文证据链接。若 Mac 无原始副本，明确报告缺失，不自行重写历史内容。 |
| MAC-W1-02 | 只读查看元宝股票分析会话 `0SmdzW07yR3` 终态 | 2026-12-12 执行端回报：截至 2026-12-11 23:06:34 仍处理中，无最终回复/产物；当时无法读取 UI。12/11 Mac pending CSV 另记元宝“未尝试”，批次归属冲突待核。 | Mac 桌面打开既有会话，只读记录当前可见状态和观察时间；不发送消息、不提交/重试、不启动其他会话、不改任务、不下载或编辑文件。保留观察到的模型/模式冲突，不推断。 | 若仍处理中或不可见，维持 `unknown` 和未评分；若有完成回复或文件名，仅记录可见事实并等待评测侧取证授权，禁止据此直接评分。 |

## 已有提示词，不要重复发送

565-19 WorkBuddy 三例与 TheAgentCompany 会议表格/反馈六例的只读边界预检已经通过既有人工提示词流程交给 Mac Codex。现有提示词路径：`~/HarnessEval-Manual-Candidates-20261214/mac-followup-20261214/MAC-CODEX-PROMPT-20261214-v1.md`。本包不重发该预检，不授权任何产品任务；期望回报 `submitted_tasks: 0`。

## 可直接复制给 Mac 执行者的提示词

```text
请只完成 MAC-W1-01 与 MAC-W1-02 的只读回报，不启动任何 Harness/产品任务。

MAC-W1-01：在 Mac 上查找这两份文件的原始、可读副本：
- mac-workbuddy-565-19-local-adaptation-prep-20261213/README.md
- mac-workbuddy-565-19-local-adaptation-prep-20261213/MAC-RUN-CARD.md

请将找到的原始文件以 UTF-8 复制/导出为新文件，不要覆盖现存文件，也不要从 MAC-RUN-CARD-v2.md 反向改写旧卡。记录每份文件的 Mac 源路径、导出时间、字节数、SHA-256，并确认内容是否有完整中文且没有问号替换。若找不到原件，报告找过的路径和结果，不要重写或猜测内容。

MAC-W1-02：在 Mac 桌面打开已有元宝会话 0SmdzW07yR3，只观察当前 UI。记录观察时间、可见终态/状态文字、是否有最终回复、是否列出可下载产物（只记文件名，不下载）。不要发送消息、提交、重试、改变任务、切换到新会话或下载/编辑文件。如果无法打开或状态不可见，记录 unknown 和具体错误。

严格约束：总 submitted_tasks 必须为 0；不要把 AI 或机器检查写成真人复核；不要改历史评分或 Dashboard，不要合并两个相矛盾批次。只回报事实、源路径与 SHA，不做分数或准入裁决。

回报 JSON：
{
  "task_id": "W1-20261215-MAC-READONLY",
  "submitted_tasks": 0,
  "documents": [
    {"path": "README.md", "source_path": null, "export_path": null, "exported_at": null, "bytes": null, "sha256": null, "utf8_cjk_ok": null, "missing_reason": null},
    {"path": "MAC-RUN-CARD.md", "source_path": null, "export_path": null, "exported_at": null, "bytes": null, "sha256": null, "utf8_cjk_ok": null, "missing_reason": null}
  ],
  "yuanbao_stock_session": {"session_id": "0SmdzW07yR3", "observed_at": null, "visible_status": "unknown", "final_reply_visible": null, "artifact_names_visible": [], "error": null},
  "actions_taken": ["read-only viewing and source-file copy only"]
}
```

下一负责人：Mac 操作者执行并回传；Worker1 核验文件哈希与状态，不改写原始记录；主对话验收任何批次归属变更。
