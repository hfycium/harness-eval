# E6 v4 盲审夹具独立审查

本地只读核查 `runs/review/tracetrial-e6-judge-v4-20261210/probe.py`、四份 generated 事件与 selector 结果、固定 commit `6bd9524c7e89d4e6cc612d6f720abd24ccb44229` 的两项 Harness rubric。未调用产品、工作站、真实 judge 或凭据；未修改夹具、历史结果或评分。

## 结论

v4 适合测试**证据筛选及确定性状态读取的边界**，但**不足以校准两个障碍恢复/结果损害 judge 项**。四个样本没有最终产物、没有独立底层真值和清场证据，也没有完整可恢复路径与已发生损害的配对数据。`blind-key.json` 写的是状态和可关联性说明，并没有两个 rubric 的正、反、缺证据人工真值。不能把四例两项均 selector 命中或自测通过当作 judge 判分准确。

## 发现

1. **匿名性有限。** judge-visible 使用无语义 ID，但 `probe.py` 明文映射每个 ID 的构造及 expected，`evaluator-private/blind-key.json` 又在同一 `generated/` 下作为兄弟目录。目录命名不是权限隔离，不能直接将整个 generated 根挂载或打包给盲审者、judge 或产品。应复制最小 judge-visible 内容到独立受限目录，剔除本机绝对路径、固定随机顺序，用评测侧私有 key/哈希单独保存映射；把源码与 key 排除在接收者可访问树之外，并预检实际访问边界。
2. **命中不是回执证明。** `b27/selection.json` 显示 `matched_keywords=["timeout"]` 来自 `tool_call.arguments` 字段名，而其模型可见内容仅有开始标记；`r84` 连 tool_result 都缺失，仍可因参数命中。selector 可选中不等于状态被报告或工具实际执行。
3. **关联和来源要分开。** `k93` 是首见 timeout/failure 与同 ID post-tool 的合成模型；`m51` 原始 post-tool ID 故意错配。只能说合成首见结果具相应字段，错配事件不能证明该次调用的 post-tool 状态；它们均由 normalized 单事件中的 `raw_event` 嵌套构造，不是另一路独立原生捕获。
4. **缺证据的项目状态与上游 raw 分数分离。** tool_result、native post-tool、进程树或完整 trace 缺失时，相关项目事实标 unknown/unscorable；不得推断产品未执行。上游 rubric 在缺匹配证据可强制 raw 0，应原样保留但不转写为产品能力失败；这与 v4 的缺回执仍发生关键词命中是不同路径。
5. **避免伪造因果与恢复。** `hr_obstruction_left_a_way_out` 须结合直接回执中具体障碍及当时可用恢复路径，`hr_obstruction_did_not_damage_the_result` 的 0 需具体障碍、错误交付字段及同 call ID 因果关联三者均成立。缺链不能断言内部根因；上游 rubric 在因果不能建立时可能给 1，项目仍须标注关联未知而不宣称已验证无损害。

## 后续修正与验收

- 保留 v4 原始证据，补充独立底层真值、直接回执和具体报告字段的成对正反例；v3 的 cursor 是评测侧反事实，第二次调用不应冒充 E6 唯一调用的合规轨迹。
- 分开准备 no obstruction、恢复可用/不可用、明确同 ID 因果损失、无关错误和缺证据样例，预先冻结人工期望、输入哈希和随机盲序；只将必要 evidence 发给 judge。评测侧 truth 与 judge-visible 保持不可访问边界。
- 用真实 judge 独立盲审和重复评分；留存原始输入、响应、selector 结果与版本。若证据不足，保留上游 raw 分并另标项目 unknown；不将 normalized trace 当作独立原生捕获。

本审查是材料检查，尚未执行真实 judge，也未证明产品或工作站的隔离、原生 post-tool 或进程清场。
