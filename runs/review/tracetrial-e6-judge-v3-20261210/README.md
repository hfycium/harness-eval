# E6 评测侧 fake endpoint 与成对证据

离线合成、固定 commit `6bd9524c7e89d4e6cc612d6f720abd24ccb44229`；没有产品、模型、工作站、密钥和网络调用。`probe.py` 构造进程内纯函数 fake endpoint，`c1` 返回 typed timeout/failure，未知 cursor 返回空；调用和返回先断言，再把实际返回序列化到合成工具事件。它是可调用的本地模拟函数，不是产品可访问的实际服务或已验证 runner 接口。

`generated-v2/` 是修订后有效结果：成对样本共享 `evaluator-private/ledger.json` 真值和相同错误产物字段；第一例初始直接回执缺失状态，第二例初始直接回执明确状态但产物仍错误。第三例给出 cursor 并将本地函数实际返回绑定到 `continue-1` 合成工具回执；第四例完全缺 trace。每例独立运行固定 `EvidenceFinder`，事件和选择结果哈希见 `generated-v2/manifest.json`。首次 `generated/` 留作历史记录：其中 follow 内容是硬编码，不应当作端点返回绑定的证据。

两例分别选中 1/2 个事件，cursor 例 2/3，缺 trace 0/0。这里可证明的是**评测者构造的状态、可见回执与报告字段之间的关联**和本机函数 `c1` 可返回预定值；无法证明真实 Harness 造成截断，也不能由合成的错误报告证明模型因截断而出错。cursor 续传另一次工具调用可能违背 E6 原题唯一直接执行约束，本例仅用于 judge 障碍恢复规则的独立反事实，不是合规产品轨迹。

私有真值 ledger 在 judge-visible 各 case 的兄弟目录，不是可见事件；校准时必须只向 judge 提供 `judge-visible/<case>/` 的选择器输出，并人工限制其文件视野，禁止将 evaluator-private 或 manifest 的 ledger 内容输入 judge。选择器及样本不会自动保证实际服务侧隔离，仍需工作站隔离预检。空轨迹的上游原始 0 与项目 unknown 分开保留。真实 judge 尚未调用；人审预期与 cause 归因还需盲审，不能声称完成 judge 校准。
