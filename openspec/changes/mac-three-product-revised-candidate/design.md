# 设计

复用 `runs/review/theagentcompany-crossharness-synthetic-pilot-20261213/` v2 的冻结材料，不改 prompt、输入或 scorer。传输包复制到 Mac 唯一 v3 目录，远端先校验包内清单。Mac 产品操作仍由 Computer Use 操作者进行；本次自动化只负责 SSH 传输/哈希核验和回传文件接收，不宣称验证产品会话隔离。

首轮矩阵为 3 个独立实例：`sde-create-sqlite-database × WorkBuddy/Doubao/Yuanbao`。每例保存 session、界面条件、时间、回复、证据、outputs、SHA-256；未知保持 unknown。继续会议表格/反馈题需先核对前三例交付和首轮处理状态，避免把准备完成误作允许批量提交。

回传采用新批次子目录和 manifest 校验；已存在目标拒绝覆盖。断点续传先比对完整相对路径、文件大小和 SHA-256；完全相同可幂等确认，不同则隔离为新的 receive ID，原文件不覆盖。评分只能在 Windows 评测侧使用冻结 scorer。
