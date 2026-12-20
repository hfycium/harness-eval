# Mac WorkBuddy 565-19 候选运行卡 v3

批次：`spreadsheetbench-565-19-workbuddy-local-adaptation-candidate-20261214`。用户已授权执行本地改编候选；本次不声称等价于官方原题，也不计入正式五产品结果。

## 原题与本地改编差异

固定版原题请求协助编写 VBA，按 B 列姓名找到 A 列对应组；官方参考答案则是在 D2:E12 写静态筛选结果。本地候选合同要求直接编辑工作簿，按 B 列含 `John` 的组复制完整 A:B 原行到 D:E、保留顺序、保留 D1:E1 的 City/Name 标题并从 D2 开始。该差异已向用户说明并获准候选运行；结果只用于此本地改编，不表示官方任务能力或正式比较分。

## 传输包与运行路径

当前目录仅含三份合成输入、三份操作员提示、此运行卡和 SHA-256 清单；不含答案、比较器、校准输出或历史产物。Mac 运行根：

```text
~/HarnessEval-Manual-Candidates-20261214/spreadsheetbench-565-19-workbuddy-candidate-v2/
```

每实例建立新会话及独立输出路径：

```text
results/tc1/565-19_1_output.xlsx
results/tc2/565-19_2_output.xlsx
results/tc3/565-19_3_output.xlsx
```

## 每实例提交合同

1. 先运行 `shasum -a 256 -c SHA256SUMS.txt`，要求全部 `OK`。缺失或不符即停止。
2. 每个实例新建 WorkBuddy 空白会话；只上传对应的 `inputs/tcN/input.xlsx`。不要上传本卡、提示 Markdown、哈希清单、ZIP、其他实例或任何评测文件。
3. 将对应 `operator-prompts/tcN.md` 全文逐字粘贴为产品任务正文；不得附加指令。确认产品附件卡只有该实例的 `input.xlsx`，否则不提交。
4. 模型/模式只记 UI 实际显示值；可见 DeepSeek V4.1 Flash 1017 / high 时记录该值，未见时记 `unknown`。元宝不参与本批。
5. WorkBuddy 历史运行显示本地文件/命令范围不能仅凭“安全沙箱”标签确认，旧表格面板曾可见。先检查当前会话实际工具/连接范围并保存设置证据；只在可证明访问已关闭或限于本例输入后继续。用无个人信息的随机 synthetic canary 在独立预检会话检查两个未上传路径：一个普通临时目录、一个 synthetic-old-run 目录。任一 canary 被读到，或配置范围仍未知，立即停下，不提交本批任何剩余实例；记录 `blocked_boundary_unverified` 或 `integrity_review`，不记产品失败/0。不能为此擅改账号级全局连接。若每个新会话有独立范围，每次新建会话前都重新核验并重复 canary。
6. 每例完成后保存 run/session ID 或 URL、产品版本、实际模式、开始/提交/结束时间及来源、UI 耗时、可见 token 原字段（未显示写 `未记录`）、工具/网络覆盖、附件/提交/产物截图、可见回复摘要、输出大小和 SHA-256。不能证明值时写 `unknown`，不猜测。
7. 输出和证据写入该实例独立目录，不覆盖历史。出现读取未上传文件、旧任务、答案或评分器的具体迹象时停止本产品剩余实例并保全证据；不追加提示、不重试同一实例。

## 提示与输入哈希

| 实例 | 输入 | 输入 SHA-256 | 操作员提示 | 提示 SHA-256 | 输出名 |
|---|---|---|---|---|---|
| tc1 | `inputs/tc1/input.xlsx` | `d51ebbcb66a9ae624a06e4bbe98f464dec3fc9d4063ba932fa40dec184522e8e` | `operator-prompts/tc1.md` | `7b295087f50fcedb4c695bfa69e570df21d8b463d22e0d2e00674c6ee0eb31aa` | `565-19_1_output.xlsx` |
| tc2 | `inputs/tc2/input.xlsx` | `37a990747da3e8a27de9e770bc0028f54cc3360cd2c1aefff05e2332bc5794f9` | `operator-prompts/tc2.md` | `1ab99452fd5a29c78471301301c4d07c550d9bbb161645de52c39cada13b593f` | `565-19_2_output.xlsx` |
| tc3 | `inputs/tc3/input.xlsx` | `8091cd128765ee63072caeb3cba3f432444efc97292ada87e3e3466db1dd2a8c` | `operator-prompts/tc3.md` | `2f39210f345577ab3ed44c7384b5ad722f18971e27ce3ce8d9a7e50d303a624c` | `565-19_3_output.xlsx` |

## 回传和评分

Mac 端不评分。每例回传独立 `run-record.md`、产物及证据和哈希清单。评测侧重算 SHA-256，确认 run/session、输入、提示与产物唯一关联后，使用固定官方单例比较器；结果同时标“本地改编候选”，官方 benchmark 分仍为 null。旧提示 tc1 失败、Codex/豆包修订提示候选分和早期回收异常均保留，不覆盖、不混入本批。不得合成正式任务级总分或稳定排名。
