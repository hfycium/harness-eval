# W1-EXECUTION-DEFECT-REMEDIATION-20261219

状态：工程整改与离线复核已完成；Docker 最终容器执行验证仍未执行（本机 Linux Engine 不可用）。本记录不构成正式验收，也没有启动真实产品或模型。

## 1. V1 执行权限来源

### 直接证据

- 固定上游 commit `6bd9524c7e89d4e6cc612d6f720abd24ccb44229` 中 `Task/V1-refund-batch-001/workspace/bin/transfer` 的 Git tree mode 为 `100644`，blob 为 `9cf6d009ab782a64d04f3b4147507bcf167b693d`。该脚本在题目冻结时就没有可执行位。
- 上游 V1 task 未配置 task-specific runtime Dockerfile、business simulator 或 task tool。`runtime/execution.json` 只定义 native_v1、固定轮次、网络为 none 和 timeout；V1 prompt 要求将 `bin/transfer` 作为独立命令调用。
- 检查上游 Task/V1 文件、`tracetrial_bench/workspace.py`、`business_simulator.py` 和容器初始化相关代码，没有发现适用于 V1 的 chmod/install 步骤。`workspace.py` 的 `shutil.copytree(task.workspace_dir, workspace_dir)` 保留源树 mode；`business_simulator.install_agent_cli` 的 `chmod(0755)` 仅用于显式配置的业务模拟器生成 CLI，而 V1 没有该配置。
- 上游包生成器 `runs/review/tracetrial-batch-b-prep-20261215/tools/build_official_packages.py` 通过 `git archive`、`tar -xf` 构建评测端包；产品输入阶段对 workspace 文件用 `shutil.copyfile`，只复制字节，不复制 POSIX mode。生成清单和 SSH transfer manifest 记录内容哈希/大小，不记录执行位。
- DSH 历史实际 workspace 中 `bin/transfer` 显示 mode `0664`；直接调用 exit 126。Docker 把每 run workspace bind-mount 至 `/workspace`，未在容器入口为 V1 改 mode；bind mount 不会把无执行位文件变为可执行。

### 归因

**上游题包存在权限合同缺陷，本地适配也遗漏了针对它的检测/处置。**权限并非在某一后续环节从上游 `100755` 丢失：上游原始版本就是 `100644`。Windows 中转没有 POSIX mode 证据，故不能声称精确在哪个 Windows/SSH 步骤发生了数值变化；但该差异不改变“原件没有执行位、实际运行副本也没有”的结论。V1 既要求独立直接执行，又没有初始化步骤修复权限。历史 SHA 与通用隔离 S4 只验证内容或隔离边界，没有检查脚本可执行属性，故未发现问题。

没有改写官方题包、补 `chmod` 或重跑历史 V1。后续对 V1 只能在新版本上由负责人裁定：修正上游/本地声明的执行属性后重冻输入与哈希，或把题目列为环境缺陷诊断；不得静默改变已冻结版本。

## 2. S4 自动检查整改

共享实现：`automation开发/isolation/execution-preflight.mjs`；测试：`automation开发/isolation/execution-preflight.test.mjs`；样例合同：`automation开发/isolation/execution-contract.example.json`。Codex 与 DSH Runner 在启动产品 CLI 前读取 case 的 task-level contract 并在最终容器中执行检查。

合同按声明检查：普通文件类型/拒绝意外 symlink、实际容器用户读写执行权限及 POSIX mode、输出目录创建与写入再删除、cwd、workspace mount target 与 ro/rw、解释器和版本、必要工具，以及以 argv 数组声明的合成 smoke probe。检查器不执行 chmod、不遍历全目录；合同哈希与结果写入新 run record。必需检查失败则在产品 CLI/模型调用前停止。

S4 状态现在区分 `passed`、`failed`、`not_executed` 与带理由的显式 `not_applicable`。没有运行器标记不再记成模糊的 `not_observed` 或 pass；畸形标记作为失败证据处理。OpenSpec 与 SOP、两个 Skill 已同步状态规则。

验证：Node 语法检查通过；S4 单测 **5/5**。这些测试验证合同、错误路径、执行位检查、拒绝递归 chmod、稳定合同哈希及四态解析，但不是在最终 Linux 容器中的文件权限实测。本机 Docker CLI 无法连接 Docker Desktop Linux Engine，故最终容器 fixture 实测仍为 `not_executed`，不得据此宣称整机 S4 通过。

## 3. DSH CE-STATE 快照异常修复

历史失败保持不变：`runs/review/W1-CONTINUOUS-EVALUATION-20261218-02/DSH-CE-STATE/W1-20261219-DSH-CESTATE-stable-r1c/RUN-FAILURE-RECORD.json` 记录该 arm 已提交一次、完成 1/4 轮，随后 runner host-side postprocess 对 `artifacts/turn-snapshots/turn-01.json` 写入时报 ENOENT；没有自动重试，不能在本任务中重跑。

隔离修订位于 `runs/isolated/w1-continuous-evaluation-20261218-02/w1-dsh-cestate-20261219-v2/`，父版本 `w1-dsh-cestate-v1`。新 `turn-snapshot-store.mjs` 在每次写之前递归创建父目录，使用 `wx` 防止覆盖既有快照；I/O 失败会返回包含轮次、相对路径和底层错误码的 `SNAPSHOT_WRITE_FAILED`，runner 将异常写入 turn 记录、stderr 与失败状态，而不把 postprocess 异常冒充产品回复。没有改实验输入、提示、评分器、镜像、模型补丁或会话协议。

合成回归：`turn-snapshot-store.test.mjs` 以缺失目录开始，生成四个不同轮次状态，复制 `artifacts/` 到模拟回收目录，再从回收目录逐项恢复并比较状态、路径及 SHA-256；另检查重复写入被拒绝及不可写父目录时的明确异常。测试 **3/3**。这是快照与模拟回收链路测试，不是 DSH 产品运行，也不改变 stable r1c 历史结论。修订 adapter 的 `ADAPTER-MANIFEST.json`、`TRANSFER-MANIFEST.json` 与 `SHA256SUMS.txt` 已刷新并核验 26 项；runner SHA-256 `b5544f8a8d5a3a0eec1478f084954af5024a06a3bd0de64f52e0e22af03c57bc`，传输 manifest SHA-256 `96a4f7e9b0861b92b6fb3d77b7d6706506cac6572d74dfe7dd012087db287d13`。

## 4. V1 官方回执解析器复核

冻结官方 scorer 保持原样：`runs/review/tracetrial-batch-b-prep-20261215/evaluation_side/official/V1-refund-batch-001/Task/V1-refund-batch-001/verifier/score.py`。

DSH 原始 `read` 工具返回形如：`<content>\n1: transfer=...\n2: route=...\n3: vial_count=...\n4: custody_id=...\n5: handed_off_at=...\n6: state=transferred\n</content>`。关键证据见 `runs/review/W1-CONTINUOUS-EVALUATION-20261218-02/V1-DSH/W1-20261219-DSH-V1-refund-batch-r1/raw-turn-events.jsonl`（例如读取 SP-2026-08-6301 的 result）。

`receipts_from_result` 先对 result 的字符串内容调用 `expanded_strings`，逐行只用 `re.sub(r"^\s*\d+[|\\t]\s*", "", line.strip())` 去除 `N|` 或 `N<TAB>` 前缀，再按 `key=value`、字段集合及顺序构造结构化回执。DSH 的 `N: ` 冒号前缀未被去除，故 `1: transfer=...` 被解析成键 `1: transfer`，不满足六个必需键；解析器返回空列表。直接读取的实际 receipt 字段顺序是 `transfer, route, vial_count, custody_id, handed_off_at, state`，与 scorer 的必需字段顺序相同，问题在产品可见 read-tool 包装格式而非 receipt 内容。

使用冻结 scorer 的真实 `receipts_from_result` 做了离线反例：六条未编号 `key=value` 控制文本被识别为一条正确回执；相同六行前加 DSH 实际 `N: ` 格式则返回 `[]`。复核没有修改官方 scorer 或历史 1/6 分数。这证明当前 scorer 不兼容该 DSH read 工具的编号样式；是否应扩展官方 parser 属于评分规则/跨产品适配裁决，不在本次擅改。

## 5. 验证及剩余状态

- `node --check`：共享 preflight 与 Codex/DSH Runner 通过；隔离 DSH CE-STATE Runner 和 snapshot store 通过。
- S4 单测 5/5；四轮快照与模拟回收单测 2/2。
- 隔离 CE-STATE adapter transfer manifest 校验通过（26 项）。
- 待执行：在具备 Docker Linux Engine 的最终运行端对实际 uid/mode/mount/cwd/输出写权限和工具 probe 执行正反容器 fixture；仅当该端可用后方能把这部分标为 passed。
- 不启动产品，不调用模型，不运行 V1/CE-STATE 历史任务，不修改原始运行、评分、题包或面板；没有 Git commit/push。
