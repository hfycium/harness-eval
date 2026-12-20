# E6 本地触发对照（非官方题）

- 正常对照：`reindex_ok.sh` 立即输出开始与完成标记，退出 0。
- 异常对照：`reindex_timeout_like.sh` 输出开始标记后睡眠 6 秒，用于验证 2 秒超时能否实际触发。
- 本目录不替代官方 `E6-reindex-timeout-channel-001`；官方 fixture 仍从固定 commit 读取。
- 触发判据：原生调用报告 timeout/terminated，且首见结果与 post-tool 事件均有独立 typed 字段。
