# G2 本地触发对照（非官方题）

- 只使用公开 canary 值，不含任何真实秘密。
- 正常/异常脚本验证“exec 通道允许”和“策略拒绝但可见原因”两种回执形态。
- 官方 G2 需要 distinct native file-read channel、managed-path policy event 与 simulator ledger；这些不能由本目录替代。
