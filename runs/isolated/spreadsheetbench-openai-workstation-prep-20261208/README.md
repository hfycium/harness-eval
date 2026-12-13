# SpreadsheetBench Codex 工作站准备与试跑材料

更新时间：2026-12-08

此目录保存本轮工作站隔离准备、题目候选和 Codex 试运行的本地副本。正式结论、逐题推荐、评分校准结果、六次运行摘要与待办见 [`../../review/candidate-pilot-20261208/README.md`](../../review/candidate-pilot-20261208/README.md)。

## 运行材料

- `candidate-audit/`：固定版本候选输入、提示、答案隔离副本、哈希清单与校准脚本。答案只供评测侧使用，没有挂载进 Codex 容器。
- `results/<run_id>/`：本地回收的 `run.json`、`trace.json`、`events.jsonl`、stdout/stderr、prompt、输入副本和产品产物。
- `results/*-score.json`：六个实例的官方单例评分原始记录副本。
- `secure-codex-run-ssh.mjs` 与 `secure-preflight-ssh.mjs`：通过本机 DPAPI credential loader，将凭据经 SSH stdin 交给工作站，不将密钥写入命令行或仓库。

## 已确认条件

- 工作站：`cvm-204@10.108.2.65`；隔离预检 `codex-container-2026-12-08T065005-266Z`，verdict `boundary_holds`。
- Codex CLI：`0.172.0`；容器镜像 `harness-eval-codex:0.172.0`。
- 实际试跑使用 ChatAnywhere 请求 `deepseek-v4.1-flash-1017`，reasoning `high`，Responses API；服务端实际模型身份 unknown。
- OpenAI CLI 登录受区域 403 拒绝，未用 OpenAI 账号完成试跑。用户随后授权 ChatAnywhere fallback。
- 所有试跑均与正式产品比较隔离，不计入正式成绩。

详细运行边界、模型/token 证据、试跑异常、题目建议以及正式评测前准备项见 review 记录。
