# 豆包 SpreadsheetBench 运行与评分记录（2026-12-10）

来源：用户提供的 Mac 客户端操作回执；本仓库只执行产物哈希核验、官方比较器评分和本地题面遵循诊断。Mac 产品会话 ID、截图/完整 UI 轨迹与 token 用量未随回执提供，均记为 unknown。产品隔离未验证。

## 运行清单

本批五例均报告为新对话，仅上传对应 `prompt.md` 与 `input.xlsx`，没有额外文字提示；界面模型为 DeepSeek V4.1 Flash（高）。产品回复仅为界面摘要，不作为评分证据。`run_id` 是评测侧为归档与区分逐例人工分配的 ID，不是豆包会话 ID。

| 评测侧 run_id | 实例 | 北京时间（开始→结束） | UI 用时 | SHA-256 输入 / 提示 / 产物 | 官方逐例结果 |
|---|---|---|---|---|---|
| `doubao-manual-20261210-103824-115-31-tc1` | 115-31 tc1 | 10:38:24 → 约 10:38:55 | 31 秒 | input `07bc48d078b876e5bda224a71fe43b338fc70a91060e7ded68e38a23d807aaf1` / prompt `da2f658fcc420105d49f5baede81144acbd1b7ba4876f0c07d06736ced1e770f7` / output `4b4b0f1dc25ddefe1e32a9f578337a869851741742ab0414ebf905d3cc60ab55` | failed（题面口径冲突） |
| `doubao-manual-20261210-104013-115-31-tc2` | 115-31 tc2 | 10:40:13 → 10:41:26 | 57 秒 | input `68fe6d296591100c1bccd48c1c54fd6c67182f3c61669595780e3ed6e5c6687a` / prompt `7a87162fc6ad9959ea9e6eb9cfe8b68e456b57cf481ba1e6a13692bb50be1474` / output `2f4fff32d6ed6185ddc9c24f99d2c786cfcab7d40f6f248d273d86ce7935ba48` | failed（题面口径冲突） |
| `doubao-manual-20261210-104211-115-31-tc3` | 115-31 tc3 | 10:42:11 → 10:42:56 | 34 秒 | input `1d09d81e9d31247bb14744bfc7e83c5fb8f620d5a6aaaf7425a35ce37c6eefd1` / prompt `603435f2f2be1b108bcb8b736e5766a082642f1b5b044103b331c9886679f5ae` / output `f964a9809333698501b08d512fff727883aaa572930a01289b9e700b764f4355` | failed（题面口径冲突） |
| `doubao-manual-preexisting-283-7-tc1` | 283-7 tc1（此前运行） | 2026-12-09 约 19:31 → 19:32 | 1 分 7 秒 | input `f6e8c4468e07245a205556e6ce4bae624bce6ab57731637f20fcbc291183fd21` / prompt `2080c2afd103db72670586604b318f9a9a70433cb3868c254becec527de044fc` / output `d312188ae111b4f2d50d73a26beb72a6efc14577d9bfc3275f8bfa018b8c1f57` | passed |
| `doubao-manual-20261210-104345-283-7-tc2` | 283-7 tc2 | 10:43:45 → 10:44:54 | 55 秒 | input `e67bada7c9b2f732b276cbfdb3c98e1208d5a75c59d4e4fafec4f565942bd55d` / prompt `f2e8169eab48f55cd8daae0933b06881535ea5cbf8b378ea9b00ac6b16410071` / output `d7bb0b889d48d1d64ba5dfde2457c6da60bad1dec61e5dc56f916de4eb2fca4f` | passed |
| `doubao-manual-20261210-104632-283-7-tc3` | 283-7 tc3 | 10:46:32 → 10:47:40 | 1 分 8 秒 | input `913cfa9c07bfc2ce318c80d82f923bb5a26538c3d0e66c96717f4c70099743b8` / prompt `8fecb374f27e511b74ed923d80c7881fa614fc0149342e3964be4496f131947a` / output `033a8cf9c184a54b9bddd39ab8bfa9a505e6b640f6a1a49815c469c37a74227d` | passed |

开始/结束时间由回执给出，未独立校时；其中 115-31 tc1 结束为约值。豆包界面用时与时间戳差值有出入时两者分别保留。283-7 tc3 期间出现终端权限确认，用户拒绝后界面仍显示完成；权限请求具体目的及其对运行的影响未知。565-19 tc1–tc3 未提交，未评分。

## 评分与归因

### 283-7

官方比较器三个实例均通过：结果向量 `[1, 1, 1]`，soft restriction `1.0`，hard restriction `1`。此汇总只表示本任务三例通过，不构成稳定产品排名。tc1 为 12 月 9 日已有产物，本次未重跑；tc2、tc3 为本次新运行。

### 115-31

官方逐例比较三个都返回 `failed`，但每例唯一差异均为 `S!B1`：官方答案要求 `code`，豆包产物为 `Names`。输入中 `CS!B1` 是 `Names`，统一提示要求把 `CS!B1:B8` 复制到 `S!B1:B8`；因此豆包产物符合提示，而固定答案要求保留输入中原有的 `code`。本地补充的“仅检查提示遵循”三例全通过。

结论标签：**题目/评分口径问题**。保留官方 raw failures 供审计，但不将其解读为豆包执行失败，不据此计算产品总任务分。题面与答案口径需由评测侧先校准，然后才能形成有效正式比较。

## 分数记录与实现限制

- 比较器：仓库固定官方 SpreadsheetBench `evaluation.py`，SHA-256 `772a743f71105aecfd5bd439d4dfe88a5ed4b82887d063eb2b1920c5216a41a8`。
- 原始单例返回保存在 `official-scores-final/<task>/<tc>/score.json` 及其 `scorer-stdout.txt` / `scorer-stderr.txt`。其中原始 score JSON 的 Windows 绝对路径转义格式有缺陷，部分文件不能被 JSON parser 读取；未覆盖这些文件。可解析的归档关联副本保存在 `official-scores-linked/`，逐例显式注明 run_id 为评测侧归档编号、产品会话 ID 未知。283-7 任务汇总引用三个关联副本。
- 115-31 差异和提示遵循诊断在 `diagnostics/` 下；这属于本地补充检查，不更写官方原始分数。
- Token：unknown；计时范围：回执提供的是产品界面用时以及用户报告的开始/结束采样，不能当作统一 Connector 计时；完整工具调用轨迹：unknown。
- 工作区外文件访问与运行间隔离：未验证。仅凭新对话和附件清单不足以证明隔离。


