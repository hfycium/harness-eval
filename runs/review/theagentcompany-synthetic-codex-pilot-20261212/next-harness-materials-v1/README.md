# 后续 DSH / Mac 候选材料

材料仅含三个 `synthetic-local-0.1.0` 任务的 `prompt.md`、合成输入和 Runner case wrapper。没有答案、answer manifest、scorer、校准样例、Codex 产物或历史运行。SHA-256 见本目录 `SHA256SUMS.txt`；逐题基线与本批 Codex 结果见上级 `pilot-allowlist-v2.json` 和 `pilot-evidence-index.json`。

## 本地候选结果与下一步

Codex 容器 pilot 三题分别为 SQLite 12/12、会议表格 2/2、会议反馈 4/4，均是本地补充分，不是官方 TheAgentCompany 成绩。三题完成度可用于有限的文件/工具能力对照；但会议表格任务主要是本地检索后复制文件，会议反馈使用固定聊天转录，两者没有真实云盘或 Rocket.Chat/NPC 服务交互。SQLite 需要构建与查询数据库，适合作为首选工具链比较题。建议先从 SQLite 开始，再测会议反馈；会议表格作为低复杂度交付基线。

## DSH 工作站材料

- 文件在 `dsh-workstation/`。
- 工作站只读检查确认存在 DSH 隔离 Runner 文件，Docker 镜像 `harness-eval-dsh:bookworm` 的 ID 为 `sha256:ceadcfaa486e1a7ec016ca01c54eb85479c6053fa3a88ca66eb28bb5fcd9b540`。
- 本轮未启动 DSH。未来每题必须用 `automation开发/isolation/run-dsh-task-with-preflight.mjs`，并且每次单独完成 `boundary_holds` 后才能运行；不能用宿主直跑或旧的 DSH 结果替代。当前工作站检查只证明镜像与 Runner 文件存在，没有证明题目包同步完成或 DSH 环境 smoke 已通过。
- DSH 的题目 case wrapper 与输入放在同一根目录；wrapper `pilot-cases/*.json` 的 `product-inputs/...` 相对路径无需改写。

## Mac 三产品操作卡

- 文件在 `mac-gui/`，供 WorkBuddy、豆包工作、元宝专家模式分别使用。
- 每个“产品 × 题目”都开启一个全新空白对话。上传该题 `prompt.md` 和 `inputs/` 下的全部文件；会议表格题需 4 个输入文件，SQLite 题需 2 个，会议反馈题需 1 个。不要附带 case wrapper、清单、答案、评分器或历史产物，也不要在文件之外另补文字提示。
- 提交前确认附件卡片数量和文件名；缺任一项就停止该实例，不带残留附件重试。记录会话 URL/ID、界面可见模型和模式、开始/提交/结束时刻与界面计时。下载后按产品和题目分目录保存，绝不覆盖其他运行；核 SHA-256 后回传评测侧评分。
- 该包是材料准备，不是 Mac 执行授权。隔离边界、联网条件和多个产品结果串线仍须另行验证；界面回执不等于完整产品内部轨迹。

## 执行范围

本目录不包含 Mac/DSH allowlist。是否开始 DSH 和 Mac 三产品比较，仍需主对话根据单次 Codex pilot 证据作人工准入决定；所有分数必须继续标为 local synthetic adaptation，不能自动升级为正式/官方分。
