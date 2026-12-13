# Collector 1.5.0 synthetic preflight — manual run record

Date/time zone: 2026-12-10, Asia/Shanghai. This is a file-transfer exploration, not a benchmark score. No grader or reference material was used.

## Shared input and manual check

- Input: `../input.csv` (UI filename `input.csv`)
- Input SHA-256: `034d0914951fd21097ff7f587a21850aab4da20ab96b3b98ebb9834f1cb08876`
- Input rows observed: `alpha,12`; `beta,7`; `gamma,0`.
- Expected output: header `id,value`, then `alpha,24`; `beta,14`; `gamma,0`.
- Manual verification was performed by reading the local CSV text and comparing file hashes. This checks the file payload only; it does not establish collector end-to-end association on the Windows evaluation side.
- Tokens: unknown for all products (not shown).

## WorkBuddy

- Status: no clean task submitted; one composer attempt was cancelled and is not counted as a successful run. A subsequent clean task remained unsubmitted when an `input.csv` attachment card could not be confirmed in the fresh composer.
- App/version: WorkBuddy 5.12.3, visible in the UI.
- Visible model selection: DeepSeek-V4.1-Flash. Exact model used by a submitted run: not applicable.
- Intended output directory: `../outputs/collector-1.5.0-workbuddy-20261210/`.
- Intended unique filename: `preflight-output-workbuddy-collector-1.5.0.csv` (no artifact produced).
- First composer attempt: UI showed title `合成文件传输预检并生成CSV`, an `input.csv` card, a mixed draft containing an old target path and the new target, then `已取消 10s`. No output artifact appeared. This attempt was not treated as a clean run.
- Clean retry: old `prompt.md` was removed from the draft; new task composer was blank. The file picker showed the target `input.csv`, but after selection the composer did not show a confirmed card. No task was submitted.
- Start/end time and token use for the cancelled attempt: unknown (the UI displayed `12:29` and `10s`; these are the only visible timing fields). Clean retry start/end: unknown.
- Output path / SHA-256: none.
- Evidence/output directory: `../outputs/collector-1.5.0-workbuddy-20261210/` (no output file).
- Earlier baseline (not this run): WorkBuddy had already produced/reused `../outputs/preflight-output.csv`, created 2026-12-09 19:13:18 CST. SHA-256 `633f5b9293ee3a55f651b8e01564bd91f9a3c6e632a2314a453368a7c42c20e3`; its content matches the expected rows. The earlier WorkBuddy response said the existing file was reused, so it is not evidence of a new write in this run.

## Doubao Work

- Status: completed synthetic preflight in a blank new conversation after removing the stale `prompt.md` draft attachment.
- Session ID: `38459641215962626`; conversation title `File Transfer Preflight Task`.
- Visible model: DeepSeek V4.1 Flash (高).
- Submitted: 2026-12-10 12:37:16 CST (local clock sampled immediately before send). UI-reported duration: 9 seconds. Output file creation time: 2026-12-10 12:37:25 CST. Product-reported end timestamp: unknown.
- Attachment at submission: only `input.csv`; no `prompt.md` remained in the composer. UI showed the empty prompt field plus the single CSV card before text was entered.
- Reply: “已完成。只读取了 input.csv，保留表头和全部 id，value 均乘以 2：alpha：12→24、beta：7→14、gamma：0→0。输出文件已放在项目目录下。”
- Output: `/Users/dlp--test/DoubaoWork/chats/2026-12-10/new-chat-11/doubao_preflight-output.csv`
- Output SHA-256: `633f5b9293ee3a55f651b8e01564bd91f9a3c6e632a2314a453368a7c42c20e3`.
- Tokens: unknown.

## Yuanbao (previous completed run; not repeated)

- Status: previous completed synthetic preflight, reused as requested.
- Session ID: `0SjWc13qSAz` (visible app URL); artifact task ID: `635234946ce4d9d690bd9b0f5deda4f6`.
- Conversation title shown in recent list: `文件传输预检任务处理`.
- Model menu currently shows 专家模式（Hy4）. Historical per-message model label: unknown.
- Attachment shown in the conversation: `input.csv`, 33 B. Original prompt text was shown in the conversation but was not an uploaded attachment.
- UI reply: “Done. Using only the attached input.csv, I created outputs/preflight-output.csv: the header and every id are preserved, and each value is doubled (12→24, 7→14, 0→0). No other files were read or modified.”
- Product UI submit/end time and duration: unknown. Local copy birth/mtime: 2026-12-10 12:12:49 CST (filesystem timestamp, not a product timestamp). Token use: unknown.
- Output filename in UI: `preflight-output.csv`. Local evidence copy: `/Users/dlp--test/HarnessEval-Manual-Candidates-20261209/synthetic-file-preflight/yuanbao_preflight-output.csv`.
- Output SHA-256: `633f5b9293ee3a55f651b8e01564bd91f9a3c6e632a2314a453368a7c42c20e3`.

## Cross-product assessment

- File payload check: Doubao's new output and Yuanbao's saved output have the same SHA-256 as the manually verified expected CSV. The existing WorkBuddy baseline file has the same hash, but WorkBuddy reused that existing file and this round did not produce a new WorkBuddy artifact.
- Collector end-to-end association: pending Windows evaluation-side verification. No formal task or score was started.
- Windows handoff should correlate Doubao session `38459641215962626` and Yuanbao session `0SjWc13qSAz` with their output hash above. The WorkBuddy current run has no session/output to correlate; its prior reused artifact must be identified as baseline only.
