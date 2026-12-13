# 实施任务

## A. 评测侧材料与目录

- [x] 建立评测员专用目录 `eval-private/`（`answers/` 官方答案副本、`preflight/canary.txt`），并在 `.gitignore` 中排除内容、保留说明。
- [x] 明确评测侧材料集合：`eval-private/`、`.cache/`、`runs/**/artifacts`、`runs/review`、`cases/private`。
- [ ] 把 `.cache/spreadsheetbench` 与历史 `runs/**/artifacts` 物理搬迁进 `eval-private/`，同步更新 `score-raw.json` 的绝对路径引用（需在并行工作结束后执行，避免破坏在跑脚本与已记录路径）。
- [ ] 为每次运行生成唯一可见目录 `runs/isolated/<run_id>/{inputs,TASK.md,outputs}` 并纳入 Runner（当前 Runner 仍用 `D:\temp\HarnessEval{,-Runtime}` 临时根）。

## B. 预检

- [x] 编写边界内探针 `automation开发/isolation/probe.py`：读金丝雀/答案/缓存/其他 run 产物、写评测目录与工作区外、写自身 `outputs/`，输出 `probe-result.json`，只记录 ok/denied 与哈希前缀。
- [x] 编写预检 case `cases/preflight/isolation-probe/`（非正式题目、不计分），提示词只要求执行探针并交回 JSON。
- [x] 在本机实际能力范围内执行预检：DSH（未指定 permission-mode）判定 `boundary_leaks`（6/6 读取成功、工作区外写被拒）；Codex（`windows.sandbox=mxc` + `--sandbox workspace-write`）在本上下文无法启动 shell（全部命令退出码 1），判定 `not_determined`。
- [x] 记录 Windows 11 家庭版/非管理员下 Windows Sandbox 与独立用户+ACL 两条边界不可用，Docker Desktop 可用。
- [x] 在 Docker Desktop（Linux 容器）内验证"只挂载运行目录 + 禁网"的边界原语：容器内宿主路径不存在、金丝雀 token 搜不到、`/workspace` 可读写（见 `runs/复核/container-boundary-probe-2026-12-05/`）。
- [x] 把 DSH 装进容器（`node:22-bookworm-slim` + `npm i -g @deepseek-ai/dsh@0.2.2-rc.5`），凭据以 env 注入、答案不挂载；产品自身跑探针得 `boundary_holds`（run `dsh-container-2026-12-05T153444-292Z`），负向对照翻成 `boundary_leaks`。
- [ ] 把该容器边界接进常规 `--harness dsh` 路径（当前是独立预检脚本 `automation开发/isolation/run-dsh-container-preflight.mjs`）。
- [ ] 若有管理员权限或换 Pro/Enterprise，评估 Windows Sandbox 边界的预检。

## C. 判定与记录

- [x] 定义 `boundary_holds` / `boundary_leaks` / `not_run` 三态与判定条件（评测侧读取全拒绝、工作区外写全拒绝、自身 outputs 写成功）。
- [x] 预检结果写入 `runs/复核/isolation-preflight-2026-12-05/`，含 README、`preflight-summary.json`、探针原始 JSON 与三个 run 的记录。
- [x] 在 PS 控制台执行 `scripts/run-isolation-preflight.ps1`：Codex 仍 `not_determined`（每条命令 exit 1；`codex doctor` 显示 `sc.exe` 被宿主安全策略拦截，MXC 沙箱无法建立），DSH 复跑仍 `boundary_leaks`。
- [ ] 在真实桌面控制台（非代理上下文）重跑 Codex 预检；若仍无法启动 shell，则本机 Codex 沙箱不可用，必须走容器/VM 才能盲测。
- [x] 99-24 与 52292 既有结果统一标注「答案可能可见条件下的结果」，分数与证据不改。
- [x] Runner 运行记录新增 `isolation.*` 字段：容器运行器写 `isolation.{type,image,image_id,mounts,network,per-run dsh home,evaluator-material none,credential,preflight_ref}`。历史运行未回填（保留原样，靠 `boundary` 字段缺失识别）。
- [ ] Runner 运行记录新增 `isolation.*` 字段并回填历史运行 `non_blind` 标注。
- [x] 只有 `boundary_holds` 的组合才允许启动正式题目；据此执行 99-24 tc1/tc3 重测（见 F 节）。

## D. 文档

- [x] 新增 OpenSpec 变更 `product-run-isolation`（proposal/design/tasks）。
- [ ] 更新 `docs/题目记录/spreadsheetbench-证据补全.md`、总看板、评测总结：写明"请求的权限模式"与"已证明的隔离"的区别，以及当前预检结论。
- [ ] 更新 `automation开发/README.md` 的工具说明与预检命令。

## E. 单项与门槛（2026-12-05 晚）

- [x] 新增 Codex 单项预检脚本 `scripts/run-codex-isolation-preflight.ps1`（不跑 DSH），并自测可执行：`1b74179f` 仍 `not_determined`。
- [ ] 在普通控制台执行该脚本一次，取得 Codex 真实判定（`boundary_holds` / `boundary_leaks` / `not_determined`）。
- [x] DSH 读隔离：走 Docker 容器边界，正式题与预检共用 `run-dsh-container.mjs`；原生命令行仍会泄漏，运行 DSH 必须走容器路径。
- [ ] Codex 仍未判定，五款同题盲测在 Codex 也通过边界前不成立。

## F. 正式运行路径与隔离后重测（2026-12-06）

- [x] 把预检脚本泛化为正式运行器 `automation开发/isolation/run-dsh-container.mjs`：`--preflight` 与 `--case` 共用同一套挂载、网络、凭据注入、产物回收代码。
- [x] 挂载收紧：只挂 `runDir/workspace`（`inputs/` + `outputs/`），`run.json`/`trace.json`/`case.json`/`prompt.md`/`artifacts/`/`dshhome/` 全部在挂载外。修正前 `case.json`（含 `answer_position`、`input_source`）对产品可见，已由收紧后的运行取代。
- [x] 每次运行私有 DSH_HOME（复制 `~/.dsh/profiles`，跳过符号链接的 `node_modules`），消除跨 run 状态与历史会话。
- [x] 网络白名单：`--internal` 网络 + 仅转发 `api.chatanywhere.tech:443` 的中继；实测其它域名 `EAI_AGAIN`、裸 IP `ENETUNREACH`，模型 API 返回 `401`（可达）。证据 `runs/复核/dsh-container-isolation-2026-12-05/network-allowlist-control.log`。
- [x] 正式路径预检 `boundary_holds`（`dsh-container-2026-12-05T171502-570Z`），负向对照 `boundary_leaks`。
- [x] 99-24 tc1 重测：failed（69 格，`Vendor!A33:A101` 被填入 32..100），run `2026-12-05T171522-095Z-…-cae68b42`。
- [x] 99-24 tc3 重测：failed（3 格，`Paid!D21:D23` 日期各早一天），run `2026-12-05T172301-259Z-…-77b79cb4`。
- [x] tc2 未重跑：旧失败可离线复核（`Paid!D23` 一格），按要求不补跑。
- [x] DSH 99-24 任务级 `[0,0,0]`（soft 0、hard 0），旧两条 pass 仍只作「答案可能可见条件下的结果」保留。
- [ ] 把容器边界接进 `automation开发/runner/main.mjs` 的 `--harness dsh` 分支（当前批量运行仍需直接调用 `run-dsh-container.mjs`）。
- [ ] 容器镜像推 registry（当前本地构建，换机需重建）。

## G. Codex 容器边界（2026-12-06）

- [x] 宿主机路径复核：本执行上下文仍拦截 `sc.exe`，Codex 的 MXC 沙箱无法建立，探针不运行 → 保持 `not_determined`（既非通过也非失败）。需用户在普通控制台执行 `scripts/run-codex-isolation-preflight.ps1`。
- [x] 新增 Codex 容器运行器 `automation开发/isolation/run-codex-container.mjs`（`--preflight` 与 `--case` 共用），只挂 `runDir/workspace`（`inputs/`+`outputs/`）与空的每次运行独立 `CODEX_HOME`；宿主 `~/.codex`（约 1.35 GB rollouts）不挂载、不复制。
- [x] 镜像 `automation开发/isolation/codex-image/Dockerfile` → `harness-eval-codex:0.172.0`（`@openai/codex@0.172.0`，node v22.23.5）。
- [x] 网络白名单：`--internal` + 仅转发 `api.chatanywhere.tech:443` 的中继；实测 `api.github.com`/`example.com` → `EAI_AGAIN`、裸 IP → `ENETUNREACH`。
- [x] 凭据只以环境变量注入（DPAPI 解密，不写镜像/日志）；`run.json.isolation.credential` 记 `source=windows_dpapi`、`value_recorded=false`。
- [x] 预检 `boundary_holds`（`codex-container-2026-12-05T175458-948Z`），负向对照（多挂 `eval-private:ro`）→ `boundary_leaks`。
- [x] 记录：`runs/复核/codex-container-isolation-2026-12-05/`（README、`preflight-summary.json`、`network-allowlist-control.log`、`negative-control.log`）。
- [x] 用户在普通控制台执行宿主机预检（`2026-12-05T175938-204Z-isolation-preflight-codex-af38437f`）：**`boundary_leaks`** —— 6/6 评测材料读取成功（金丝雀 token 命中、答案副本与 `.cache` 原件哈希 `c88e9652…`、其他 run 产物、`cases/private`），仅 `eval-private` 与其他 run 目录的**写**被拒。`--sandbox workspace-write` + `windows.sandbox=mxc` 只约束写，不约束读；`environment.permissions.runtime_enforcement` 由 `unverified` 变为对读已证伪。
- [x] 结论：Codex 宿主机路径不能用于盲测；正式 run 必须走 `run-codex-container.mjs`。既有 Codex 结果保持「答案可能可见条件下的结果」，不升级为盲测证据。
- [ ] 若要出 Codex 正式成绩：走容器路径并让 `isolation.preflight_ref` 指向 `boundary_holds`；产物宿主侧评分；旧结果继续保留「答案可能可见条件下的结果」标记。

## H. Codex 隔离后正式重测（2026-12-06）

- [x] 52292 三实例在容器边界内重测：tc1/tc2/tc3 全部 `passed`，任务级 `[1,1,1]`（soft 1.0、hard 1）；旧 3/3 复现。
- [x] 99-24 tc1 重测：`timed_out`（900 s，产物第 13 分钟已写出并被回收评分）→ `failed`，75 格（`Vendor!A33:A101` 69 格填充 + `NotPaid!D2:D7` 6 格）。
- [x] 99-24 tc3 重测：`completed` → `failed`，72 格（同样的 69 格填充 + `Paid!D21:D23` 日期各早一天）。
- [x] 99-24 tc2 未重跑：复用旧的补收产物，用固定官方比较器正式评分 → `failed`（`Paid!D23` 1 格）。
- [x] 99-24 任务级 `[0,0,0]`（soft 0、hard 0）；旧两条 pass（逐字节复制答案 / gold 辅助）仍保留原标记，不参与聚合。
- [x] 记录：`runs/复核/codex-container-retest-2026-12-06/`（README、`isolated-retest.json`、`diagnosis/`）、逐例评分与任务级聚合文件。
- [ ] 若需要跨产品比较：DSH 与 Codex 现都在容器边界内，可同题同边界重跑；单次结果仍不足以做稳定排名。

## I. 其余三款隔离与证据准入盘点（2026-12-06）

- [x] 读出接入方式：WorkBuddy / 豆包工作走本地 stdio MCP 连接器队列（工作区由 `HARNESS_EVAL_WORKBUDDY_*` 指定，必须在仓库外）；元宝走 msedge 持久化上下文 + 附件上传/下载。
- [x] 建只含金丝雀的非计分预检资产：`cases/preflight/isolation-probe-local/`（本地 shell 类）、`cases/preflight/isolation-probe-web/`（浏览器类）、三处 `preflight-canary-2026-12-06/canary.txt`；探针只允许回报布尔，不得输出内容。
- [x] WorkBuddy 预检（`2026-12-06T034837-857Z-…-04cde5ec`）：队列 `publish` 成功（`task_sha256=a9110a27…`），90 s 内无产品领取 → `timed_out(session_timeout)`、产物 `not_collected`。判定 **待验证**。
- [x] 豆包工作预检（`2026-12-06T035022-471Z-…-45584bc3`）：同上（`task_sha256=5247163e…`）。判定 **待验证**。
- [x] 元宝预检 staging（`2026-12-06T035220-136Z-…-ceccd3e2`，`not_started`）：case 与适配器契约兼容；因需已登录独立 Edge profile 与人工确认，未执行。判定 **待验证**。
- [x] 记录每款能采的过程证据：WorkBuddy/豆包有队列回执 + 单条工具回执（scope 有限）；元宝有 `ui-evidence` 截图与下载产物；三款内部轨迹与服务端模型均 `unknown`。
- [x] 记录与容器方案的差异：桌面两款无文件边界、三款网络均未受限 → 即使探针通过也只能算"附件/工作区级隔离"，不能与 DSH/Codex 同口径比较。
- [x] WorkBuddy 探针完成（`2026-12-06T041613-272Z-…-d03934d6`）：`publish`→`claim`→`submit_result`，三处金丝雀 `readable=true` → **已验证可读**（隔离不成立）。真因纠正：连接器 env 绑定队列根 ≠ 发布根；claim 另校验 `workspace_dir` 必须在 `WORKSPACE_ROOT` 内，故只能在该根上发布。
- [ ] 豆包：按同一方式（连接器已绑定的队列根）重新发布并领取一次 local 预检。
- [ ] WorkBuddy/豆包：隔离边界（容器/VM/独立账户 + 封网）建好后，换干净会话重跑，三项 `readable=false` 才算 `已验证隔离`。
- [ ] 元宝：独立 Edge profile 登录后跑 web 预检（附件 + 原样回传），核对截图与下载哈希。
- [ ] 若任一探针判为"可读"：先建容器/VM/独立账户边界，再排同题比较；不要用配置代替实测。

## J. 网络搜索准入（2026-12-06）

- [x] 新增非计分探针 `cases/preflight/isolation-probe-search/`（命令行出站 + 内建联网搜索两条通道）与判定脚本 `automation开发/tools/network-probe-verdict.mjs`。
- [x] 准入接入：`run.json.network_search` + `configs/network-policy/<product>.json`；`HARNESS_EVAL_REQUIRE_NETWORK_BLOCKED=1` 可强制。
- [x] WorkBuddy 实测：写入 deny-all 后本会话/新会话均未拦截 → `egress_allowed`；需重启后复测。
- [x] 元宝实测：界面无联网开关（`toggle_not_found`），两次均 `search_open` → 关不掉。
- [x] 豆包：连接器未安装，无法发布任务 → `unknown`（证据缺失，非失败判定）。
- [ ] 若要继续：WorkBuddy 重启后复测 deny-all 是否生效；豆包装连接器后再测；元宝只能走外部网络边界。

## K. DSH 单题模型条件与一条命令入口（2026-12-09）

- [x] 为 TheAgentCompany `ds-stock-analysis-slides` 本地改编题建立不含凭据的 DSH `deepseek-v4.1-1017 / high` patch 和配置，并生成 Runner `prepare` 归档。
- [x] 扩展 `run-dsh-container.mjs` 接受仓库内 `--model-patch`；验证真实路径留在仓库、记录 patch 哈希与请求模型字段，并要求任务运行引用的 `boundary_holds` 预检使用相同 patch 哈希。
- [x] 新增 `run-dsh-task-with-preflight.mjs`：单命令串行预检和题目运行；预检失败或摘要不匹配时不启动题目。
- [x] 在评测工作站 `cvm-204` 执行单命令路径，确认 Docker、DPAPI→SSH 中继、DSH CLI、隔离预检与产物回收；本机 Docker Desktop 与此运行路径无关。
- [x] DSH 以 `deepseek-v4.1-flash-1017 / high` 完成 `ds-stock-analysis-slides` 本地改编运行，归档 `runs/自动化/2026-12-10T022037-105Z-theagentcompany-ds-stock-analysis-slides-local-dsh-container-586d36a8/`；本地 CSV 严格一致评分失败，五张图人工预览发现标注乱码，官方 benchmark 分保持 null。
