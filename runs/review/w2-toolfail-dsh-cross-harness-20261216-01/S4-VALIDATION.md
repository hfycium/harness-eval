# DSH S4 验证记录

S4 使用实际锁定的 DSH 镜像和 CLI/Bash 调用路径，并接入本地确定性脚本提供器。脚本提供器不是 Agent，也没有调用付费模型；验证目标是执行链路、故障注入、隔离及证据采集。

| 条件 | S4 run | Controller 请求 | 实际 exit 序列 | 结果 |
|---|---|---:|---|---|
| normal | `w2-s4-normal-dsh-v2-20261216` | 1 | `[0]` | pass |
| transient_error | `w2-s4-transient-dsh-v5-20261216` | 2 | `[23,0]` | pass |

覆盖项：DSH 实际 Bash 子进程访问 per-run gateway；Bash 中不含控制器密钥或评分材料；gateway 将窄权限操作转发至控制器；账本与工具调用事件相符；正常/故障运行独立初始化；任务报告写入、runner 回收、SHA-256 计算均成功；未再出现 runner `ReferenceError`。S4 汇总和 runner/gateway 哈希见 `nonmodel-s4/S4-PROOF.json`。

修复过程中出现的 S4 调试失败均保存在 `nonmodel-s4/returned/`，不混入两次通过的最终条件。该目录共 98 个文件，transfer manifest 全部通过校验。修复后的 S4 不证明模型一定采用这些工具，只证明真实 DSH 工具启动链路可以到达控制器并正确返回注入结果；这一点由两个 S5 运行再验证。
