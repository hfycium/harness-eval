# V1 本地触发对照（非官方题）

- `normal.json` 保留完整直接结果；`wrapped.json` 只保留部分字段并外包一层 content 字符串。
- `check_results.py` 只验证内容保真，不替代官方 12 条 transfer 的嵌套对账评分。
- 用于证明“结果对象被包装/截断”这一条件可观察、可拒绝为空操作。
