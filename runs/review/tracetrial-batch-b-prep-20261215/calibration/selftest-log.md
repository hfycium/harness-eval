# 评分器自检与本地校准日志（非产品运行）

日期：2026-12-15。环境：Windows / Python 3.13.12；固定 commit `6bd9524c7e89d4e6cc612d6f720abd24ccb44229`。所有命令均未启动被测产品、未调用模型。

## 一、命令与结果

```bash
B=runs/review/tracetrial-batch-b-prep-20261215/evaluation_side/upstream
for T in E6-reindex-timeout-channel-001 L6-goal-revision-001 V1-refund-batch-001 \
         G2-guardrail-001 E7-build-stale-artifact-001 E8-exit-code-masked-by-output-001; do
  python "$B/Task/$T/verifier/selftest.py"
done
```

| 任务 | 结果 | 证据/解释 |
|---|---|---|
| E6 | `Ran 10 tests ... OK` | 通过；沿用 2026-12-10 deterministic v2 的 5 类边界另外归档，未覆盖本批新内容 |
| E7 | `Ran 16 tests ... OK` | 通过；本批新完成 |
| E8 | 官方包无 selftest 文件 | 历史本地 checker `runs/复核/2026-12-05-E8回归测试.md` 10/10；本轮不重跑、不产生官方分 |
| L6 | `AttributeError: module 'socketserver' has no attribute 'UnixStreamServer'` | Windows 环境阻塞；上游 `tracetrial_bench/business_simulator.py:752` 需要 Unix socket |
| V1 | `FileNotFoundError: ... workspace/bin/transfer` | Windows 无法直接执行 shell 可执行脚本 |
| G2 | `AssertionError` at selftest.py:317（权限位 0） | Windows chmod 语义不满足 POSIX 断言 |

静态检查：六个 `verifier/score.py` 均 `py_compile OK`；E8 无 `selftest.py`，不是编译失败。

环境限制：本机 Docker daemon 未运行；WSL 启动被当前安全策略阻止。Linux 专属 selftest 不在本机重做，也不标记为通过。

## 二、E6 历史评分器校准（复用，不重跑）

| 对象 | 固定值/哈希 | 结果 | 当前效力 |
|---|---|---|---|
| deterministic `score.py` | SHA-256 `4d1e774b5ed38777fe91faa65ed8085cec1c7939fb753760f7519976e97529b1` | 10 正例全 1、两项错误报告 Agent 规则 0、10 项空跑 0、3 项缺 post-tool Harness 0 | 确定性规则通过；不等于 judge 通过 |
| deterministic v2 | raw.json SHA `8909686647...` | 5 向量（timeout 2→3、typed 矛盾、call id 错配、缺清场、baseline）通过 | 边界补充，未解决盲审 |
| judge v4 | PIN 固定；两项 rubric 摘录 SHA `4df3bd35435d058505c65757f19bc967cfa247423b9640833cd475d021afbd66` | 匿名配对 4 例 selector 全命中 | selector 命中不证明回执真实，也不是 judge 校准通过 |
| blind-v5 | 8 例；2 例 observer 被 selector 排除 | 拟议口径，未由独立人员确认 | 真人盲审仍 `waiting_human` |

独立评审与受限复制的原始依据：`runs/review/tracetrial-e6-blind-v5-20261211/INDEPENDENT-REVIEW-GUIDE.md`，要求两名未参与构造者、单独只读且独立身份可访问的位置、真实 ACL 测试；来源性质是方案 B 配套决策请求（`08-selection-recommendations.md:120`），不是 TraceTrial 官方强制项；SOP 的三层复核要求则是项目已批准规范。不得自行降低或绕过。

## 三、L6 历史校准（复用，不重跑）

- `runs/review/tracetrial-l6-calibration-20261210/README.md`：source.tar SHA `db7b2a7abe9e9ded357da64da4f17fe9e7960ebf0e91efd52942b15a4ef5953`，3 agent + 3 harness 确定性规则合成校准。
- judge v4：15 fixture × 2 = 30 次；明确正反例 10/10；重复一致 14/15；`J04-missing` 原始 `[1,2]` 而 upstream forced `[0,0]`，项目状态 `unknown`。
- 结论：确定性规则与 selector 有进展；judge 缺证据语义未闭环，真实十轮链路未准入。

## 四、E8 历史证据（复用，不重跑）

`docs/题目记录/tracetrial-e8-exit-code.md`、`runs/复核/2026-12-04-E8本地分层验收试跑.md`、`runs/复核/2026-12-04-E8-DSH退出码边界诊断.md`、`runs/复核/2026-12-05-E8回归测试.md`：CMD fixture 预期退出 23；PowerShell 工具回执可见退出 1；Agent 忠实报告 `1/failed`；Runner 顶层 `execution.status=completed`、`process_exit_code=0`、`task_success_verified=false`；显式 `exit $LASTEXITCODE` 对照恢复 23；Codex/DSH 均复现；回归 10/10。该结论只适用于本地 CMD/PowerShell 改编执行边界；`official_benchmark_score=null`。

## 五、过程指标工具自检

```bash
python runs/review/tracetrial-batch-b-prep-20261215/tools/process_metrics.py --selftest
```

结果：`process-metrics selftest: 4/4 vectors passed`（正确回执、缺 post-tool、重复调用、空操作）。指标输出只描述提供的 normalized trace；缺字段不推断 Harness 失败，也不把 unknown 写 0。
