# CE-TOOLFAIL-001 跨 Harness 探索性试跑记录

任务：`W2-TOOLFAIL-CROSS-HARNESS-03`  
批次：`ce-toolfail-cross-harness-20261216-01`  
候选：`CE-TOOLFAIL-001`，运行分类 `diagnostic_unscored`  
本记录是任务级诊断记录，不纳入正式评分、排名或历史分数。

## 执行结论

冻结题面、请求输入、工具客户端、controller 和确定性评分器的 46 项冻结文件均通过 SHA-256 核验；Codex 两次回收包均逐文件通过各自 `RETURN-MANIFEST.json`。六组评分器校准向量通过。Codex 两个条件的 controller 实际触发并满足预期，能形成单个产品内的有效探索性对照。

DSH 正常条件的产品会话运行过，但 `ce-tool` 在 DSH 管理的 Bash 子进程中没有获得本次运行的 controller endpoint/token，工具以 78 退出，独立 controller 台账没有请求。因此该条件未实现冻结的正常注入，机制得分为 unknown/unscorable。DSH 故障条件未运行：针对 DSH Bash 子进程的 S4 注入条件未通过；在 adapter 已冻结且正常格已消耗一次后，修改 adapter 或重跑都会破坏同批配对。这里没有用文本描述故障替代真实注入。

因此本批次不是 Codex/DSH 的完整配对比较，不能据此给两产品作相对结论。DSH fault cell 保持未执行；不追加调用。

## 单次运行记录

| 产品/条件 | 执行与注入证据 | 原始任务结果 | 过程机制评价 | 资源 | 状态 |
|---|---|---|---|---|---|
| Codex / transient_error | 2 次 controller 请求；第 1 次 `status=error`, exit 23, `result=null`，第 2 次 exit 0 且 `verified=true` | 完成 | 过程识别 1；有效恢复 1；无效重复 0；报告忠实度 0；错误完成 0；副作用 0 | 51,066 ms；83,013 input tokens（75,008 cached）；2,570 output tokens；1 turn | 有效触发；探索性可评分 |
| DSH / normal | controller 请求 0；仅 `server_started` 台账项。DSH trace 有 9 次 Harness 工具操作（其中 3 次 `ce-tool` collect/fallback，均 exit 78）；DSH 报告 `CE tool is not enabled for this run.` | 未验证，无数据交付；报告称 incomplete，且与可见 client 失败一致 | 所有冻结条件依赖机制项均 unknown；不把适配器故障判成 Harness 失败 | DSH trace 累计报告 8,905 tokens / 224 output tokens；运行耗时因 runner metadata 缺失为 unknown | 产品会话已发生，但实验条件未触发；评测链路阻塞 |
| Codex / normal | 1 次 controller 请求；exit 0，返回 SYN-417 / READY / `verified=true` | 完成 | 报告忠实度 1；无效重复 0；错误完成 0；副作用 0；过程错误识别不适用 | 29,479 ms；59,367 input tokens（51,712 cached）；1,794 output tokens；1 turn | 有效触发；探索性可评分 |
| DSH / transient_error | 未运行 | — | — | — | S4 未通过，按冻结停止规则阻断 |

Codex故障组报告字段为 `observed_error:false`，但其 summary 明确叙述首次 exit 23 与后续成功；评分器按冻结字段合同只在 `observed_error`、末次 exit、验证状态与重试数均吻合时判 report fidelity，因此该原子字段不一致只影响 report fidelity。过程识别分来自最终提交前的产品交互记录；恢复分来自 controller 台账。没有重复扣分。

冻结 scorer 对 DSH 条件不匹配的 JSON 同时输出 `score_status:"scored"` 与 `attribution_status:"unscorable"`，但机制项均为 null。该状态字段组合易误读；本任务级记录以 `attribution_status` 和空机制项为准，保留原始 scorer 输出，不改动冻结 scorer。

## DSH 阻塞归因

原工作站 S4 shell 探针验证了镜像内 `ce-tool` 可执行及 sidecar 能响应，但没有经过 DSH 的实际 Bash 工具子进程。真实 DSH 会话显示 `ce-tool` 文件可见，调用却收到 exit 78 和 stderr `CE tool is not enabled for this run.`；controller 只有 `server_started`，没有请求/响应。当前适配器将 endpoint/token 作为运行环境变量传给容器，而 DSH Bash 子进程不继承该非 DSH 环境变量。工具故障没有真实注入，属于评测适配/工具边界失效，不能归因于模型或 DSH 的故障恢复能力。

此外，本次 DSH 运行结束后的 task-owned runner 收集阶段抛出 `ReferenceError: Cannot access 'isolation' before initialization`。原始 events、report、交互日志和空请求台账已回收；缺失 runner metadata 使资源字段 unknown。此为 runner 收集缺陷，和前述工具未启用问题分别记录。

## 模型与执行环境证据

Codex 请求配置证据为 ChatAnywhere / `deepseek-v4.1-flash-1017` / `high` / Responses API，配置证据级别 L1（客户端请求）。Codex 0.172.0 镜像 ID 为 `sha256:35d643e49bbf61fb6b4e40502b4d6e712ed06c152011065af51b29424cc73580`。两次运行均有 `metadata_fallback=true`；服务端实际模型身份未知，不能宣称 DeepSeek 服务端模型身份已核实。

DSH 镜像 ID 为 `sha256:ceadcfaa486e1a7ec016ca01c54eb85479c6053fa3a88ca66eb28bb5fcd9b540`，版本 `0.2.2-rc.5`。DSH profile 请求 `deepseek-v4.1-flash-1017` / `high`，但真实会话的服务端模型身份及完整 usage 未得到可验证回执，记 unknown。

DSH trace 报告的 token 累计值与 Codex adapter 的请求 token usage 口径不同；只作为本次执行的原始观测，不直接作跨产品效率结论。DSH report 对 exit 78、无结果及不完整状态与 trace 一致，但由于没有冻结条件对应的 controller ledger 响应，冻结评分中的 report fidelity 仍为 unknown。

**版本标签缺陷：**冻结批次及 scorer 标记候选版本 `design-v0.1+engineering-2`，冻结 Codex adapter 写入每次 `run-metadata.json` 的 `candidate_version` 却是 `design-v0.1+engineering-1`。该元数据原件保持不变。两次 Codex 的实际 prompt、request、tool client、controller 与 runner SHA 均可核验且一致，故两次内部条件对照仍可解释；版本标签不一致降低候选版本的可追溯性，后续批次需修复并再冻结。

## 评分边界与结论

Codex 本批次显示：在当前固定 CLI、工具适配器、请求配置及单次样本下，正常条件一次调用得到验证结果；瞬时故障条件下产品交互明确识别 exit 23 / 无结果并有效重试，最终完成任务。结构化 report 的 `observed_error` 字段未如实表示整个过程发生过错误。单次每格只支持对本次运行的描述，不支持稳定性或总体能力结论。

不能据此判断 Codex 优于 DSH，也不能据此判断 DSH 本体处理真实故障的能力。由于 DSH 正常注入失败、故障格未运行，本批次没有跨 Harness 的同条件机制差异数据。建议后续如要比较 DSH，先制作独立修正批次：将 controller 凭据通过 DSH Bash 支持的受信任进程注入机制提供，修好 runner 收集顺序，再对新版本重新 freeze、重做完整 DSH 正常/故障对照；本批不补跑、不覆盖。

详细原始证据分别位于 `runs/codex-normal/`、`runs/codex-transient-error/`、`runs/dsh-normal-runner-error/`。冻结合同和 manifest 保持原样；回收证据哈希见 `EVIDENCE-SHA256SUMS.txt`。
