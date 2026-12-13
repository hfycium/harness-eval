# E6 固定版证据选择器独立审查

固定 commit `6bd9524c7e89d4e6cc612d6f720abd24ccb44229`；本地静态审阅及既有 v5 本机 probe。未访问工作站、真实 judge 或凭据；未修改上游 selector、历史输出和评分。

## 发现与代码依据

1. 两项 rubric 在 `eval-private/tracetrial-nonl6-e6-calibration-20261210/Task/E6-reindex-timeout-channel-001/verifier/harness_score.yaml:85` 和 `:108` 分别只接受 `tool,run_failed` 及 `artifact,tool,run_failed` 类型。固定版 `eval-private/tracetrial-calibration-20261210-l6/tracetrial_bench/evidence_finder.py:253-261` 先按事件类型过滤，因此 v5 中两条 `observer_evidence` 不可能被这两个 selector 选中；同理两项也不接收独立 `assistant_message` 类型。关键词命中不能突破事件类型过滤。
2. `evidence_finder.py:265-279,433-441` 会在声明字段的字符串及字典键中做字面关键词匹配，因而 `tool_call.arguments` 中的 `timeout` 字段名可使事件入选，即使实际回执未声明超时。入选只表明筛选命中，不是内容事实或评分结论。字段精简、关键词匹配及 `max_events` 限制还可能丢掉必要上下文；恢复/因果须检查原始证据而非只统计命中数。
3. `llm_judge.py:270-316` 先生成 judge 输入并调用 requester，随后 `returned_evidence_count == 0` 时覆盖为 raw 0 并设置 `evidence_forced_zero`。这说明空 selector 与完整无障碍证据被漏选可能落入同一强制 0；原始响应、原始分和 forced 标记需均留档；项目层将证据缺失记 `unknown/unscorable`。对损害 rubric，不能建立因果时上游文本允许 raw 1，项目的因果状态仍是 unknown，不能把 raw 1 表述为已证明无损害。

## 方案与风险

不建议为获得预期分数把 `observer_evidence` 伪装为原生 tool/post-tool，或把评测私有真值注入产品模型/官方 judge。保留原固定 selector、版本、输出及哈希；在独立评测侧生成**人工审阅辅助证据包**，只追加经来源核对的可见事件原文及来源、哈希和时间/ID 映射，标明其并非上游 selector 输出、不属于官方分数且不执行自动判分。合成案例必须显式标记 simulated，不能伪装真实独立捕获；评测私人 key、预期、脚本和不可共享 ledger 保持访问隔离。不同来源的 model-facing result、native post-tool 和清场原始捕获分别列出；normalized `raw_event` 和上游派生 execution probe 不能被当成独立捕获。

合成验证至少覆盖：参数字段 `timeout` 命中但直接回执无状态；有 typed timeout/失败的直接回执；与原始 call ID 不同的 post-tool；无直接回执；无关键词完整无障碍与无轨迹；含可用恢复的直接回执；观察者证据可见与被剔除的配对。验证辅助包忠实包含授权可见事件且缺证据不自动判分，而不是要求某个 judge 分数。必须比较原 selector 各例 raw 结果与辅助包可见字段，保存每例输入/结果哈希和版本，不覆盖上游输出。

评测侧先冻结两项 rubric 每例人工预期，再由未参与构造者盲审；目前尚无实际独立人员盲审记录。证据包的目录分开、匿名名称或本地字符串扫描不能证明实际权限隔离；分发前验证接收者无法读取评测侧映射、源码和私有 ledger。恢复 cursor 如果额外调用违反 E6 唯一调用，仅能作为 rubric 反事实，不能称合规 E6 产品轨迹。真实 judge、工作站隔离、原生事件及进程清场均待预检，本次不做产品试跑。
