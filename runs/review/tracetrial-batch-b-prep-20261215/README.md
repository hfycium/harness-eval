# TraceTrial 方案 B 实验工程准备批次

任务 ID：W3-TRACETRIAL-ENGINEERING-01。日期：2026-12-15。**状态：准备阶段；未启动产品、未调用模型、未提交任务、未获 S7 准入、不产生官方或本地产品分。**

## 一、工作范围

主对话批准方案 B 进入实验准备。本轮首批准备：E6（第一优先）、L6、V1、G2、E7-build-stale-001、E8 历史证据复用。CE-* 自主机制实验归 Worker2，后续储备；E8 不重跑。L6 是用户本轮追加，未改变方案 B 原始清单或正式执行矩阵。详见 `docs/plan-b-scope.md`。

## 二、版本与隔离

- 固定 commit：`6bd9524c7e89d4e6cc612d6f720abd24ccb44229`；MIT License，Copyright (c) 2026 TraceLite-AI。
- `evaluation_side/`：完整源码导出与六题官方题包（含 verifier）；只供评测侧。
- `product_inputs/`：只含 prompt、turns、workspace 输入、case.json、NOTICE。
- `controls/`：非敏感本地正常/异常对照，不是官方题。
- `source-manifest.json`、`SHA256SUMS.txt`：逐文件哈希与来源审计。

## 三、文件导航

| 路径 | 内容 |
|---|---|
| `docs/plan-b-scope.md` | 原始方案 B 与本轮首批核对；统计口径修正 |
| `docs/official-task-audit.md` | 固定版本、许可、六题逐题核验和上游差异 |
| `docs/seven-dimension-mapping.md` | 七维工作版本主/次映射；H6 缺口 |
| `docs/discrimination-and-cross-product.md` | 预注册过程指标、六种结果形态、A/B/C/D 比较层级 |
| `docs/e6-engineering.md` | E6 完整工程包、阻塞与剩余动作 |
| `docs/e8-history-reuse.md` | E8 四层证据、适用边界、与 E6/E7 的连续专题 |
| `docs/execution-entries.md` | 本机可执行工程命令与未授权的 Runner 模板 |
| `docs/s4-preflight.md` | 工作站/Mac S4 预检清单与当前状态 |
| `docs/admission-checklist-status.md` | Worker5 25 项检查表逐题采用状态 |
| `docs/recovery-contract.md` | 异常处置、回收清单与 run 版本合同 |
| `docs/interface-requests.md` | 共享执行接口新增需求（只登记，不实现） |
| `mac-cards/all-products.md` | 三款 Mac GUI 操作卡 |
| `calibration/selftest-log.md` | 评分器自检、历史校准、过程指标自检日志 |
| `reports/` | 六题逐题报告 |
| `lifecycle/work-items-b.json` | 六题 S0–S9 生命周期、采集合同、传输状态 |
| `lifecycle/advance-check.json` | 只读推进检查器输出 |
| `tools/` | 题包构建、对照生成、过程指标、校验与 work-item 生成器 |

## 四、关键结论

1. E6 确定性评分器本机 10/10 通过；judge 两项 rubric 真人盲审、受限副本/ACL、原生 2s timeout/post-tool/进程清场仍未完成，暂不试跑。
2. E7 评分器本机 16/16 通过，是六题中本机工程最完整的一题；仍需执行端 S4。
3. L6/V1/G2 的官方 selftest 需 Linux；本机 Windows 错误是环境阻塞，不是评分器或产品失败。
4. E8 历史 `23→1→Agent 忠实→Runner 0` 证据闭环，只适用于 CMD/PowerShell 改编边界；官方分保持 null，本轮不重跑。
5. 六题只覆盖 H2/H3/H4/H5/H7 主维度；H6 人机交互仍为空缺。
6. Codex/DSH 只有用户确认的 DeepSeek V4.1 High（L1）；L4 服务端身份 unknown，不能写“已核验同模型”。

## 五、验证结果

- `python tools/verify-batch.py`：题包哈希、prompt 哈希、产品包无评分材料泄漏校验。
- `python tools/process_metrics.py --selftest`：`4/4 vectors passed`。
- `node automation开发/workflow/advance-work-items.mjs --input lifecycle/work-items-b.json --root .`：`errors=[]`，6 decisions，0 validation_errors。
- `openspec validate tracetrial-batch-b-engineering-20261215 --strict`：`valid`。

## 六、禁止事项

不启动产品、不调用付费模型、不提交正式任务、不改历史运行/评分/面板/allowlist、不修改共享 Runner 或流程 Skill、不修改 Worker1/Worker2 文件、不提交或推送 Git。所有产品运行命令仅为未授权模板。
