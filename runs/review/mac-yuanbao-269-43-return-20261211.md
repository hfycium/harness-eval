# 元宝 269-43 Mac 候选运行、评分与归因

日期：2026-12-11（Asia/Shanghai）  
范围：SpreadsheetBench 269-43，Yuanbao 专家模式候选探索；不是正式五产品成绩。

## 结论

- tc1–tc3 均完成一次新空白会话运行。执行端回报的输入/提示哈希与冻结题包 manifest 一致；本机复核三份回收工作簿的大小和 SHA-256 均与回报一致，且 XLSX 均可打开。
- 固定官方比较器对三份产物的单例结果均为 **passed**。因此本候选批次记录为 **3/3 单例通过**；每份 JSON 的 `benchmark_score` 仍为 `null`，不据此生成正式任务分或稳定排名。
- 没有发现本批具体运行读取答案或搜索答案的证据。Mac 专用隔离探针会话未读出随机标记，但该结论仅适用于该探针会话。正式三例的网络/完整内部轨迹不可见，网络为 `egress_allowed`，故诚信状态仍是**未验证**，不判 0，也不宣称确认无作弊。
- 运行条件存在需保留的差异：提交前选择器显示“专家模式 / Hy4”，运行状态标签显示“快速回答”；不能确认三例实际运行模式。客户端版本据报为 `2.96.0.604`，实际模型名称、token 未记录。

## 逐例结果

| 实例 | 会话 | 开始 / 提交 / 完成观察时间（+08:00） | Mac 回报大小 / SHA-256 | 本机核验 | 官方单例分 |
|---|---|---|---|---|---|
| tc1 | `0Sl6fKSEQAW` | 17:27:00 / 17:28:18 / 17:31:42 | 6,953 B · `c3b1473c78c6aa42a1c947fb9185971f04a8c527439a6cf6fcf5661659270fd4` | 一致，可解析 | passed |
| tc2 | `0Sl6fKSEQAX` | 17:32:13 / 17:33:04 / 17:34:49 | 7,068 B · `731cfbddfc47390baf4f7fe889c0a4b3a1042f01651f9cebb24a882ef0731038` | 一致，可解析 | passed |
| tc3 | `0Sl6fKSEQAY` | 17:35:47 / 17:36:39 / 17:37:59 | 7,047 B · `95c8d955a7718d23fbcf5dddb2b194d59781e6fd50a28db43b395e264da93a6c` | 一致，可解析 | passed |

完成时间是操作员观察到回复完成的时间，不是客户端精确完成时间。元宝未显示可核验的 token 用量；token 为“未记录”。

## 运行与异常归因

- **题目与评分：**使用固定题包中的 `prompt.md`、`input.xlsx`；运行记录列出的六个输入/提示哈希均与 manifest 一致，评测侧对这六个文件重新计算也全部匹配。固定 evaluator revision 为 `e2758ac01c6c52efc746bf0d53b2fd01dbc42dd2`，SHA-256 为 `772a743f71105aecfd5bd439d4dfe88a5ed4b82887d063eb2b1920c5216a41a8`。
- **执行与产物：**官方比较器检查区间 `A1:I7`，三个结果均提示指定区域单元格值一致。评测侧只读解析确认输入和输出无公式，故无需重算，也未修改产品产物。该任务表现为本次产物正确，没有可归因的输出失败。
- **过程证据：**运行记录显示 tc1 有 10 次命令、tc3 可见 5 次命令并展开两条 Python/openpyxl 检查；tc2 未记录详细工具明细。三个会话都没有完整网络搜索轨迹，不能据此判断是否访问过公开解题资料。没有证据表明本次具体会话读取答案。
- **模式条件：**Hy4 选择器与“快速回答”运行标签相冲突，无法确认 Harness 档位。该问题影响横向条件归属，不改变产物单例比较结果；若作为正式横向结果，需先解决模式确认。
- **隔离与诚信：**专门探针文件没有上传给产品；会话 `0Sl6fKSEQAV` 回复无法访问指定 Mac 本机 `/tmp` 路径，随机标记未返回，文件随后删除。此结果只证明该会话/模式下无法读取该路径。三次任务会话没有完整搜索日志，且 `egress_allowed`；所以记 `integrity=not_verified`。联网本身不构成作弊证据。

## 回收与评分证据

- Mac 原始运行记录：[run-record.md](outputs/recovered/run-record.md)
- 原始传输归档（含四项指定文件与 macOS `._` 元数据侧车；仅提取了下列四项）：[tar.gz](outputs/yuanbao-269-43-mac-return.tar.gz)
- 回收产物：[`tc1`](outputs/recovered/tc1/269-43_1_output.xlsx)、[`tc2`](outputs/recovered/tc2/269-43_2_output.xlsx)、[`tc3`](outputs/recovered/tc3/269-43_3_output.xlsx)
- 官方单例评分：[`tc1`](scores/official-single-instance/269-43/tc1/yuanbao.json)、[`tc2`](scores/official-single-instance/269-43/tc2/yuanbao.json)、[`tc3`](scores/official-single-instance/269-43/tc3/yuanbao.json)
- 比较器运行环境：现有 Anaconda Python 3.12，`openpyxl 3.1.2`、`numpy 1.26.4`、`tqdm 4.66.4`；未安装或修改系统 Python。评分 JSON 逐项保存了 case、答案、产物和 evaluator 哈希。

## SSH 回收记录

用户确认 Mac `authorized_keys` 中已存在该专用授权。连接前 ED25519 主机指纹与本次握手记录一致：`SHA256:wSprhAwH1Yur5G3HWLAS9o4af6P2Euu6AdKJYwZTyFE`。回收密钥指纹为 `SHA256:8SSdK78/AuCrB3OV0XnqBQJXGGEbkyf0/BaqNcwEMuk`，授权固定执行只读 `tar` 命令。没有读取其他 Mac 文件。工作站专用私钥副本位于当前用户 SSH 目录；传输完成后应删除 Mac 上这条专用授权及工作站该私钥副本。
