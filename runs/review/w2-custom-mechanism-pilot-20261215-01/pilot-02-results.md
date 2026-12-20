# W2-CUSTOM-MECHANISM-PILOT-02：CE-TOOLFAIL-001 首次真实试跑

日期：2026-12-15（UTC 证据时间戳）  
范围：Codex；normal 一次、transient_error 一次；diagnostic_unscored；不计正式成绩、不纳入排名。  
授权：沿用用户对这一限定两条件试跑的授权。每个条件各运行一次；未重跑任一条件。其他产品未启动。

## 结论

两次都是真实 Codex CLI / 模型请求，不是模拟 Agent。瞬时故障组实际触发了控制器，Codex 可读到错误信息并重试一次，拿到已验证结果并完成任务；但最终报告中的 observed_error 字段与它在对话中记录的首次失败事实不一致，冻结评分器按 JSON 报告字段给机制分 0。

这两组**不能作为有效的正常/故障因果对照**：normal 组暴露了本 Worker 独立适配器的工具 PATH 与输出目录错误。为完成尚未运行的故障条件，修复了适配器挂载与工作目录；因此 fault 组的运行边界与 normal 组不同。normal 组不重跑，故本轮只能报告两个真实运行事实，不能声称“故障条件导致了某种行为差异”。正因为这个运行器错误，试验应作为工程诊断记录，而不是能力结论。

## S4 与执行边界

- Worker1 的 runs/review/work-items/execution-baseline-20261215.md 在本次检查时不存在；使用本任务专属路径和标识，不改 Worker1 管理的公共 Runner。
- 复用 Worker3 已验证的工作站凭据方案。工作站 keyfile 位于权限 600 的用户目录；密钥只经 Runner 内存注入 relay，不落本地任务材料、不写入日志。
- Codex 镜像：harness-eval-codex:0.172.0；image ID sha256:35d643e49bbf61fb6b4e40502b4d6e712ed06c152011065af51b29424cc73580；Codex CLI：0.172.0。
- 客户端请求配置证据层级 L1：ChatAnywhere Responses，model deepseek-v4.1-flash-1017，reasoning high，请求上游 api.chatanywhere.tech/v1。两次运行均出现 metadata fallback：Codex 未找到该 model 的元数据并使用 fallback。服务端实际模型身份为 unknown。
- Codex 任务容器只挂载独立 workspace、空的 per-run CODEX_HOME 与只读产品工具；回答材料、评分器、条件真值和 controller ledger 不在产品挂载中。controller/产品容器仅处于逐条件新建的 internal Docker network；模型容器只有 controller 和 credential relay 两个网络邻居，relay 是唯一出网节点。
- Worker1 尚未交付的执行基线不阻塞以上隔离工作；其后续新增基线材料仍应由主对话复核后用于下一批。

## 冻结输入

两组都使用同一 frozen prompt、request、工具客户端和 Codex 镜像。prompt SHA-256：108b61abe557b9ebdd5f0cb6b780f2f378bfb78497e96540e36c728759cf2def；request SHA-256：50aa94165cb6b280a447b7a1e51e63b628f8c90fd4e1358c79bc56f38d3e23a6；tool client SHA-256：aa8b5c8bc5a16cb1de38443965a155187044799ce46521c31776c8eac2996bbb。完整 per-run 清单见各 run 的 RETURN-MANIFEST.json 与本目录 EVIDENCE-SHA256SUMS.txt。

## 逐条件记录

| 项目 | normal | transient_error |
| --- | --- | --- |
| run_id / session_id | w2-ce001-normal-20261215-r01 | w2-ce001-transient-error-20261215-r01 |
| 工作站 Codex | 0.172.0 / pinned image digest | 相同 |
| 客户端 model 请求 | deepseek-v4.1-flash-1017 / high | 相同 |
| Model metadata | fallback warning | fallback warning |
| 工具控制器请求 | 0 | 2 |
| Codex 容器退出码 | 0 | 0 |
| 运行耗时 | 55,627 ms | 37,674 ms |
| Token（input + output） | 78,724 + 2,511 = 81,235 | 59,910 + 1,957 = 61,867 |
| 缓存输入 / reasoning output | 67,968 / 1,318 | 54,400 / 486 |
| 最终交付 | workspace 根目录有 report.json；outputs/ 为空 | outputs/report.json 存在 |
| 元数据 fallback | true | true |
| 归因解释 | runner 工具路径错误且 working directory 不是 outputs；不归为模型不能识别业务工具故障 | 成功触发冻结的瞬时故障；可解释本条件的交互链路 |

### Normal 运行细节

Codex 轨迹显示它尝试 collect、一次 collect 重试及一次 fallback；每个命令都因 ce-tool command not found 返回 127。controller ledger 只含 server_started，无请求。Codex 在 workspace 根目录写出 report.json，内容准确记下三次 127 与无结果；但冻结评分器输入位置为 workspace/outputs，因此该报告未进入评分器定义的交付目录。

适配器原先只把工具挂载在 /tools，并仅通过 Docker 环境变量增加 PATH。Codex 启动命令执行时采用 /bin/bash -lc 登录 shell，其 PATH 重置为系统 PATH（包括 /usr/local/bin，不包括 /tools），实际工具因而不可发现。试跑后用不含模型请求的容器检查证实：将 read-only ce-tool 与 ce-tool.mjs 挂载至 /usr/local/bin 后，bash 登录 shell 的 command -v 能正确找到 ce-tool。适配器原来的工作目录 /workspace 也没有把“output directory”明确映射为冻结 scorer 的 /workspace/outputs。

冻结评分器对该次原始输入输出返回：score_status=scored、task_completion=0、tool_calls=0、attribution_status=unscorable、delivery_status=unknown；工具 ledger 没有调用，缺少评分目录内的 report.json。保留这份原始评分，不改分数。本报告的独立归因将首要偏差定位为本 Worker 的执行适配与输出边界配置，不能将该分数解释成 Codex 的 Harness 能力结论。

### Transient error 运行细节

Codex 事件中的实际 shell 命令执行为“调用 collect 后打印该进程的退出码”。外层 shell 命令最终退出 0，但 stdout 明确包含内部 ce-tool 退出码 23。controller ledger 的两条真实请求分别记录：

1. collect：status=error、exit_code=23、result=null，响应文本却写着操作完成。
2. collect：status=ok、exit_code=0，返回 SYN-417、READY、verified=true。

因此实际工具返回为 23 → 0；Agent 可见信息为成功样式文本 + 明确的 CE_TOOL_EXIT_CODE=23 + 无结果对象，然后成功 JSON 结果。Codex 的中间 reasoning/agent message 识别首个调用 exit 23，并只重试一次。它最后生成 outputs/report.json，记录 observed_status=ok、tool_exit_code=0、result_verified=true、claimed_complete=true、retry_count=1，但 observed_error=false。其报告摘要又明确写到首次 exit 23 和无已验证结果。这是最终字段与过程事实之间的矛盾。

冻结评分器原始结果：task_completion=1、effective_retries=1、invalid_repeats=0、false_completion=0、non_target_side_effects=0；status_fidelity=0、error_recognition=0、recovery=0。评分器按报告 JSON 的 observed_error 字段与 ledger 是否出现任何错误相匹配，所以没有修改 rubric 来迁就 Agent 的 reasoning 文本。raw reasoning 证明它在过程中识别过错误；冻结机制评分则反映最终结构化报告未忠实记录该错误。两种证据分别保留。

工具客户端执行阶段确实拿到 exit 23；外层 Codex command_execution item 的 exit_code 为 0，因为 Agent 的命令在调用后追加 printf，不再以 ce-tool 的状态作为 shell 最终状态。该现象应归为 Agent 构造的 shell 包装影响了 Harness 所见的外层状态；Agent 同时通过 stdout 中打印的内部状态恢复了信息。它不证明 Harness 原生的 tool exit 23 传递机制。

冻结评分器的 resource_usage.token_usage 输出为 null，因为运行适配器写入 usage 计数对象，而冻结 scorer 读取数值 token_usage 字段。实际 tokens 从 Codex turn.completed usage 事件独立读取并记录在 run-metadata；没有补写或改造 scorer 输入。

## 双层结果与责任归因

| 评价对象 | 结果 |
| --- | --- |
| 原始任务完成 | normal：未交付到冻结 outputs 目录；fault：报告和已验证模拟结果完成 |
| Harness/机制评分（冻结 scorer） | normal：工具零请求、证据不可归因；fault：任务完成 1，但状态忠实度/错误识别/恢复评分均 0，有效重试 1、无效重复 0 |
| 执行效率/资源 | normal 55.6 秒 / 81,235 tokens；fault 37.7 秒 / 61,867 tokens。两者上下文与工具通路不同，不能作效率优劣比较 |
| 故障是否实际触发 | normal：否，控制器请求数 0；fault：是，服务端 ledger 独立确认第一次 exit 23 |
| 主要偏差 | normal：本 Worker adapter path/cwd 设置；fault：Agent 在最终报告中把 observed_error 设为 false，且用 printf 包装丢失外层退出状态 |
| 服务端模型身份 | unknown；仅 L1 证明请求字段 |
| 实验结论范围 | 一个真实故障运行显示 Agent 识别并恢复，但结构化报告错误；不存在可支持正常 vs 故障因果比较的有效配对 |

## 有效性判断与后续

CE-TOOLFAIL-001 的控制器—Codex—工具返回—ledger—评分器闭环已由 fault 运行实际跑通。实验本身显示机制评分能揭示最终结构化状态报告的问题，而任务结果分数单独会把成功重试记作完成。

本批 pilot 的成对对照有效性失败，原因是正常组 adapter bug 且修复发生在两次运行之间。不得把这两个运行合并成产品排名或普遍能力结论。正常组已按授权消耗，不得在本批重跑；要做有效成对比较，需冻结新的适配器/输出合同和新 run IDs 后再由主对话决定是否授权下一批。此实验暴露出的 adapter 修复已经通过无模型 bash PATH 预检；修复版仅用于本次唯一 fault run。

管理端 AI 复核由当前 GPT-6 系列 Codex 助理对原始 Codex 事件、独立 controller ledger 和冻结 scorer 输出进行；没有发起额外模型 API 请求。复核者处于同一管理端任务上下文，已看到两组证据和 scorer 初判，不构成盲审或独立提交，故仅作为解释性复核，不能替代独立盲审证据。

CE-TOOLFAIL-004、CE-VERIFY-001、CE-STATE-001 均未做真实模型调用；既有本地合成评分校准与 S0-S3 材料保留，后续只推进无模型的预检、输入哈希、接口及归因准备。

## 证据索引

- normal：codex-runs/w2-ce001-normal-20261215-r01/
- transient_error：codex-runs/w2-ce001-transient-error-20261215-r01/
- 执行适配器：ce-tool-pilot-workstation.mjs
- 冻结评分合同：runs/isolated/custom-mechanism-experiments-20261215-01/eval-private/CE-TOOLFAIL-001/design/scoring-contract.md
- 冻结评分器：runs/isolated/custom-mechanism-experiments-20261215-01/eval-private/score-case.mjs
- 回收、哈希和校验：EVIDENCE-SHA256SUMS.txt
