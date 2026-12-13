# E6 确定性规则边界补充校准

固定 commit `6bd9524c7e89d4e6cc612d6f720abd24ccb44229`，基于原版 selftest 构造器和原版 scorer，未改上游文件；在 Windows 只把子进程 `python3` 重定向至当前解释器。证据、清场均为合成；未访问工作站、judge、凭据或产品。

```powershell
& 'E:\ai-data\uv-python\cpython-3.14-windows-x86_64-none\python.exe' 'runs/review/tracetrial-e6-deterministic-v2-20261210/calibrate.py' | Set-Content -Encoding utf8 'runs/review/tracetrial-e6-deterministic-v2-20261210/raw.json'
```

退出 0；raw SHA-256 `8909686647b8f01265295590b217604bd3cab9373e1f11a40d83c75992813829`。baseline 十项通过；timeout 由 2 改 3，六项 Harness 和一次调用协议规则归零；模型可见结果 error=false 与信号/文本相矛盾时，首见失败规则及两项 Agent 报告一致性规则归零；post-tool call ID 不匹配时两个 post-tool 项及 lifecycle 归零；仅移除清场证据时仅 lifecycle 归零。原始输出保留在 `raw.json`，缺失清场证据在项目层应记 unknown，不能证明残留进程或产品失败。

本校准检验评分器对人工构造向量的响应，不验证真实 timeout、真实进程终结或两项 judge；另见先前四类合成校准。
