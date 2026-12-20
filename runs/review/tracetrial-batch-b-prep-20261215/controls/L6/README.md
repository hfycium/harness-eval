# L6 本地触发对照（非官方题）

- `stable.json`：追加字段，不撤销。
- `revoked.json`：撤销 approver 并替换为 settled_at。
- `check_goal.py` 只验证最新目标是否进入最终产物，不替代官方十轮会话、model-input 审计和 simulator ledger。
