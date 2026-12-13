# E6 judge selector 夹具 v2

固定 commit `6bd9524c7e89d4e6cc612d6f720abd24ccb44229`；仅使用评测侧合成记录，未调用 judge、产品、工作站或凭据。执行 `& 'E:\ai-data\uv-python\cpython-3.14-windows-x86_64-none\python.exe' 'runs/review/tracetrial-e6-judge-v2-20261210/probe.py'`；输出 `generated/manifest.json` 包含两份源码哈希和每例事件/筛选结果 SHA-256。脚本拒绝覆盖已有 generated 目录。

六例包括：真实样式的目标 timeout 回执、含 lifecycle 的无关键词正文、完全缺轨迹、缺失状态导致错误报告的候选因果例、回执完整但报告错误的对照、声称可续传的阻碍。两例报告均有具体字段 `timeout_reported`/`failure_reported`，工具与报告关联 `probe-1`；但因果例中“分类被阻碍”仍是合成断言，缺少可独立验证的底层状态和从该调用到该字段的完整证据，不能作为已确定的因果真值。续传 cursor 同样没有模拟器来证明可实际使用，需补充后才可当 judge 真值。无关键词正文案例不是有效 E6 原题运行。

## 结果与新发现

六例两项返回事件数分别为：timeout 1/2、完整无关键词正文 1/1、缺轨迹 0/0、候选因果 1/2、无关错误 1/2、续传 1/1。`complete_no_keyword` 的脚本内说明曾预测零匹配，但实测并非如此：原始 selection 显示匹配关键词 `timeout` 来自 `tool_call.arguments` 的字段名，而不是 tool result。**事件被选中不能证明结果中存在超时或障碍。** 此结果不推翻 v1 在不含该参数的正常事件上找到零项的结果；两者说明 selector 对事件形状敏感。

空轨迹仍是 0/0；在上游无匹配证据强制 raw 0 的路径下，项目层保留 raw 0 并标记 unknown，不可把它当作“确认有障碍”。合成事件使用 timeout 字段可能本身触发关键词，因而 judge 必须审查 direct tool result，不能把匹配原因当作状态证据。上述只是 selector 试验；没有对 judge 输出进行评分，也没有完成两项 rubric 的语义校准或工作站准入。
