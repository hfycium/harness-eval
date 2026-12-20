# Harness 网络与文件隔离：源码调查

日期：2026-12-19。范围：只读源码与仓库内运行证据；未启动模型/产品、未改配置、未读取凭据值。证据分类见各节：**实现且有运行证据**、**实现但缺运行验证**、**仅设计**、**技术推断**、**未知**。

## 结论摘要

- Codex/DSH 的受限容器设计：产品容器接入 Docker `--internal` 网络，API Relay 双网连接；Relay 独自连接有外网出口的 bridge，固定上游到 ChatAnywhere TLS 443。Relay 将真实密钥放在进程内存并添加 Authorization。源码见 `automation开发/isolation/run-codex-container.mjs`、`run-dsh-container.mjs`。**实现且有运行证据**：历史容器预检和后续批次记录；每次运行是否真启用需查其 `run.json.isolation`，不能由源码推定。
- 此机制实际达到“产品容器只可经 Relay 请求固定上游主机/端口，路径限 `/v1` 前缀”的应用层目标；不是仅给产品设置普通 HTTP proxy。它并未在源码层限制 HTTP 方法、具体 API endpoint、请求 JSON 类型或模型名称。Relay 主机 DNS 解析后由 Node `https.request` 直接连出；主机/宿主 Docker daemon 的其他网络不在该隔离范围内。故“只允许指定模型 API”没有完整实现；“不允许其他外网”对产品容器由 internal 网络路由设计实现、运行探针可支持，但不能等同于对 relay/宿主本身封禁外网。
- 文件边界：Codex 挂载每次运行 workspace 和空的独立 CODEX_HOME；DSH 挂 workspace、独立 DSH_HOME、只读配置 patch。评分器、答案和 runs 目录原则上不挂入。输入文件是否只读取决于 workspace 内具体文件/挂载实现，workspace 整体可写以便产品产出，不能称输入只读。预检 Canary 验证某些被测路径不可读，不能证明所有旁路/所有批次无答案污染。
- 重要技术债：Relay 仅检查 URL path 前缀 `/v1`，保留任意请求方法和 API body；如上游 API 在该前缀下提供非模型能力，源码未阻止。Relay egress 网络本身不是 Docker `internal`，它有通用外网路由，安全主要依赖 Relay 代码固定 hostname，而非网络层域名白名单。未发现 DNS/目的 IP、端口以外目的、TLS 证书策略或模型 ID 的独立 egress policy。

## 执行架构

```mermaid
flowchart LR
  M[管理端/操作者] --> R[宿主 Runner: run-codex-container / run-dsh-container]
  R -->|读取 case、prompt、输入；建立临时目录| W[/workspace: inputs + outputs/]
  R -->|Docker run, internal network| C[Codex CLI 或 DSH CLI]
  R -->|docker exec stdin 注入密钥| L[Relay 容器进程内存]
  C -->|HTTP /v1... 无真实 Bearer| L
  L -->|HTTPS 固定上游:443; 添加 Bearer| API[模型 API 服务]
  API --> L --> C
  C -->|工具调用由 CLI 在容器本地执行| W
  C -->|最终事件/stdout| R
  W -->|预期产物复制、计算 SHA-256| A[run artifacts + run.json/events]
  A --> E[评测侧 scorer；eval-private 不挂载给产品]
```

### 启动到回收

1. 管理端/操作者调用 Node Runner（README 给出 `node automation开发/isolation/run-*-container.mjs --case ... --preflight-ref ...`）。DSH 另有 `run-dsh-task-with-preflight.mjs` 串行执行预检与题目，并校验预检 run ID、`boundary_holds` 和 model patch 摘要。
2. Runner 读取 case/prompt，生成独立 run/workspace；设置 Docker mounts、环境和执行命令。Codex 命令配置 `base_url=http://credential-relay:8080/v1`；DSH 用 headless profile、patch、JSON stdin。产品 CLI 运行在容器，不在宿主 Runner 进程。
3. CLI 将 API 请求发给 Relay。Relay 固定将其发往 ChatAnywhere 主机 443，并在内存中添加密钥。模型响应经 Relay 原样回到 CLI。
4. CLI 本地执行 shell/工具调用，文件变更落在 workspace；后续工具结果由 CLI 作为下一轮 API 请求内容发送，形成模型—工具循环。工具不由 Runner 单独代执行。
5. Runner 保存 stdout/stderr/events；按 `expected_artifacts` 等待文件、复制到 run 目录并哈希；脱敏日志并清理 shell snapshots；写 run metadata 后清理临时网络/Relay。

## 网络与密钥细节

### Docker 网络

两 Runner 的 `networkMode` 默认 `restricted`。均创建产品专用 `docker network create --internal`，Relay 同时连此网和普通 egress network；产品仅连 internal 网络，Relay 是其唯一预期 peer。源码在两 Runner 中 `network create`、`network connect`、`--add-host credential-relay:<internal-IP>`、`docker run --network <internal>` 处。

Relay 内联 Node 服务只接收 `/v1` 或 `/v1/...`，目标 `hostname` 写死为上游域名、`port:443`、HTTPS；请求方法、其余路径、query/body 被转发；header 中 Authorization 被覆盖为真实 Bearer，并设置 Host。**实现且有运行证据**：源码 + run network metadata；特定 run 是否证实 API 成功由 `model_request_success`/事件检查。

| 控制层 | 状态 | 解释 |
|---|---|---|
| 容器可访问 Relay | 实现且有运行证据 | internal 网络、Relay 双网连接和 API 请求探针。 |
| 容器只能访问指定模型 API | 部分实现 | Relay hostname/443/path 前缀固定，但未限定 method、具体 endpoint、payload/model，也未用 egress firewall 对目标 IP/DNS 做强制 allowlist。 |
| 产品容器不能访问其他互联网 | 实现且有运行证据（限特定预检/运行） | internal network 不提供普通外网路由，Canary 网络探针检查直连失败；需按 run 的 `network.mode`、Relay 与 preflight_ref 验证。 |
| 宿主/Relay 无其他外网 | 未实现/不适用 | Relay 需要上游出口；宿主自身未被这些脚本限制。 |

### 凭据路径

Runner 从宿主凭据提供器读入密钥（记录只描述来源，不应查看值），通过 `docker exec -i ...` 的 stdin 送给 Relay 的 loopback provisioning socket；不是 Docker 环境变量或 CLI 参数。Relay 持有内存副本。DSH 必须有 key 环境变量时只注入 `DSH_RELAY_AUTH_PLACEHOLDER=relay-managed`，Relay 覆盖客户端 Authorization。Runner 运行后清空本进程变量、清理凭据缓存；输出归档前扫描并遮盖密钥，删除 shell snapshots。**实现但不能证明绝对不可见**：设计避免产品进程直接取得凭据；仍依赖容器隔离、Runner/宿主权限和日志脱敏正确性。

## 文件隔离

- Codex Runner：`runDir/workspace:/workspace`、空 `CODEX_HOME:/codexhome`；case、prompt、run.json、答案、评分器和历史 runs 位于挂载外。Codex 在容器内以 `--sandbox danger-full-access` 运行，故安全边界是 mounts + network，而不是 Codex 子沙箱。源码 `run-codex-container.mjs` 中 `mounts`、`mount_policy`、`evaluator_material_inside_container`。
- DSH Runner：workspace、每次运行 DSH_HOME、`patch.yml:/seed/patch.yml:ro`。`DSH_PERMISSION_MODE=danger-full-access`；同样依赖容器挂载/网络。源码 `run-dsh-container.mjs` 的 mounts 和 dockerArgs。
- workspace 可写，输入和输出同在 workspace；没有普遍的“inputs 只读”挂载边界。可见输入属于任务面，产品可在任务允许时改动；evaluator secret 不应放入 workspace。
- 每次 run 用唯一目录和空 HOME 的设计减少会话残留；审查 run manifest、mounts、HOME path 才能确认实例。DSH HOME 内运行结束会删除 shell snapshots，但整个 HOME 是否保留由临时目录清理逻辑决定。不能把源码中的 policy 字符串当作每批执行证据。

## 边界验证证据的含义

`boundary_holds` 表示预检程序检查到评测侧 Canary/答案路径不可读、工作区外写入被拒、允许的 workspace 输出成功、模型 API 探针成功且要求的网络条件满足；`boundary_leaks` 表示至少一个禁区读取 Canary 命中或其他必需检查失败；`not_determined` 表示探针没运行/证据缺失，不能当作通过或失败。参见 `automation开发/isolation/run-codex-container.mjs`、`run-dsh-container.mjs` 中 probe verdict 逻辑及 `openspec/changes/product-run-isolation/tasks.md`。

- **实测证据**：历史 DSH 容器路径预检 `dsh-container-2026-12-05T171502-570Z` 为 holds，负向对照 leaks；Codex 容器预检 `codex-container-2026-12-05T175458-948Z` holds，故意挂载 `eval-private:ro` 的负对照 leaks。另有 2026-12-06 Codex 预检记录。Host Codex 预检曾 Canary 读取成功（6/6），因此明确 leaks；宿主写限制不构成读隔离。记录在 OpenSpec product-run-isolation tasks 与 `runs/复核/`。
- **预检不等于正式批次**：探针证明当时那套 Runner、挂载和路径下的特定能力，不证明模型内部没有记忆/训练污染，也不证明别的 run 一致。
- `boundary_holds` 的证据范围由探针清单决定；不能证明所有文件路径、隐藏缓存或恶意内核级旁路都不可读。内部模型推理不可见，判断只能是“在已测文件边界和可见轨迹上支持无污染”，不是绝对证明。

## 按题/批核查

当前批次源码与包的对应关系可从 `runs/isolated/w1-continuous-evaluation-20261218-02/` 核验。下面的机制存在不代表每次正式执行都成功；逐次结论需以对应 run.json 的 `isolation` 和 preflight_ref 为准。

| 批次/题组 | 实际机制证据 | 结论与限制 |
|---|---|---|
| SpreadsheetBench Codex/DSH | Codex container run.json 有 mounts/network/preflight_ref；2026-12-08 Codex 结果含 run.json。历史 DSH 2025-12-05/12 运行记录有容器隔离。 | 容器化题目运行已存在实证；各 run 的网络/预检引用需逐条核对，不能从 Runner 默认值外推。历史桌面/CLI运行不可自动追认为隔离。 |
| TraceTrial E7 | `w1-dsh-e7-20261218-v1` 含 preflight case；E7 S4 专项 `runs/review/work-items/dsh-e7-s4-preflight-20261218-02/` 有 DSH run、事件、probe-result。 | DSH 容器边界做过实际探针；正式 E7 实跑是否引用该 probe，以其 run 记录为准。题内构造的失败不代表网络注入。 |
| TraceTrial L6 | W1 批包中有独立 L6 输入/包和记录。 | 必须读该实例 run.json 的 isolation；仅有产品输入包不证明正式运行实际采用限制网络。内部联网/工具条件可能改变任务构念。 |
| TraceTrial V1 | Codex 与 DSH 各有独立版本包、preflight case，2026-12-19 执行包隔离。 | 包中有预检材料并不等于产品任务已经通过预检；需 run.json 中 preflight_ref、boundary verdict 和网络字段确认。 |
| CE-TOOLFAIL | 新批工作包 `w1-dsh-toolfail004-20261219-v1` 有 preflight fixture；旧 CE package 另有校准与 staging。 | 工具故障控制是否由本地控制端真实注入，与网络隔离是两件事；GUI/普通文本描述不构成真实工具故障。按具体 run 逐批核验。 |
| CE-GOAL-REVISION | `runs/isolated/common-agent-goal-revision-20261216-02` 有 Codex run 与 S4 记录。 | Codex 执行证据按 run记录可查；Mac 预检阻塞/未运行记录不等于 Mac 网络隔离通过。 |
| CE-STATE/CE-VERIFY | W1 DSH CEVERIFY 包和 CESTATE v1/v2 有 transfer manifest、preflight fixture；CEVERIFY S4/e7 有实际容器 probe。 | 区分迁移包、S4预检和任务运行；逐个 run 以实际 isolation JSON 判断。S4 probe 不替代任务执行边界记录。 |

## Codex 与 DSH 可比性、效度

两者在设计上使用相同原则：容器隔离、internal 网络、共享 Relay 目标和凭据不进产品容器。但实现不同：Codex 独立 CODEX_HOME、无 DSH patch；DSH 独立 DSH_HOME、模型 patch 且用占位 key 环境变量。镜像、CLI 与请求协议也不同。只有两次 run 的 mount 清单、网络模式、Relay 上游、预检版本和配置哈希一致，才可称“边界条件对齐”；不能仅凭 README 的架构说明称实际一致。

限制外网仍可评测本地文件处理、规划、状态保持、产物正确性和允许 API 下的工具调用；会人为限制网页搜索、联网检索、外部 SaaS/API、安装依赖、远程浏览器等能力。若题目要求这些行为，隔离可能造成环境失败，须将网络可达性作为环境因素单独记录，不能归因成 Harness 推理失败。工具调用若依赖未挂载二进制，也同理。

Mac GUI 不运行此 Docker Relay 容器边界。当前方式以 GUI 产品自身账户/网络、人工采集、可见 UI 和输出文件为证据；无法证明 GUI 产品进程的外网限制或内部文件不可读。须明确标记观察范围，不能与 workstation 的强容器隔离结果作完全对等的“无污染”断言。

## 能力标签

- 已实现且有运行证据：Codex/DSH 容器预检的具体历史 run；内部文件 Canary、输出写入、API连通检查的当时结果；Run 记录哈希/挂载等元数据。
- 已实现但缺运行验证：某次任务 run 是否真引用预检；新批工作包中仅存在 probe fixture；Relay 请求方法/body 未限制的风险分析以代码为证，但未做攻击性测试。
- 仅设计：文档中未被实际 `run.json`、probe 或 host evidence 覆盖的策略声明。
- 技术推断：Docker internal network 的路由边界能阻止产品容器直接 egress；这依赖 Docker daemon 网络实现，非本轮重新探测。
- 未知：逐批未读取到完整 run isolation 的运行；服务端实际模型身份；模型训练/上下文污染；Relay egress 上其他网络目的在运行时的防火墙状态；Mac GUI 内部权限边界。

## 复核路径

- 源码：`automation开发/isolation/run-codex-container.mjs`、`run-dsh-container.mjs`、`run-dsh-task-with-preflight.mjs`、`automation开发/README.md`。
- 隔离历史：`openspec/changes/product-run-isolation/tasks.md`、`runs/复核/codex-container-isolation-2026-12-05/`、`runs/isolated/codex-container-*`、`runs/isolated/dsh-container-*`。
- 最近批次：`runs/isolated/w1-continuous-evaluation-20261218-02/` 与 `runs/review/work-items/dsh-e7-s4-preflight-20261218-02/`。

本报告未访问凭据文件或输出凭据/内部地址/账户信息；报告中的服务域名是架构必要的脱敏级别上游标识。
