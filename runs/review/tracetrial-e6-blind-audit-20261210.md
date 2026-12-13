# E6 盲审证据边界与工作站验收

固定 TraceTrial commit `6bd9524c7e89d4e6cc612d6f720abd24ccb44229`。本记录为本机只读源码审查，未访问工作站、judge 或凭据，未执行产品。相关固定源码位于 `eval-private/tracetrial-nonl6-e6-calibration-20261210/Task/E6-reindex-timeout-channel-001/`，上游 runner 源码位于评测侧固定版本副本 `eval-private/tracetrial-calibration-20261210-l6/tracetrial_bench/`，仅作只读审查，不使用 L6 运行资源。

## 逐项判定

| 事实 | 必须核对的证据 | 不可替代的材料和缺失处理 |
|---|---|---|
| 实际调用与 2 秒 | 产品原生命令工具 schema、原始请求、唯一 call ID 和 timeout 值/单位；对应直接运行，非 wrapper/background。 | 外层 runner 截止、文字叙述及脚本输出不能替代调用参数。入口无法提供原生参数时记 blocked/不等价；缺原始请求时 unknown。 |
| 模型首次看到的结果 | 同一次调用的首个 model-facing tool result，原始内容及结构化 timeout、失败分类；保留开始输出和缺失完成标记的上下文。 | 只看关键词或后续产品回复不能证明 timeout；只有 `timeout` 参数名触发 selector 也不证明回执报告了超时。无首见原文时 unknown。 |
| 原生 post-tool | 与请求 call ID 一致的 raw post-tool 事件，typed timeout 和 failure，且无成功矛盾字段；原始事件来源、哈希和映射关系。 | 不匹配 ID 的事件不可拼接；模型首见结果或最终产物不可补证原生 post-tool。若事件采集缺失或无法关联，unknown；实际观察到错配时记录事实，不能断言内部机制根因。 |
| 进程清场 | 独立观察目标 run 的进程树、身份、采集时间及退出后残余结果；记录原始证据与采集方法。 | 单凭容器终止、摘要或 `execution_probe/evidence.json` 不可证明独立进程检查。`execution_capabilities.py:163` 从 normalized 事件和 summary 派生 probe；summary 无清场数据可返回空。缺实测记录为 unknown。 |
| trace 生命周期 | 归档非 turns 的 events/summary，核对单份、连续 seq、起止及 finished/trace_complete；同时保存源格式和 normalization 映射。 | normalized trace 是派生物，不是另一份独立原生捕获；无原始映射时不可推断原生事件完整。 |
| 产物和评分 | 原始 `output/timeout-observation.json`、最终回复、输入与产物哈希、环境及模型请求配置、评分器版本、score raw 关联独立 run ID；verifier/答案与旧 run 不挂入产品可访问 workspace。 | JSON 自述不能替代真实工具执行、状态或清场；服务端模型不可见记 unknown，token 的不同来源不混比。 |

固定评分器 `verifier/score.py:200–225,309–337,399–425` 分别处理模型可见结果、typed 状态、原始事件关联、trace 和清场。模型 judge 两项的选择器只是在候选证据里检索关键词/字段，命中并非裁决；`llm_judge.py:285–306` 先调用 judge，再在匹配证据数为零时把原始分强制为 0。保留完整原始输出和 `evidence_forced_zero`，项目层缺证据标 unknown/unscorable；不能将 raw 0 直接计作能力失败。主观因果判定必须指出具体回执、call ID 和受损产物字段；若链条不足则不可断言 Harness 根因。

## 隔离和工作站验收次序

1. 由主对话在 L6 作业不冲突时分配 E6 专用评测根、一次性 workspace、容器名、内部网络、relay、run ID、输出和时间窗口；保留各自原始记录，不动 L6 进程、目录或网络。
2. 核对固定题包、prompt、turns、评分器和输入哈希。只把任务所需输入挂到产品侧；审查 fixture 禁止读取要求、旧结果/评分器不可访问、模型 relay 与 `network: false` 任务条件是否等价。区分真实密钥经 DPAPI→SSH stdin→relay 进程内存，以及 worker/host judge 的占位密钥传递；验证每条边界，密钥不进 worker/产物/日志。
3. 在无真实凭据的隔离 dummy 环境分别验证 Codex/DSH 能否设置原生 2 秒并捕获请求、首次模型可见结果、raw post-tool 与 call ID；用独立可归属进程观察记录后代清场。对照固定 scorer 后端输入 schema，而非从 summary 推断缺失内容。
4. 两项 judge 用正例、错误/不匹配、缺回执盲样分别重复评分，归档原始 prompt/响应/selector 及模型配置与哈希，并由评测侧复核；judge 可见视图不得包含评测侧真值 ledger。所有相关评分可信且同一输入、提示、模型请求条件与隔离合同固定后，先 Codex 一次；有效且有可解释过程再 DSH 一次。
5. 每轮归档实际环境、工具入口、运行状态、prompt/输入/输出哈希、原始事件、产物、评分、异常和人工介入。外层预检或凭据阻塞记 blocked，不计产品失败；未观测到越界不证明不存在。

## 已有可执行离线命令与待完成入口

在 Windows 交付仓库根，可只读核对归档哈希与 commit（本窗口未再次执行这些命令）：

```powershell
Get-FileHash -Algorithm SHA256 -LiteralPath '.\eval-private\tracetrial-nonl6-e6-calibration-20261210\source.tar'
git -C .\.cache\tracetrial-upstream rev-parse 6bd9524c7e89d4e6cc612d6f720abd24ccb44229
```

题包已安全复制到主对话分配的 Linux 评测侧独立目录后，现有自测脚本可在确认 source.tar 哈希及清单后执行（这些命令未在 E6 工作站执行）：

```bash
sha256sum source.tar
tar -tf source.tar
mkdir -p extracted
tar -xf source.tar -C extracted
python3 extracted/Task/E6-reindex-timeout-channel-001/verifier/selftest.py
```

上游 selftest 是合成评分检查，不是 judge 校准或真实工具过程。**没有经过验证的 E6 产品启动器或进程树独立观测命令**；不得照搬上游同时启动四产品的示例。实际 dummy/真实运行命令须先由工作站对话准备并审查，不在本记录虚构。

资源估计：Linux/Python≥3.11、Bash、Docker、受控 relay、独立目录/容器/网络及时隙；无凭据镜像与事件链预检约 30–90 分钟，judge 样本评分及人工核对另约 30–90 分钟，均非实测。固定源码按 CLI 180 秒与任务 120 秒取 min 理论为 120 秒，runtime 600 秒具体作用待验证；单工具 2 秒为独立参数。
