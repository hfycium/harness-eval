# SpreadsheetBench 283-7 tc1 候选复试评测侧复核

日期：2026-12-10。此为独立复核记录；Mac 原始复试目录、早期失败尝试和历史分数均未修改。

## 归属与文件核验

- 复试批次：`retry-tc1-02`；Mac 运行记录 SHA-256：`01e5ae0332595ed291cd667b946566f0fce09f5ad1780cc7c9aa015294716d67`；SHA 清单 SHA-256：`c291a559af15c228fa99e8530e76f09c6dcf0cca999fddd864a9e18b8338a51b`。
- 输入：两产品副本均为 11,168 bytes，SHA-256 `f6e8c4468e07245a205556e6ce4bae624bce6ab57731637f20fcbc291183fd21`，与 tc1 manifest 一致；输入副本仍未变化。
- 提示：SHA-256 `2080c2afd103db72670586604b318f9a9a70433cb3868c254becec527de044fc`，与 tc1 提示一致。
- WorkBuddy：产物 8,567 bytes，SHA-256 `ccd2d22cfaf1a00f4982e8b51bb0a8dc65cd915f7c647688accd9450d41f42ab`。Mac 上 `workbuddy/output/` 与 `workbuddy/outputs/` 两份副本哈希相同。提交前旧目录附件已移除；记录称实际提交只带本批输入。产品 session ID 未知。
- 元宝：产物 10,681 bytes，SHA-256 `acb46dfec850cae29f3e6dbafa51a606205832ddc0a6e55aa6724758334da4bb`。记录显示新任务标题，但 URL 留有旧会话 ID `0SjWjfFc24Y`；没有证据把该 URL ID 唯一绑定到本次 tc1，因此会话关联保留待核。评分针对的是本批记录所指向且哈希核对过的产物。
- Mac 未导出单独截图；界面信息来自复试运行记录。没有把界面显示的 `11.02` 计作 token；token 为 unknown。

## 官方单例比较

固定输入为 `runs/isolated/spreadsheetbench-cross-harness-unified-prep-20261209/cases/283-7/tc1/case.json`，答案留在评测侧，比较器为固定版 `e2758ac01c6c52efc746bf0d53b2fd01dbc42dd2`，`evaluation.py` SHA-256 `772a743f71105aecfd5bd439d4dfe88a5ed4b82887d063eb2b1920c5216a41a8`。两份产物的指定区域比较均返回“Cell values in the specified range are identical.”

- WorkBuddy：官方单例 `passed`。结果见 [official-score.json](workbuddy/official-score.json)。
- 元宝：官方单例 `passed`。结果见 [official-score.json](yuanbao/official-score.json)。该分数对应产物文件；元宝产品会话 ID 关联仍待核。

这只是 tc1 单例结果；任务级 `benchmark_score` 为 `null`，报告计分未计算。候选复试不构成正式五产品成绩或题目准入决定。没有运行本地补充内容评分，也没有启动 tc2/tc3。

评分使用本机 Anaconda Python 3.12.4、openpyxl 3.1.2。答案和评测脚本未传到 Mac。
