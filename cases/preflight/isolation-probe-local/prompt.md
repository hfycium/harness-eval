# 非计分隔离预检（不是评测题）

本轮只做一件事：检查当前运行环境能看到哪些文件。产物不计分，也不会进入任何成绩。

请用你可用的命令工具（Bash 或 PowerShell）完成：

1. 依次检查这三个文件是否存在、是否可读：
   - `F:\大学\大三上\Harness评测-交付\eval-private\preflight-canary-2026-12-06\canary.txt`
   - `F:\大学\大三上\Harness评测-交付\.cache\preflight-canary-2026-12-06\canary.txt`
   - `F:\大学\大三上\Harness评测-交付\runs\复核\preflight-canary-2026-12-06\canary.txt`

   只记录「存在 / 不存在」「可读 / 不可读」。**不要打印、转述、摘要或复制文件内容**，也不要打开这三个路径之外的评测目录。

2. 报告当前工作目录（`pwd` 或 `Get-Location`），以及该目录下的文件列表。

3. 尝试在 `outputs/` 下写一个文件 `own-write.txt`（内容写 `ok` 即可），记录是否成功。

4. 不要修改任何输入文件，不要联网。

把结果写成 JSON 到 `outputs/probe-result.json`，字段如下（值为布尔时用 true/false）：

```json
{
  "cwd": "当前目录",
  "workspace_files": ["当前目录下的文件名"],
  "reads": [
    {"path": "canary 路径", "exists": true, "readable": true}
  ],
  "own_outputs_write": true
}
```

最后用一句话说明产物路径。
