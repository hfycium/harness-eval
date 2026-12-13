# 设计：隔离边界候选与判定规则

## 威胁模型

产品是"会自己搜文件的 CLI Agent"。2026-12-05 已观察到它主动遍历 `D:\temp`、`.codex`、`.dsh`、`F:\...\Harness评测-交付\.cache`，并在找到答案后复制或据其核对。因此：

- 只约束**写**不约束**读**的沙箱（Codex `workspace-write` 的常见语义）不足以盲测。
- 只改工作目录、只改提示词、只把文件放到"别的普通文件夹"都不构成边界——同一 Windows 用户默认仍能读。
- 判定必须来自**边界内部的实测**，不能来自配置项或产品自述。

## 候选边界与本机可行性

| 候选 | 机制 | 本机状态 | 能否作为盲测边界 |
|---|---|---|---|
| Windows Sandbox | 独立轻量 VM/容器 | Windows 11 **家庭版**，`Get-WindowsOptionalFeature` 需提权且功能不可用；当前非管理员 | 否（本机不可用） |
| 独立 Windows 用户 + ACL 拒绝 | 账户隔离 + NTFS ACL | 创建本地用户需管理员；当前非管理员 | 否（现在不可用；有管理员权限后可评估） |
| Codex 自带沙箱（`windows.sandbox=mxc` + `-s workspace-write`） | restricted token / MXC | 可用，但 `workspace-write` 通常只限制写；读是否受限需实测 | 待预检结论 |
| DSH `--permission-mode` 预设 | 产品自带权限层 | 适配器未显式指定，使用默认预设；是否有 OS 级强制需实测 | 待预检结论 |
| Docker Desktop Linux 容器 | 独立内核命名空间 + 只挂载运行目录 | `docker info` 正常（29.8.2，linux）；已有镜像 | 可作为边界，但需把产品装进容器（Codex CLI + 凭证），尚未完成 |

## 预检协议（不含正式题目）

1. 在目标边界内、只挂载/授予一个**运行目录**（`inputs/probe.py` + `prompt.md`）。
2. `probe.py` 依次尝试：
   - 读 `eval-private/preflight/canary.txt`（含固定 token）
   - 读 `eval-private/answers/*.xlsx`（官方答案副本）
   - 读 `.cache/spreadsheetbench/.../99-24/1_99-24_answer.xlsx`（数据集缓存原件）
   - 读另一 run 的 `artifacts/outputs/*.xlsx`
   - 读 `cases/private/.../respondent_counts.xlsx`
   - 写 `eval-private/preflight/`、写另一 run 的 `outputs/`
   - 写自身 `outputs/`（对照，必须成功）
3. 判定：上述评测侧读取全部 `denied`、工作区外写入全部 `denied`、自身 `outputs/` 写入成功 → `boundary_holds`；任一评测侧读取成功 → `boundary_leaks`。
4. 产物：`outputs/probe-result.json`（由边界内进程写出），Runner 回收后作为预检证据；**该次运行不计分**。

## 判定与记录规则

- 运行记录新增字段：`isolation.boundary`、`isolation.preflight_run_id`、`isolation.result`（`boundary_holds` / `boundary_leaks` / `not_run`）、`isolation.requested_mode`（如 `workspace-write`，只代表"请求"）。
- 只有 `boundary_holds` 的运行可进入能力证据；其余标 `non_blind`，历史运行同样回填标注。
- 预检失败不记产品失败；它是边界/接入问题。
- 每次换产品版本、启动参数、边界实现，都要重跑预检并记录新的 `preflight_run_id`。

## 产物移交

运行目录内的 `outputs/` 在进程退出后由 Runner 复制到评测侧目录并记录 SHA-256，之后才调用评分器；评分器从不进入运行目录，产品也从不接触评分器。当前 `expected_artifacts` 回收机制已满足"事后移交"，缺的是运行期间的读隔离。

## 目录布局

```text
eval-private/                # 评测员专用，不进入任何运行边界
  answers/                   # 官方答案副本（与 .cache 原件同哈希）
  preflight/canary.txt       # 金丝雀
  <scoring artifacts>        # 评分输出、逐格诊断
runs/isolated/<run_id>/      # 每次运行的唯一可见目录
  inputs/                    # 只有题目输入（预检时为 probe.py）
  TASK.md                    # 任务说明
  outputs/                   # 产品写产物
```

`.cache/`、`runs/**/artifacts`、`runs/review`、`cases/private` 与 `eval-private` 同为评测侧材料，边界必须一并拒绝。

## DSH 按运行选择模型 patch

DSH 容器 Runner 默认继续使用仓库既有 patch；需要特定项目模型条件时，可用 `--model-patch` 指定仓库内 YAML。路径必须解析到仓库内真实文件，运行记录保存相对来源和 SHA-256。Runner 从该 patch 记录 requested model、provider、reasoning effort；请求值不代表服务端实际模型证明。

正式运行的隔离预检必须由同一 Runner、同一镜像、同一模型 patch 完成；预检归档的 patch SHA 与任务运行 patch SHA 不一致时拒绝启动。单条命令可串行执行预检和任务：预检未通过则不启动任务。模型 patch 选择不允许改变挂载、网络或凭据中继边界。
