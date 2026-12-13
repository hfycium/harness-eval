# Mac 元宝 283-7 候选运行准备

日期：2026-12-11

本次只准备元宝专家模式 tc1–tc3。源材料来自 `runs/review/283-7-mac-input-handoff-20261210/`，三例 input/prompt 哈希与 manifest 一致；新包再次逐项复核通过。包不含答案、case.json、评分器或旧产物。

选择理由：283-7 是矩阵展开类候选，三实例校准均通过，适合补全一个尚缺 Harness 的候选矩阵。先前元宝 tc1 曾返回无效 XML，本次 tc1 必须用独立空白会话重新运行；不把旧回执当结果。WorkBuddy 以前能读取授权目录外文件，本轮不跑。DSH 由工作站运行。

不纳入本包：469-9 在选题记录中仅为低区分度基础候补，不为填面板格而运行；565-19 语义/提示仍待确认；TheAgentCompany stock-analysis 的评分缺视觉与语义校准，当前不能产出可解释最终分。160-6 的元宝已有 3/3 单例分，缺项是 DSH；WorkBuddy tc3 受隔离问题阻塞。

## 包内容与校验

- `tasks/spreadsheetbench/283-7/tc1..tc3/{input.xlsx,prompt.md}`：共 6 个冻结文件。
- `MAC-INPUT-SHA256SUMS.txt`：六项 SHA-256，均与原 manifest 匹配。
- `MAC-RUN-CARD.md`：逐例操作与证据要求。
- 未在本机生成产品产物或评分。

本批传输使用独立受限 SSH key，具体授权行见 `SSH-TRANSFER.md`。传输归档的 SHA-256 由主对话核验并回报；Mac 解压后先按清单核验。已有 Mac SSH 授权条目固定导出 269-43 的三份产物与运行记录，只能用于该固定回传命令，不能推送新题包；新题包需通过已有可信文件传输方式送到 Mac。