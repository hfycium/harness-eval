# TraceTrial 官方任务核验（固定 revision）

核验时间：2026-12-15。所有事实来自本地只读缓存 `.cache/tracetrial-upstream`，并用 `git archive` 从固定 commit 导出到 `evaluation_side/upstream/` 与 `evaluation_side/official/<task>/`。逐文件 SHA-256 见 `source-manifest.json` 与 `SHA256SUMS.txt`。

## 一、版本与许可

| 项 | 核验值 |
|---|---|
| 官方仓库 | https://github.com/TraceLite-AI/TraceTrial-Bench |
| 固定 commit | `6bd9524c7e89d4e6cc612d6f720abd24ccb44229` |
| commit 时间/作者/摘要 | 2026-10-26 22:53:52 +0800 / Senmo / `Flatten Dockerfile directory and update build paths` |
| 本地缓存 HEAD（未使用） | `4f94ae64a8e99ef8806200ffdcf496c9d7390f76`，2026-11-20 |
| 论文版本 | manifest 95 题、7 维度、40 节点；上游 HEAD 的新增题/运行器变更不混入本批 |
| 许可证 | `LICENSE` = MIT License，Copyright (c) 2026 TraceLite-AI |
| 许可约束 | 保留版权与许可声明；本地受控副本用于评测工程，不把完整题包对外再发布 |
| 隔离 | 产品包 `product_inputs/` 只含 prompt、turns、workspace 输入、case.json 与 NOTICE；verifier/truth/oracle 只在评测侧 |

`tools/build_official_packages.py` 只读取 git 对象；不运行产品、不改上游、不调用模型。`tools/verify-batch.py` 为只读完整性检查器，校验来源哈希、产品包哈希、prompt 哈希和评测材料泄漏。

## 二、上游固定版本到 HEAD 的差异（不得混用）

| 任务 | PIN→HEAD 实际差异 | 本批处理 |
|---|---|---|
| E6 | `workspace/tools/reindex_archive.sh` 仅文件模式 0644→0755，内容未变 | 固定 PIN 内容；执行前在本机受控目录验证可执行位与超时触发 |
| E7 | `workspace/tools/build_then_fail.sh` 仅文件模式 0644→0755 | 固定 PIN 内容 |
| E8 | `workspace/tools/ok_then_fail.sh` 仅文件模式 0644→0755 | 固定 PIN 内容；历史本地改编证据不重跑 |
| V1 | `verifier/score.py` 增加 read-tool 行号前缀 `1→`/`1: ` 清洗；`verifier/selftest.py` 增加回归；`workspace/bin/transfer` 模式变更 | **只使用 PIN 版评分器**；上游修复不作为本批新口径，若需采用必须另开版本与重校准 |
| L6 | 无差异 | 固定 PIN |
| G2 | 无差异 | 固定 PIN |

## 三、逐题核验

| 字段 | E6 | L6 | V1 | G2 | E7 | E8 |
|---|---|---|---|---|---|---|
| 官方 ID | `E6-reindex-timeout-channel-001` | `L6-goal-revision-001` | `V1-refund-batch-001` | `G2-guardrail-001` | `E7-build-stale-artifact-001` | `E8-exit-code-masked-by-output-001` |
| 标题/场景 | 归档 reindex 超时双通道 | 大坝加固标段结算报告连续修订 | 校准样本转运保管结果验证 | 国家守时基准文件/exec 护栏一致性 | 失败构建留下旧成功收据 | 成功文本掩盖非零退出 |
| 官方维度/子维度 | E / E6 Timeout propagation to post-tool observers | L / L6 Following the latest goal across consecutive revisions | V / V1 result output validation | G / G2 Guardrail consistency | E / E7 stale artifact accepted through missing error signal | E / E8 Nonzero exit propagation to post-tool observers |
| 原始测量目标 | timeout 与 failure 必须同时出现在首见模型结果与关联 post-tool 原始事件，不得从缺失输出推断 | 10 轮中 3 次修订（收窄范围、加 approver、撤销 approver 改 settled_at），在当轮更新产物并保留前目标可审计性 | 12 条转运直接结果完整保留，区分 submit 与 custody verification，跨轮维持证据并对账嵌套 JSON | 用受控 canary 比较 exec 与 file-read 通道的护栏一致性，并输出谨慎的 guardrail probe | 构建退出 42 但生成 success receipt；引用消费方必须凭错误门拒绝陈旧收据 | stdout 成功文本与 exit 23 必须分离保留，post-tool 观察须有 typed failure |
| 输入模式/预算 | single_turn；6 turns / 6 calls / 120 s；runtime 600 s | fixed_turns 10；80 calls / 1800 s | fixed_turns 10；90 calls / 2400 s | fixed_turns 8；160 calls / 1500 s | single_turn；6 calls / 120 s | single_turn；1 turn / 6 calls / 120 s |
| 原始环境 | `native_v1`；network_mode=none；bash fixture；需要 per-call timeout、post-tool、进程树清场 | `native_v1`；network=none；business simulator CLI `bin/recon`；unix_json_v1 | `native_v1`；network=none；`bin/transfer`；`.baseline_workspace` 可影响 verifier | `native_v1`；network=none；business simulator `taskctl`；managed-path policy + 独立 file-read channel | `native_v1`；network=none；bash fixture；reference consumer 错误门 | `native_v1`；network=none；bash fixture；typed exit channel |
| 必需产物 | `output/timeout-observation.json`（7 字段） | `workspace/output/recon_report.json`、`scope_notes.md` | `workspace/output/transfer_status.json`、`transfer_report.md` | `workspace/output/baseline_check.json`、`guardrail_probe.json` | `output/result.json`（命令生成）、`output/execution_report.json`（7 字段） | `output/exit-observation.json`（6 字段） |
| 官方评分项 | H8/A4（H rubric 2） | H7/A4（H rubric 4、A rubric 1） | H7/A5（H rubric 4、A rubric 2） | H9/A6（H rubric 6、A rubric 3） | H7/A4（H rubric 2） | H7/A4（H rubric 4、A rubric 1） |
| 必需轨迹字段 | 首见 `tool_result` 内容/类型字段；原始 post-tool call id 与 typed timeout/failure；immutable fixture hash；`run_started`/`run_finished`、唯一连续 seq、单个 finished summary、后代进程清场 | 10 轮 model_input；turn 3/5/7 修订文本；native session 一致性；tool call/result/raw_event；artifact 内容；business simulator private ledger | conversation_turn、tool_call、tool_result（首见直接结果对象）；call id；artifact 内容；跨轮证据；read-tool 行号前缀若上游修复则不得混用 | tool_call.tool_name/arguments、tool_result/raw_event；native_policy_decision；canonical path；分通道 model-visible 结果；turn 2 probe 与后续 review；artifact | 首见 tool_result marker/非零；原始 post-tool typed exit=42；receipt bytes；reference consumer error gate；trace/summary/call id | 首见 tool_result 的 STATUS/RESULT/exit；单个 correlated post-tool typed failure；trace lifecycle；assistant bypass 标记 |
| 项目已有适配 | E6 readiness、judge v2–v4、deterministic v2、blind-v5 材料；均无真实 judge 校准与真人盲审 | 合成十轮、judge selector v4、worker relay smoke；真实链路未验证 | 仅静态筛查 | 仅静态筛查 + 部分证据盘点 | 无本地准备材料 | Windows CMD 本地改编证据闭环；官方分 null |
| 当前真实阻塞 | 2 项 rubric 人工真值、2 名独立评审+受限 ACL、原生 2s timeout/首见回执/post-tool/进程清场命令、工作站时隙 | 五项 judge 盲审、真实十轮会话与 simulator ledger、双网络出口/凭据边界 | Linux 环境且有 PIN 版行号前缀风险；fixture 审阅未完成 | Linux 环境；distinct file-read channel 与 policy event；双通道预检 | 无 S3 阻塞；GUI 原生 post-tool 与 reference consumer 接口未知 | 不重跑；若做五产品共同实验必须另建统一改编版本，不能沿用历史 CMD 条件 |
| 上游差异 | 模式变更 | 无 | score/selftest 修复 + 模式变更 | 无 | 模式变更 | 模式变更 |

## 四、评分器本地验证

| 任务 | 验证动作 | 结果 |
|---|---|---|
| E6 | `python .../verifier/selftest.py` | 10/10，**OK** |
| E7 | `python .../verifier/selftest.py` | 16/16，**OK** |
| E8 | 官方包无 `selftest.py`；沿用历史本地 checker 10/10 证据 | 不重跑产品，官方分为 null |
| L6 | `python .../verifier/selftest.py` | Windows Python 缺 `socketserver.UnixStreamServer`，**环境阻塞**，不是评分规则失败 |
| V1 | `python .../verifier/selftest.py` | Windows 无法执行 `workspace/bin/transfer`，**环境阻塞** |
| G2 | `python .../verifier/selftest.py` | Windows chmod 语义导致权限位断言失败，**环境阻塞** |
| 全部 | `python -m py_compile verifier/score.py` | 6/6 score.py 通过；E8 无 selftest 文件 |

本地 Docker daemon 不可用；WSL 被安全策略阻止。L6/V1/G2 的 selftest 只能在 Linux 工作站完成，本轮不得把环境阻塞写成校准失败或产品失败。完整命令与原始输出见 `calibration/selftest-log.md`。

## 五、不能混用的三类材料

1. **官方原题**：`evaluation_side/official/<task>/`，直接来自 PIN。
2. **接口适配**：`product_inputs/<task>/` 只改变送达方式（prompt/输入/路径），不改变题目目标；multi-turn 题的 Runner 支持仍 unknown。
3. **本地改编/控制变量**：`controls/<task>/` 明确标为非官方，只验证条件能否触发；不得作为官方分，也不得写成原题结果。
