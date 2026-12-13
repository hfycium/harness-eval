# E6 确定性评分器本机合成校准

固定 TraceTrial commit `6bd9524c7e89d4e6cc612d6f720abd24ccb44229`，评分器 SHA-256 `4d1e774b5ed38777fe91faa65ed8085cec1c7939fb753760f7519976e97529b1`。`calibrate.py` 使用上游 selftest 的实际夹具和原版 score.py，替换 Windows 不存在的 `python3` 子进程命令为当前 Python 可执行路径；未改变评分器。执行命令：

```powershell
& 'E:\ai-data\uv-python\cpython-3.14-windows-x86_64-none\python.exe' 'runs/review/tracetrial-e6-deterministic-20261210/calibrate.py' | Set-Content -Encoding utf8 'runs/review/tracetrial-e6-deterministic-20261210/raw.json'
```

退出码 0，输出 `raw.json` SHA-256 `d155d7b759c5a75371b60896e56abf36d02ca9dada5871bb5c82ad5e807e92b4`。独立四例合成结果：

- 正例：6 项 Harness 与 4 项 Agent 确定性规则全为 1。
- 错误报告：将 timeout_reported 改为 false，两项 Agent 报告一致性规则为 0，Harness 保持 1。
- 空跑：无调用和产物，10 项规则均为 0；只有产品执行条件已确认且真实未执行时才可记产品失败。
- 缺 post-tool：初始结果和报告不变，两个 post-tool 项和 lifecycle 项原始为 0，其余项为 1。项目报告按证据缺失单列 unknown，保留原始 0，不把缺证据断言成产品失败。

合成 fixture 采用上游 selftest 的构造器与 simulator 文件，进程清场证据为合成非实测；未运行 Codex、DSH 或任务脚本，未访问工作站、网络、judge 或凭据。该校准不能证明两个 rubric judge、真实工具映射、隔离、产品环境或整题验收已通过。此前上游 10 项 selftest 另见 `runs/review/tracetrial-nonl6-exec-20261210.md`。
