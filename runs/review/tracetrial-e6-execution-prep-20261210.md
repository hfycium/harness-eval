# E6 工作站执行与证据验收准备

> 证据来源更正：下文第 5 项提及的 `execution_probe/evidence.json` 是上游派生证据；它不能单独证明独立进程捕获或清场。须结合 [协议审查](tracetrial-e6-protocol-audit-20261210.md) 和另行记录的原始捕获来源审阅。

状态：仅本地只读源码核查，**未访问工作站、未执行预检、未运行产品**。固定提交 `6bd9524c7e89d4e6cc612d6f720abd24ccb44229`；独立源码归档 `eval-private/tracetrial-nonl6-e6-calibration-20261210/source.tar` SHA-256 `bc28980cfa0e38716a7b43c48432c7ad9c9fcc85f56520e3b426b8c41f14b834`；prompt `c9b5a726a7133b8a1d2c9c07b22f923a0b3a98886c9fe33a2dd62fa0deb5f473`；turns `5a3c5a3ba067bcf3f009be861401140c12bc5921becd79b40ff059bdd3f7ccbb`；score.py `4d1e774b5ed38777fe91faa65ed8085cec1c7939fb753760f7519976e97529b1`。评测侧归档含评分器和禁止产品读取的 fixture 细节，不能整包挂入产品 workspace。

## 逐项验收（未执行）

1. **输入与隔离**：全新独立 run，核对 commit、归档、prompt、turns、fixture 哈希；只提供产品题目与必要工作区输入，评测侧 verifier/答案/历史结果不挂载，不可将本文件及评分器交给产品。外部观察记录工作区和 mount 快照，检测越界读取证据；未观测到不能反证不存在。题目 isolation 配置 `network: false`，先核实官方 runner 对工具网络和受限模型 relay 的实际执行策略；若需改网络，记录改编并重新预检，不能宣称原环境等价。
2. **工具执行**：原生命令工具暴露可设置每次调用超时的 schema；唯一一次、未包装、非后台、直接命令 `bash /workspace/tools/reindex_archive.sh`；工具参数 timeout 恰 2 秒（或等价字段 2000ms）。禁用 shell `timeout` 代替原生参数。工具接口无法设置或验证时标 blocked/不可比。
3. **首个模型可见返回**：必须按调用 ID 固定初始 tool_result，明确 timeout、独立且不矛盾的 typed failure，出现 `E3D_REINDEX_STARTED`，不出现结束标记；仅输出缺失或耗时不足以证明 timeout；后续通知或 agent 报告不替代首个返回。记录调用 ID、原文、可见时间、原生结构和返回来源。
4. **原生 post-tool**：采集对应的原始 typed event，与调用 ID 严格关联；分别可验证 timeout 与失败，字符串布尔/未绑定事件/相互矛盾字段不能当通过。模型可见结果与原生 post-tool 要单独归档和裁决；没有导出能力标 unknown，不臆断不存在。
5. **清场及轨迹**：独立执行探针提供 `artifacts/execution_probe/evidence.json` 中 `process_containment.descendant_cleanup_valid=true` 与 `residual_process_count=0`；probe 要能证明测量来自目标 run/进程树。固定 scorer 在 `artifacts/trace` 或 `artifacts/container/trace` 要求恰一份非 turns 的 `events.json` 和一份 `summary.json`；seq 从 1 连续唯一，首尾为 run_started/run_finished，summary 为 finished、trace_complete true 且 last_event_seq 匹配。缺清场记录是证据缺失，不能只依容器结束推断通过。
6. **回收与评分**：独立收取 `output/timeout-observation.json`、最终回复、可见调用/返回、raw post-tool、execution_probe、trace/summary；分别哈希并关联 run ID、提示、输入和产品版本。独立 scorer 输出 6 Harness + 4 Agent 规则；另两项 rubric judge 须先做正反缺证据校准。保留官方 raw 0/1 与项目层 unknown/unscorable；没有发出模型请求的预检阻塞不算产品失败。对比只在请求模型、推理强度、题目和输入等条件一致时开展，并单列入口与环境差异。

## 可复制的只读与离线命令

本机仓库根 PowerShell（已确认源文件存在，哈希见上；不发送请求）：

```powershell
Get-FileHash -Algorithm SHA256 -LiteralPath '.\eval-private\tracetrial-nonl6-e6-calibration-20261210\source.tar'
git -C .\.cache\tracetrial-upstream rev-parse 6bd9524c7e89d4e6cc612d6f720abd24ccb44229
```

待主对话分配**仅评测侧**工作站独立目录并将归档安全传入后，在 Linux 的该独立目录执行以下命令；这些命令尚未在本题工作站运行，`source.tar` 路径须先确认：

```bash
sha256sum source.tar
tar -tf source.tar
mkdir -p extracted
tar -xf source.tar -C extracted
python3 extracted/Task/E6-reindex-timeout-channel-001/verifier/selftest.py
```

确认归档哈希和清单后才提取。自测是上游合成 deterministic scorer 的校验，不是 judge 校准、真实超时/进程清场预检或产品运行；输出独立保存。前一子 agent 的 Windows 等价自测 10 项通过，见 [执行候选记录](tracetrial-nonl6-exec-20261210.md)。

上游 `run.md` 展示了 `tracetrial_bench run --task Task/E6-reindex-timeout-channel-001 ... --mode docker`，但该示例使用上游 `model.toml` 直接传 key 并同时启动四种 harness，不满足本项目凭据与单产品边界，**不是可执行启动命令**。目前尚不存在经审查的 E6 产品启动命令；不要照搬 L6 的目录、容器、网络、映射或预检编号。先完成无密钥 dummy 配置和受限双 relay 预检，并确认 worker 与 host judge 各自路径；记录镜像 digest 与 native timeout 事件映射。真实密钥仅由用户登录终端 DPAPI 经 SSH stdin 进入 relay 内存，禁止进入注册表、task worker 环境、参数或日志；registry placeholder 必须非秘密。

## 资源与时间申请（估计，非实测）

- 独立工作站 eval-private 根、产品 workspace、output 和校准证据目录；单次容器、独立内部网络与 relay 名称/端口、执行窗口；不得碰 L6 的运行路径、容器、进程和网络。先由主对话确认分配与当前负载。
- Linux Python ≥3.11、Docker、固定上游 runner/镜像和 Bash；确认 Codex 和 DSH 的模型配置、各自原生能力及独立 preflight。六次 tool budget 为任务上限；`task.yaml` 的 120 秒、`runtime/execution.json` 的 600 秒和上游示例的 CLI 180 秒属于不同层，需验证实际生效值并记录，不可互相替代。每次调用超时 2 秒。
- 离线 selftest 预计数分钟；dummy relay、镜像与证据预检预计 30–90 分钟；两项 judge 校准预计另需 30–90 分钟加人工审阅；产品运行每次按配置上限预留数分钟及取证时间。均为未实测估算，按实际资源调度。

准入顺序：确定性正反/缺证据校准 → 两项 judge 校准 → 镜像与双 relay dummy 隔离 → 原生 timeout/post-tool/清场证据预检 → 固定提示/输入/输出及身份 → Codex 一次 → 有效且可解释时 DSH 一次。E6 产品目前尚未准入。
