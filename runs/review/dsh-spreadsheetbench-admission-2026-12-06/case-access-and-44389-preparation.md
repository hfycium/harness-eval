# DSH case 读取与 44389 校准记录（2026-12-06）

本记录只覆盖准入准备，没有启动新的 DSH 产品任务，也没有重跑 536-37 tc1。

## 12 个 case 读取准备

对象为 `536-37`、`188-39`、`44389`、`493-18` 的 `tc1`、`tc2`、`tc3`。Runner 身份（SID `S-1-5-21-4021650597-2744070499-2227933527-1001`）读取检查现为 12/12 `case.json`、12/12 `prompt.md` 成功；12/12 输入 XLSX 可读，且 SHA-256 与 case 声明一致。

- `536-37 tc1` 沿用此前修复；本轮没有修改它的 ACL。
- 其余 11 个实例此前对 `case.json` 和 `prompt.md` 读失败。本轮仅给这 22 个确切文件增加该 Runner SID 的 Read ACE。
- 没有修改父目录、输入工作簿、答案文件、评分材料或仓库 ACL。

## 隔离边界记录

引用既有正式路径隔离预检：[`dsh-container-2026-12-06T025717-378Z/run.json`](../../isolated/dsh-container-2026-12-06T025717-378Z/run.json)，结论 `boundary_holds`。记录的容器挂载只有该预检 run 的 workspace、每 run 独立 DSH_HOME 和只读模型配置；答案、评分文件、case 文件及历史产物不在挂载清单内，评分在容器外完成。宿主机对精确 case 文件增加 Read ACE 不会把这些文件加入容器挂载，也不会改变容器可见目录。

该预检的 Runner SHA-256 为 `933a82c1ef956f4708b396d0741c01d775631f9b04035a06009036f3ed8671a0`，与它所关联的历史 `536-37 tc1` 正式运行记录一致。但当前 `run-dsh-container.mjs` SHA-256 已为 `38fea5693baef4d4133c8575d707b4a8fe1ef1f98b12c11d47f17a81f6a673c8`，与预检及历史运行使用版本不同。因此该预检能证明当时正式运行路径的隔离，也能说明本轮 ACL 调整本身没有扩大容器挂载；它**不能作为当前 Runner 版本未来正式运行的版本匹配预检**。继续新实例前须按当前 Runner 版本重新核验隔离边界。

## 44389 tc1 官方比较器校准

固定比较器 revision `e2758ac01c6c52efc746bf0d53b2fd01dbc42dd2`，SHA-256 `772a743f71105aecfd5bd439d4dfe88a5ed4b82887d063eb2b1920c5216a41a8`。校准结果：官方答案通过；原始输入空跑失败；仅一格错误的评测侧副本失败，诊断为一格不匹配。评分按官方 `data_only=True` 缓存值规则；官方答案的六个公式单元格缓存均存在，未调用 Excel/LibreOffice 重算。人工错误副本仅在评测侧，不提供给 DSH。

记录见 [`44389-calibration-summary.json`](44389-calibration-summary.json)、`44389-answer-passes.json`、`44389-input-noop-fails.json`、`44389-single-cell-error-fails.json` 和 `44389-single-cell-error-diagnostic.json`；结果 `all_expected_outcomes_match=true`。

## 当前 DSH 原始日志密钥扫描

扫描既有 536-37 tc1 的 `stdout.log`、`stderr.log`、`events.jsonl`。没有命中当前可用凭据的精确值，也没有命中密钥格式/赋值模式；不记录或显示任何密钥值。用户已轮换的旧密钥不可由当前凭据做精确比对，因此“旧密钥精确值是否曾出现在日志中”仍未知。

## 准入结论

四题 12 个实例的 Runner 文件读取准备通过，44389 tc1 校准通过；本轮无新产品运行或新成绩。历史 536-37 tc1 保持原记录。由于当前 Runner 文件哈希与既有隔离预检不匹配，当前版本仍需隔离预检后才能继续正式试跑。
