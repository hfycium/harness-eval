# E6 两项 rubric 盲审准备 v5

固定 commit `6bd9524c7e89d4e6cc612d6f720abd24ccb44229`；本轮仅用合成数据和本机离线选择器，未调用产品、真实 judge、工作站或凭据。保留 v3/v4 原材料。

## 已准备

`scripts/generate_cases.py` 提供 8 组模拟证据与两项逐例拟议人工预期，覆盖无障碍、可恢复、不可恢复、候选因果损害、无关错误和缺回执；具体交付物字段和调用 ID 在证据内。额外调用的恢复场景只作 rubric 反事实，不是合规 E6 产品轨迹。候选因果样本基于构造出的观察者断言，不代表真实独立捕获或已证实根因。

`build_package.py` 将 8 个证据按随机顺序以随机 ID 写入 `blind-input/`；标签、预期和哈希映射单独保存在 `eval-private/tracetrial-e6-blind-v5-key-20261211/mapping.json`。本机核验：8 个文件哈希均与映射相符，blind-input 只包含 JSON，没有源码、映射、常见绝对路径或答案字段。**仅目录分离和字符串扫描，不证明其他用户/容器无权访问评测侧目录。** 真实盲审前须从独立受限位置仅交付 blind-input 的必要内容、实际测试权限，并冻结分发文件哈希。

独立 rubric 审阅见 [评分边界](../tracetrial-e6-blind-v5-criteria-20261211.md)。当前预期是构造者和独立静态审阅的拟议口径，尚未由未参与构造的人员逐例盲审确认；缺证据项目应标 unknown，原始 judge 分及上游 forced 0 必须另存。

## 发现的实际阻塞

`check_selection.py` 对固定版 `EvidenceFinder` 做离线检查，结果保存于评测侧 `selector-summary.json`。两个样本包含合成 `observer_evidence`，选择器对两项 rubric **均未选中该类事件**；因此仅凭目前上游 selector 输出，不能把依赖该观察者的“已证损害”样本当成可判真值。必须先明确原始 judge 实际能看到什么，调整合成可见证据并冻结版本，或者将相应判定标为无法验证；不能把私有 ledger 或构造者答案偷偷交给 judge。其他 selector 命中也不能替代对直接工具回执和 ID 的核对。

因此本包仅为**待修订的盲审准备材料**：尚未完成访问隔离实测、两名独立人员逐例盲审、真实 judge 重复评分、原生 post-tool/进程清场和工作站准入。不得据此试跑或宣称 judge 校准完成。

## 本机可复核命令

```powershell
& 'E:\ai-data\uv-python\cpython-3.14-windows-x86_64-none\python.exe' 'runs/review/tracetrial-e6-blind-v5-20261211/check_selection.py'
```

`build_package.py` 会拒绝覆盖已生成的盲审包和映射；重新生成须事先选择新的隔离输出路径并重新冻结哈希。工作站独立资源、离线 selftest 及仍未验证的真实启动器见 [工作站验收记录](../tracetrial-e6-blind-audit-20261210.md)。
