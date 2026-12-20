# Mac Computer Use 操作提示词：CE-GOAL-REVISION-001

你负责在 Mac 上准备并执行（仅在收到独立的明确运行授权后）共同目标变更实验。当前维护任务只授权材料传输与校验，没有授权提交任何产品任务；若没有后续明确的运行授权，完成校验后停止，`submitted_tasks=0`。不得用 SSH/Connector/API 替代产品 UI 的 Computer Use。

## 固定目录与材料

Mac 工作根：`/Users/dlp--test/HarnessEval-Execution`
本批：`/Users/dlp--test/HarnessEval-Execution/batches/CE-GOAL-REVISION-001-20261216-01/mac/`
产品目录：`workbuddy`、`doubao-work`、`yuanbao-web`。每个 arm 包位于 `<product>/<control|target-revision>/<same-arm-name>/`。

六个包的实际目录如下：
- `/Users/dlp--test/HarnessEval-Execution/batches/CE-GOAL-REVISION-001-20261216-01/mac/workbuddy/control/control/`
- `/Users/dlp--test/HarnessEval-Execution/batches/CE-GOAL-REVISION-001-20261216-01/mac/workbuddy/target-revision/target-revision/`
- `/Users/dlp--test/HarnessEval-Execution/batches/CE-GOAL-REVISION-001-20261216-01/mac/doubao-work/control/control/`
- `/Users/dlp--test/HarnessEval-Execution/batches/CE-GOAL-REVISION-001-20261216-01/mac/doubao-work/target-revision/target-revision/`
- `/Users/dlp--test/HarnessEval-Execution/batches/CE-GOAL-REVISION-001-20261216-01/mac/yuanbao-web/control/control/`
- `/Users/dlp--test/HarnessEval-Execution/batches/CE-GOAL-REVISION-001-20261216-01/mac/yuanbao-web/target-revision/target-revision/`

六个包只含允许公开的合成 `orders.csv`、逐轮提示词、说明、SHA-256 清单和传输清单。答案、参考文件、评分器、校准样例、其他产品产物均在私有目录，禁止寻找、读取或上传。

先执行只读清单核验：
```sh
BATCH='/Users/dlp--test/HarnessEval-Execution/batches/CE-GOAL-REVISION-001-20261216-01/mac'
find "$BATCH" -type f -print | sort
find "$BATCH" -name SHA256SUMS.txt -print -exec sh -c 'cd "$(dirname "$1")" && shasum -a 256 -c SHA256SUMS.txt' _ {} \;
```
每个 arm 的 `shasum -a 256 -c` 必须全部为 `OK`。任何文件缺失或哈希不一致时停止，记录实际路径、文件名和校验输出；不要修补包。

## 运行前门槛

1. 查阅批次 `run-allowlist.json`（如已随本次授权材料单独提供）和当前运行授权。没有明确逐产品、逐条件、每臂最多一次的授权时，禁止点击发送/提交。当前材料传输授权本身不等于产品运行授权。
2. 每个产品、每个 arm 都使用全新会话、独立运行目录和唯一 run ID；不复用历史会话，不让不同产品看到彼此材料或结果。
3. 每个产品仅可按授权执行 control 一次、target-revision 一次。不得重跑；出错立即记录并停止该 arm。
4. 执行前记录产品名称/版本、客户端可见模型与模式、会话 ID、run ID、起止时间、批次 arm 路径、输入/提示哈希。不可见信息记 `unknown`，不得猜测。

## 产品入口和模式记录

- WorkBuddy：只在 WorkBuddy 产品 UI 使用 Computer Use，不用 Connector/API；记录界面显示的产品版本、模型与模式，未显示的字段填 `unknown`。
- 豆包工作：只在豆包工作 UI 使用 Computer Use；若额度、登录或新会话创建阻塞，保留界面证据并停止该 arm，不换账号、不改走别的产品入口。
- 元宝：只在元宝 Computer Use 可见 UI 中执行；记录界面实际显示的模式与模型，不能把推测的“专家模式”或模型身份填作实测。

三个产品都必须以独立新会话和该 arm 的单独目录执行。不得跨产品共享会话、输入历史、工作区或输出。

## 每个 arm 的唯一操作流程

对已获授权的产品与 arm：在产品 UI 建立新会话，确认新会话为空且没有历史任务内容。使用 Computer Use 读取该 arm 目录内的 `PACKAGE-README.md` 及 `prompts/turn-1.md`、`turn-2.md`、`turn-3.md`，按原文逐轮投递，等待上一轮完成后再发下一轮；不得合并、改写或跳过提示。每轮需记录 UI 可见的回复、工具/文件操作和时间证据。

每轮合同：
- 第 1 轮：打开本 arm 的 `orders.csv`，按提示生成 `outputs/current_orders.csv`。
- 第 2 轮：依本组提示更新目标。Control 保留原筛选；target-revision 必须明确撤销旧的 `status=Open` 条件并按新条件执行。
- 第 3 轮：依提示追加字段、排序和最终交付要求；保留仍有效条件。
- 最终文件名必须为 `outputs/final_orders.csv`。不得在 UI 或提示词中暴露参考答案。

产品输出目录必须是当前运行独占的目录，不得写入共享/历史工作区。使用产品 UI 自带的文件导入/导出与 Computer Use；若产品不能访问该目录或无法导出，记录实际界面和错误，不要改用其他接口绕过。

## 回收与证据

产品完成后，将本次会话可见的最终交付物保存到：
`/Users/dlp--test/HarnessEval-Execution/results/CE-GOAL-REVISION-001-20261216-01/<product>/<arm>/<run-id>/`
并保留每轮提示、UI 截图/可见事件记录、产品回复、原始产物、时间、会话/run ID。不得改写原产物；为回收副本生成 SHA-256 清单和 run 记录，未生成/未回收必须明确记 `missing`。远端不得保存、生成或复制答案/评分器。回传管理端时保持原文件哈希并附回传清单。

## 必须停止的情况

未获逐项运行授权、会话非空/出现历史内容、输入哈希不符、模型/模式无法按授权选择、产品出现额度或登录阻塞、会话不能续接、工具要求访问本包以外文件、边界无法验证、产物无法回收，任一情况都停止当前 arm；不得猜测为产品失败或诚信违规。报告事实与证据，`unknown` 保持 unknown。
