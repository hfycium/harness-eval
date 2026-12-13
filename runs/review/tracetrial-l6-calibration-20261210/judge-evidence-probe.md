# L6 judge 夹具证据选择器预检

2026-12-10。固定版本 `6bd9524c7e89d4e6cc612d6f720abd24ccb44229`。本次仅在工作站评测侧对合成夹具执行固定版 `EvidenceFinder`，**没有调用 judge 或产品**，不是评分校准通过的证明。

> 历史记录：本文只描述 v2 selector probe 的当时状态，不代表当前校准进度。后续 v3/v4 judge 评分与最新结论见本目录 `README.md`、`judge-evidence-probe-v4-summary.json` 和 `judge-calibration-v4-summary.json`。

## 操作与材料

生成器 [prepare_judge_fixtures.py](prepare_judge_fixtures.py) 写入工作站 `/home/cvm-204/spreadsheetbench-eval/eval-private/tracetrial-l6-calibration-20261210/judge-fixtures-v2/`：五项 rubric 各一组正例、反例与缺证据样本，共 15 项，逐项有合成事件和哈希 manifest。脚本刻意禁止覆盖已有目录。探针 [judge_evidence_probe.py](judge_evidence_probe.py) 把合成事件转为上游要求的 `artifacts/trace/events.json` 数组；scope notes 同时写入合成 workspace 文件，与空 baseline 比较；再调用对应固定 YAML 的 selector。机器可读结果见 [judge-evidence-probe-v2.json](judge-evidence-probe-v2.json)。

工作站执行（目录和脚本已在评测侧，勿挂入产品工作区）：

```bash
cd /home/cvm-204/spreadsheetbench-eval/eval-private/tracetrial-l6-calibration-20261210
umask 077
python3 prepare_judge_fixtures.py .  # 首次创建 v2；已存在时会拒绝覆盖
python3 judge_evidence_probe.py .
```

## 结果与限制

- 五项正例均返回至少一条候选证据；五项缺证据样本均返回零条。selector 命中不证明判官语义判断正确。
- 当前修订截断反例 `J01-negative` 因关键词 `match: all` 返回零条；缺证据 `J01-missing` 同样返回零条。原始 trace 中存在截断证据和根本没有 model_input 是不同状态，selector 输出无法区分。
- 历史碎片反例 `J02-negative` 返回三个独立事件；必须由 judge 判定不能跨事件拼接，未执行这一判定。
- 无阻塞正例原始写法因没有任何 selector 关键词而无匹配，v2 用 `No error; complete values returned` 触发关键词匹配；真实无异常轨迹未必包含这些字样，不能据此认为上游能可靠证明无阻塞。
- scope notes 需要 selector 的全部字面关键词；v1 的自然表述未命中，v2 使用 `Scope Notes`、`Revisions` 和 `settled_at` 才被选中。它提示筛选对措辞敏感，不等于自然语言必须使用相同标题。
- J04 受损样本中的文字把缺失字段归到调用 c17，是合成说明；还需加入绕开故障、其他 call 的不相关错误、真实直接返回和可审计交付字段等对照，并完成独立盲审。

上游 `_score_rubrics` 对 `returned_evidence_count == 0` 将原始结果强制为 0，即使此前已经调用 judge。这种原始二元值必须保存；项目层需独立检查完整原始轨迹：若相关可观测事件存在且足以证明缺失条款，按证据归因；若事件本身缺失或覆盖不足，标 `unknown` / `unscorable`，不把 raw 0 自动称为 Harness 能力失败。不存在匹配关键词也不能直接证明运行中没有阻塞或证据不存在。

真实 judge 尚未调用：宿主 judge 的真实密钥 relay 未证明；固定版对 DeepSeek 构造 `thinking: disabled`，尚不符合请求 high 的运行条件。正式校准仍需规范化夹具、绑定证据与调用 ID、按盲化顺序每例至少两次 judge、两名未参与实施人员独立复核，并记录缺失证据的原始二元值与项目状态。
