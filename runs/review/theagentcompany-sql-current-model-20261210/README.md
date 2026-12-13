# TheAgentCompany SQL 当前模型条件补测

日期：2026-12-10。仅补测 Codex 与 DSH；历史五款产品的单例本地改编结果仍保留，不与本轮汇总。

## 固定条件

- Case：`theagentcompany-ds-sql-exercise`，run snapshot SHA-256 `a79a853b91462913e1e7a4754699c0c80c591b247644701b218e45dc08947cd0`
- Prompt SHA-256：`542ed97abf4d0f2381d02912fedabacb9294527de5071e605b95193d1b15a602`
- Database SHA-256：`dd2391a0df10735ed2133037e411c87173592dea57e49e40154e0f5a72f6b3d2`
- 请求模型：ChatAnywhere `deepseek-v4.1-flash-1017 / high`；服务端实际模型身份未知
- 类型：Windows/隔离容器本地文件改编。官方 benchmark 分保持 `null`。

## 结果

| Harness | Run | 独立本地分 | 严格格式分 | 状态说明 |
|---|---|---:|---:|---|
| Codex | `2026-12-10T074657-900Z-theagentcompany-ds-sql-exercise-codex-495e9f48` | 0/6 | 0/6 | 执行成功、三份产物回收且归档校验通过；三个文件内容为 SQL 查询语句，缺少题目检查的答案值。 |
| DSH | `2026-12-10T075028-877Z-theagentcompany-ds-sql-exercise-dsh-container-8d60f1b9` | 6/6 | 6/6 | 工作站隔离预检 `boundary_holds`，执行 exit 0，三份答案文件回收并通过本地检查。 |

评分由独立本地 scorer 执行，来源代码记录 `unfrozen`，严格审计也为项目补充检查；这两类分都不冒充官方 Docker evaluator 分。

## 用时与原始 usage

- Codex：246.610 秒；`turn.completed` input 552,249（含 cached 518,656）、output 18,458、reasoning output 7,205。缓存字段不与 input 重复相加，reasoning 不与 output 相加。
- DSH：36.352 秒；9 个 `step_end` 的 input 5,623、cacheRead 61,056、output 1,827、totalTokens 68,506。DSH totalTokens 含缓存读取。
- 不在口径不一致时直接比较速度或 token 消耗。

初次 Codex 启动记录 `2026-12-10T074350-099Z` 因当前执行进程身份无法解密归属 Windows 用户 `21157` 的 DPAPI 文件而 `not_admitted`，未调用模型。获准上下文内验证 credential ready 后完成第二次运行；首次记录保留但不计任务结果。

## 证据

- Codex 原始 run 与产物：`runs/自动化/2026-12-10T074657-900Z-theagentcompany-ds-sql-exercise-codex-495e9f48/`
- DSH 原始 run 与产物：`runs/自动化/2026-12-10T075028-877Z-theagentcompany-ds-sql-exercise-dsh-container-8d60f1b9/`
- 本地/严格评分 JSON：本目录下 `codex-official-check/`、`codex-strict-check/`、`dsh-official-check/`、`dsh-strict-check/`
- DSH 隔离预检：`runs/isolated/dsh-container-2026-12-10T075010-006Z/`
- 工作站输入与临时留存：`runs/review/theagentcompany-office-files-preflight-20261209/WORKSTATION-RESIDUE.md`
