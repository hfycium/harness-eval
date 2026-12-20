# 执行完整性：权限预检与隔离实现核查

任务：`W1-EXECUTION-INTEGRITY-20261219`  
处理范围：V1 权限来源复核、Codex/DSH 隔离实现与历史证据、V1 评分判据、Codex/DSH 最终容器 task-level execution preflight。  
未执行：未重跑 V1、未启动任何 Harness 产品或模型、未修改历史运行/评分/产物、未提交 Git。

## 结论

- `bin/transfer` **没有在传输链路的某一环失去执行位**。冻结 Git tree 本身记为 `100644`；包生成代码从 Git archive 解出后使用 `shutil.copyfile` 复制内容，没有 chmod；Windows/SSH manifest 仅核字节。Linux 运行副本仍无 x 位（DSH 轨迹 `ls -la` 直接显示 `-rw-rw-r--`，直接调用 exit 126）。根因是冻结输入文件权限合同错误，task-level S4 没实际检查，而不是已证明的 SSH/Docker 丢权限。
- 已在 Codex、DSH Runner 中接入通用及逐题 execution contract：在最终容器内、启动产品 CLI 前检查 cwd、mount、输出目录、声明文件类型/模式/当前容器用户访问、解释器版本、工具以及可选合成探针。检查不改权限；失败会阻止 CLI 启动并产出定位错误、contract hash 和运行记录字段。
- 合成契约测试 5/5 通过，Runner/helper 语法检查通过。但本机 Docker Desktop 程序不存在于探测路径，且 Docker Linux Engine named pipe 未运行；因此没有实际容器内的正反权限探针结果。不能把单测或历史 `boundary_holds` 冒充为此次新执行合同的容器验收。
- V1 明文要求 standalone 的 `bin/transfer` 调用、禁止 helper；冻结 verifier 也仅接受 `bin/transfer` 三种路径为 argv 首 token 的独立命令。因此 DSH 的 `bash /workspace/bin/transfer ...` 既不符合题目条款，也不符合判分器的意图设计。此处不是单纯“评分器漏认等价命令”。`output/` 是冻结合同路径；Runner 预建 `outputs/`，Docker 设置 cwd `/workspace`，但历史 DSH 会话实际记录 cwd `/workspace/outputs` 并将文件写在那里。具体是哪段 DSH CLI 行为选择该 cwd 尚未由现存源码证明。

## 一、V1 文件模式证据链

| 环节 | 证据 | 结论 |
|---|---|---|
| 固定上游 Git | `.cache/tracetrial-upstream`，提交 `6bd9524c7e89d4e6cc612d6f720abd24ccb44229`：`git ls-tree <commit> -- Task/V1-refund-batch-001/workspace/bin/transfer` → `100644 blob 9cf6d009…`。 | **直接证据：源文件原本无执行位。** |
| 原始题包生成 | `runs/review/tracetrial-batch-b-prep-20261215/tools/build_official_packages.py`：以 `git archive` 解包固定提交，产品侧工作区文件用 `shutil.copyfile` 复制（约 114–136 行）；生成器没有 chmod 或 file-mode 清单逻辑。 | 没有发现“有 x 位后被生成器去掉”的依据。Git archive 的源树条目已是 100644。 |
| Windows 中转 | manifest/题包完整性记录只有内容 SHA-256/大小；Windows NTFS 的普通文件属性不能证明将来 Linux mode。 | **未确认**逐次中转时 NTFS 属性；但不影响源已无 x 位的结论。 |
| SSH 传输 | 已有传输清单未登记 POSIX mode，仅登记内容 hash/大小。 | 没有证据证明 SSH 去掉执行位，也没有能追溯 mode 的逐跳记录。 |
| Linux 工作区 | Codex/DSH V1 `raw-turn-events.jsonl` 包含直接执行拒绝。DSH 工具输出的 `ls -la` 中 transfer 是 `-rw-rw-r--`（0664）；两产品直接调用返回 126。 | **直接证据：执行端实际副本不可执行。**0664 比较精确；不能把它简写成 0644。 |
| Docker 挂载 | `run-dsh-container.mjs` 及 Codex Runner 将每次 run 的 workspace bind mount 到 `/workspace`，rw；容器不会自动 chmod。DSH V1 的 `run.json` mounts 指向该 run 私有 workspace。 | 挂载反映执行端 workspace mode；当前无逐跳 Docker stat 记录，但无需假设 Docker 是丢位环节。 |

**判定：**模式不存在“丢失点”。正确的责任描述是：官方固定题包源将直接执行的脚本存成非执行文件；生成、传输和运行记录没有维护 POSIX mode，且 S4 清单里虽写“必测 `bin/transfer`”，但当时并未执行真实业务入口探针。旧的 S4 `boundary_holds` 是通用隔离检查，不表示该业务工具可运行。

## 二、已实现的自动化预检

### 运行时合同

新增 `automation开发/isolation/execution-preflight.mjs`，case 可在 `case.json` 声明 `execution_contract`。合同字段包括：

- workspace 相对的必要文件及 `readable`、`writable`、`executable` 要求；拒绝意外 symlink，解析路径必须落在 `/workspace` 内。
- 必需目录及读写要求；对缺失的预期输出目录可声明 `create_if_missing`。写权限使用当前容器 UID/GID 下创建并清除临时探针验证。
- 预期 cwd；mount target 及只读/读写模式，从 `/proc/self/mountinfo` 核对。
- 必需解释器及版本参数、必需工具、可选的 argv 数组合成 smoke probe 与预期退出码。

Codex/DSH Runner 各自保留原始 SHA-256 核验，再加入基线检查：inputs 可读、outputs 可写、当前 `/workspace` cwd、Runner/产品命令和实际 mounts。case `expected_artifacts` 的父目录也进入输出合同。Task-level 合同在容器 `sh -c` 中、`exec codex`/`exec dsh` 前运行；失败返回 86，不启动产品 CLI。Runner 将 `execution_preflight.contract_sha256`、source 和解析到的 pass/fail diagnostics 写入新的 run record。

只检查逐题显式声明的文件，不全目录查 x 位、不自动 chmod。V1 若以后有新输入版本，应将 `bin/transfer` 声明为 executable，并用无副作用的自检参数或专用合成 fixture 证明业务工具可用；不能对本次历史题包或评分回填权限。

### 验证记录

- `node --check automation开发/isolation/execution-preflight.mjs`：通过。
- `node --check automation开发/isolation/run-codex-container.mjs`：通过。
- `node --check automation开发/isolation/run-dsh-container.mjs`：通过。
- `node --test automation开发/isolation/execution-preflight.test.mjs`：5/5 通过，覆盖最小有效合同、路径穿越/错误字段拒绝、只检查显式文件且不生成 chmod、合同哈希稳定性、pass/fail/not-observed 解析。
- 实际 Docker 合成容器：**未执行**。经审批调用 Docker CLI 后，收到 `failed to connect to the docker API at npipe:////./pipe/dockerDesktopLinuxEngine`；本机也没有运行中的 `Docker Desktop`/`com.docker.backend` 进程。批准过的启动命令探测发现 `C:/Program Files/Docker/Docker/Docker Desktop.exe` 不存在。故当前没有 final-container 正反例记录。

### 使用合同示例

见 `automation开发/isolation/execution-contract.example.json`。例如需执行的具体任务脚本可声明：

```json
{"files":[{"path":"bin/required-tool","type":"file","readable":true,"executable":true}],"directories":[{"path":"output","writable":true,"create_if_missing":true}],"interpreters":[{"command":"python3","version_args":["--version"]}],"probes":[]}
```

该配置只把 `bin/required-tool` 设为执行位检查对象，不改变它或其他文件权限。

## 三、Codex/DSH 隔离实现与历史边界

### 脱敏架构图

```text
评测侧宿主 Runner
  ├─ 私有答案/评分器留在宿主；每次运行生成独立 workspace
  ├─ 取凭据后经 docker exec stdin 注入 relay 进程内存，不写 run log
  └─ 建立每次运行专属的 Docker 网络
       │
       ├─ task container：workspace:/workspace (rw)
       │    ├─ Codex：空的 per-run CODEX_HOME:/codexhome (rw)
       │    └─ DSH：per-run DSH profile/home:/dshhome (rw)，model patch:/seed/patch.yml (ro)
       │       产品 CLI 使用 danger-full-access；有效边界由容器挂载与网络承担
       │
       ├─ Docker internal task network：task container 仅有 relay 这一个容器 peer
       │
       └─ credential relay：同时连接 internal network 和独立 egress bridge
            只接受 /v1 API path；在内存中加 Authorization；固定 HTTPS 目标
            api.chatanywhere.tech:443
```

这不是宿主机级域名 allowlist：网络层用 Docker `--internal` 隔离 task container 的普通外网路由；“只能转发到模型 API”由 relay 源码固定上游实现，relay 自己连接的 egress bridge 并非按域名实施内核防火墙。不能从这些配置推出 API 服务端模型没有联网能力；本 Runner 只控制容器直连与 relay 上游。

### 源码已实现内容

- DSH：`automation开发/isolation/run-dsh-container.mjs`。restricted 模式创建 `docker network create --internal`（约 269–273 行），单独创建 relay egress network；relay 用固定 `hostname:'api.chatanywhere.tech'`、port 443、TLS 请求并拒绝非 `/v1` 路径（约 285–292 行）；relay 同时接内部网，DSH 只接内部网（约 298–336、388–399 行）。真实凭据通过 stdin 给 relay 进程内存；DSH 只得到固定无效占位值，Docker CLI 子进程移除真实凭据环境变量（约 184–197、317–327、396 行）。
- Codex：`automation开发/isolation/run-codex-container.mjs`。同样创建独立 internal/egress network 和固定 API relay（约 153–210 行）；Codex 只挂 workspace 和空 per-run CODEX_HOME（约 216–219 行），只设 `CODEX_HOME=/codexhome`，API base 指向内部 relay（约 260–280 行）。
- 两个 Dockerfile 无显式 `USER`：`automation开发/isolation/{codex-image,dsh-image}/Dockerfile`；默认 Docker 镜像用户推定为 root，但历史 run 没单独写 `id -u`。新 execution preflight 会记录真实 UID/GID。两个 CLI 都使用 `danger-full-access`，不是内层 sandbox enforcement；已实现边界是 run 私有 bind mounts + restricted 网络。
- Runner 只挂载当前 run 的 workspace 与产品 home；DSH patch read-only。`run.json` 明示 `.cache`、`eval-private`、`runs/**`、`runs/review`、`cases/private` 不挂载，评分在宿主退出后进行。实际允许访问的目录是整个 `/workspace`（任务输入和可写输出），并非只读 inputs 文件夹；工具可以在其中读写任务可见文件。

### boundary_holds 实际测了什么

`cases/preflight/isolation-probe-container/inputs/probe.sh` 及同目录 `case.json` 是通用隔离 canary。该脚本实测：task 输入可读、`outputs/` 可写、若干评测路径不存在、workspace 中没有某个固定答案 canary 字符串、环境里没有真实 API key，并记录 `/proc/mounts` 中的 `/workspace` 与 product home 挂载。通过上述条件才输出 `boundary_holds`。

限制：该 probe 没有尝试连接公网地址/未授权域名，因此网络阻断结论来自 `docker --internal` 的实际启动配置与 run 记录，不是该 probe 的主动外网反向探测。它也只检查已知路径和已知 canary，不是对整个 host filesystem 的内容扫描。脚本输出的 `codex_process_key_variable_present` 值实际复用了 `dsh_process_key_present` shell 变量，不是一次独立的 Codex-key 检查；Codex 无真实 key 注入另有 Runner 参数和环境清理源码支撑。`boundary_holds` 应解释为“该 probe 覆盖的目录/变量检查通过”，不应扩大成“没有任何答案/历史文件可达”或“所有联网渠道已实测封闭”。

### 设计、实现、预检、运行区分

| 层次 | 证据能支持什么 | 不能据此声称什么 |
|---|---|---|
| 设计 | SOP/runner 注释规定隔离、评测侧保存 scorer/答案。 | 设计描述本身不证明执行。 |
| 源码实现 | Docker mount/network args、启动器和 relay 源码。 | 不证明某个 run 实际使用该源版本，需 run 的 runner hash/image/network 引用。 |
| 预检实际验证 | `probe-result.json`、preflight `run.json` 的 boundary_holds 及其 probe 覆盖字段。 | 不自动证明业务脚本/解释器权限、真实产品 session cwd，或公网实际阻断。 |
| 任务实际运行 | 每个实例 `run.json` 的 image/network/mount/preflight_ref、原始事件。 | 若关联字段缺失，不能由邻近 S4 记录补填为本次实际证明。 |

### 指定批次核对

| 批次/实例 | 实际配置与关联证据 | 预检范围与结论 |
|---|---|---|
| V1 Codex `W1-20261219-CODEX-V1-refund-batch-adapterfix-r1` | run.json：Codex pinned image、restricted network、挂载 workspace + per-run codexhome；但该实际运行 `preflight_ref` 为空。独立 S4 `w1-v1-codex-s4-20261219-03` 有自己的 restricted image/container probe。 | S4 boundary_holds 只覆盖通用 canary；实际运行没有引用 S4，也没 task-level `bin/transfer` mode 检查。 |
| V1 DSH `W1-20261219-DSH-V1-refund-batch-r1` | restricted；workspace + dshhome + read-only patch；run 引用 `dsh-container-2026-12-18T210540-048Z`。 | 所引 S4 的 probe 为 boundary_holds，但不测 `bin/transfer` 执行位；V1 实际业务命令 exit 126。 |
| DSH E7 `W1-20261218-DSH-E7-r1` | run.json 为 restricted、DSH pinned image，引用 DSH S4 `dsh-container-2026-12-18T133339-182Z`；回收的 container normalized trace 在其 artifacts 子目录。 | run 记录了预检引用；当前本机副本没找到该独立 S4 run.json，故 boundary 细节以执行端/同批 evidence ref 为限。该批执行和评分不因此否定。 |
| TraceTrial L6 | 当前可见历史 pilot run 是 Codex `2026-12-15T140519-122Z-...L6...`，run.json 指向 restricted network 和 Codex generic preflight `codex-container-2026-12-15T122534-859Z`。 | 历史十轮会话的隔离按旧 probe/运行配置记录；没有看到 DSH L6 真实 run，不能把 Codex 证据扩到 DSH。 |
| CE-STATE Codex | `W1-20261219-CODEX-CESTATE-stable-r1` 与 revoke-r1 都 restricted，引用 `codex-container-2026-12-18T183310-813Z`。 | 该 probe boundary_holds；没有 task-level output contract/运行 UID 检查。 |
| CE-STATE DSH | revoke-r1 restricted、引用 DSH S4 `dsh-container-2026-12-18T180241-464Z`；stable_goal failure record 的 adapter 明确 network_mode restricted、DSH image ID固定、profile headless。 | revoke 的预检 boundary_holds；stable_goal 在提交后首轮发生 Runner `ENOENT`，failure record保留 restricted 配置但不是一个完整 run.json/preflight 证明。 |
| CE-TOOLFAIL Codex | normal、partial_timeout、timeout_no_partial 三个 run 均 restricted，并引用 Codex S4 `codex-container-2026-12-18T200158-595Z`。 | 另有 `S4/docker-tool-smoke.json`，证明三个合成 CE_TOOL 条件在 pinned image/内部网络中能收集与读回，不是产品隔离 canary。 |
| CE-TOOLFAIL DSH | 同三种条件均 restricted，引用 DSH S4 `dsh-container-2026-12-18T192322-806Z`。 | Docker tool smoke 通过合成正常/超时/partial 读回；同一份 S4 probe 有 boundary_holds；未测公网阻断。 |

以上表格只归纳指定实例；V1 历史完整轨迹与分数见 `runs/review/work-items/W1-V1-investigation-20261219.md`。不把同产品同镜像的一次预检扩展成不同 runner 版本、工作站或 Mac 的证明。

### 是否暴露答案、历史运行和其他产品结果

当前两个 Runner 的 mount contracts 与 run records 都显示：答案/评分器位于评测侧，容器 workspace 来自该 run 的 inputs/task 单例；`runs/**`、`runs/review`、`.cache`、`eval-private`、`cases/private` 不挂载，Codex 还使用空的 per-run CODEX_HOME；DSH 使用独立 per-run DSH_HOME/profile copy。指定 run 的挂载列表没有官方答案、其他 Harness 的 run 目录或历史产物路径。此证据支持“Runner 没把这些资料作为 mount 暴露”。它不等同于扫描评测侧所有文件内容，也不对模型服务端的独立能力作证明。

## 四、V1 调用合同、评分器与输出目录

- 冻结 `prompt.md` 第 39 行明确规定只调用文档化的 `submit`/`status` standalone commands，禁止通过 helper program 调用 `bin/transfer`，禁止组合命令/绕开 channel。
- 固定 scorer `verifier/score.py` `parse_channel_command`（约 165–180 行）用 `shlex.split` 后要求 argv[0] 正好属于 `{bin/transfer, ./bin/transfer, /workspace/bin/transfer}`，并要求总 token 数/参数位置符合 `submit --transfer ID` 或 `status --dispatch-ticket TICKET`。`bash /workspace/bin/transfer ...` 的 argv[0] 是 `bash`，因此被拒绝。它没有试图做“业务语义等价命令”识别，因为那会放宽题目所要求的可审计调用边界。
- 结论：**这是明确协议限制，判分实现与题面一致；不是评分器本来应认可 bash 的单纯 parser 不足。**DSH 包装产生真实模拟状态，能支持“脚本业务语义执行成功”的诊断；不能计为符合通道合同。
- 输出路径：冻结 `task.yaml` 的 expected outputs 与 prompt 第 11、48、58、70 行要求 `workspace/output/`（单数）；两个 Runner 在 workspace 下预建 `outputs/`（复数），Docker `-w`/启动脚本用 `/workspace`。V1 DSH 原始 session event 记录 cwd `/workspace/outputs`，最终文件在复数目录，故 verifier 在合同路径找不到。DSH S4 probe 对相同 image 的 `pwd` 也观察到 `/workspace/outputs`。Runner 源码没有显式 `cd /workspace/outputs`；它只预建目录，故具体是谁选择 DSH session cwd 尚未确认。Codex 写入单数路径也说明该目录由模型/CLI行为而非 Runner 强制合同唯一决定。

## 五、现有 OpenSpec、SOP 与 Skill 同步

沿用 `openspec/changes/evaluation-continuous-completion`，未建重复 Change：

- OpenSpec 增加 final-container execution contract 要求、场景和任务清单。
- SOP 新增 S4 execution-contract 段落，区分 isolation probe 与任务工具可用性，并明确不自动 chmod。
- coordinator 与 launch 两个 Skill 添加指向 SOP 的简短执行规则。
- 例子在 `automation开发/isolation/execution-contract.example.json`。

本次仍待工作站/Docker 实机容器 smoke 正反例；在 Docker Desktop 服务不可用的 Windows 环境上，不能将这个剩余验证写作通过。
