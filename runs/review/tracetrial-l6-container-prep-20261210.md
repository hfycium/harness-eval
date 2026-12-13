# TraceTrial 固定上游容器与 ChatAnywhere 凭据边界预审

日期：2026-12-10。独立技术预审，未运行模型、未发送 API 请求、未接触或输出凭据值。目标是给主 agent 提供后续 L6 候选接入的安全验证方案。

## 结论

TraceTrial README 的公开操作方式要求在宿主侧准备 `model.toml`，从 `configs/models.example.toml` 复制后填 provider endpoint、模型标识与 API key，并通过 `--model-registry ./model.toml` 交给 runner。README 也明确此文件应私有保护。论文/公开配置摘要表明 Codex 路径使用 loopback LiteLLM gateway，DSH 使用官方 SDK/JSON-RPC runtime；本项目的 DSH 隔离 runner 已有“宿主 DPAPI 取 key → 进程内存中继持有 key → 产品容器只访问内网 relay”的现成模式。

**不可直接把 `model.toml` bind-mount 给 task/harness container**：如果上游 runner 将 registry 或解析后的 API key 写进 resolved config、环境变量、容器命令、日志或 run archive，密钥会进入产品可读面和历史产物。应先静态审查固定 commit 的 registry schema 与各 harness adapter，再决定能否用已验证 relay 替代原生 key 传递。由于上游源码文件本轮无法完整取得，以下是方案与检查点，不是兼容性证明。

## 已有本地实现可复用点

- `automation开发/runner/chatanywhere-credential.mjs` 在 Windows 当前用户下从 DPAPI 加密的 XML 读取 key；API 进程获得短暂内存值并可清理。可验证状态不打印密钥。
- `automation开发/isolation/run-dsh-container.mjs` 已创建 internal task network 和独立 relay egress network；relay 是唯一能出网的容器，目标锁为 `api.chatanywhere.tech:443`，API key 通过 `docker exec -i` stdin 写入 relay 进程内存；DSH 容器本身不注入 `CHATANYWHERE_API_KEY`，只接触 relay 的 OpenAI-compatible `/v1` endpoint。
- DSH patch 示例将 provider `baseURL` 指到 relay，`apiKeyEnv` 使用非秘密 placeholder；这依赖 DSH 接受任意 placeholder 但请求经 relay 时由 relay 覆写 Authorization。Codex 的既有 run 记录同样使用 ChatAnywhere endpoint relay，实际解析和传输细节须以各自 adapter 配置为准。
- 已有记录表明 run metadata 能记录请求模型名、推理强度、relay endpoint 与“server-side model identity unknown”，且 score 在容器退出后宿主机执行。

## 与 TraceTrial 官方容器路径的兼容问题

已能从公开 README/论文摘要确认：runner 接受 `--model-registry`；示例 registry 含 provider endpoint、model identifier、API key；Python ≥3.11 和 Docker 是基准前提，Windows 建议 WSL；Codex 与 Claude Code 官方实验通过 loopback LiteLLM gateway，DeepSeek Harness 用 SDK/JSON-RPC。固定版本目标是 `6bd9524c7e89d4e6cc612d6f720abd24ccb44229`。

本轮未读取该 commit 下 runner/adapter 的完整源码，故下列项**未知**：registry 在宿主解析还是传入容器；key 是否保存在 resolved run config；容器是否强制挂载 registry；provider URL 能否重定向到本项目 relay；relay 协议对 Responses/Anthropic messages/JSON-RPC 的覆盖情况；Loopback gateway 是否必须由官方 runner 自建；trace 是否会序列化 authorization header；model registry 是否随输出归档。故目前不能宣称现有 relay 可直接插入 TraceTrial official `run` 命令。

最关键的协议边界：本项目 relay 当前用于 DSH/Codex 的 ChatAnywhere OpenAI-compatible 请求转发，而 TraceTrial 论文摘要提到 DSH 官方版本走 SDK 与 JSON-RPC。即使上游 runner model registry 可填写 ChatAnywhere，也必须证明 TraceTrial DSH adapter 能把模型请求转换到 ChatAnywhere 所支持的 API，并且不会绕过代理直连 provider。若不能，则应考虑对 Codex 单独接入，DSH 标为 API 接口不兼容/blocked；不能把 relay 改造成未知协议后直接试跑。

## 无凭据落盘的可验证方案（禁止模型请求）

1. **先做源码静态审查**：在固定 commit 的干净只读 checkout 中定位 `--model-registry` 参数、TOML schema、registry loader、resolved config writer、各 harness Docker launcher、LiteLLM 配置生成及 redaction/export。记录准确文件路径和行号；查所有 `api_key` 引用和容器 `-e`/mount/argv/trace 写入。验证 `model.toml` 不进 task workspace/run artifacts，key 不出现在 inspect、日志和任务 trace。
2. **采用非秘密 canary 配置做 dry-run**：创建仅存在于本地 temp ACL 目录的临时 registry，key 值为固定 `DUMMY_NOT_A_SECRET`；endpoint 指向 localhost 的拒绝服务/假 relay，模型名使用待测 ChatAnywhere alias。调用纯 parser/config validation 或 runner 的 image/build-only 命令；不可调用 `run`。若官方工具没有不联网的配置验证入口，则只运行自建的静态 Python/TOML schema checker，不执行 TraceTrial harness。
3. **证明配置传播而不暴露值**：容器镜像构建后启动一个一次性静态探针容器，复用候选 launcher 的 mount/env 构造但以无网络、无特权方式检查：registry path 是否可见、env key 名是否出现、命令行是否含 dummy、run 输出/trace 是否含 dummy；只输出布尔值与文件哈希，不打印配置正文。检查结束后销毁临时容器及临时目录。不得挂载 `eval-private`、真实 `model.toml`、DPAPI 解密结果或答案目录。
4. **验证 relay 边界**：完全复用本项目已有 DSH relay 网络预检，但使用无效 dummy secret 和本地假上游；用内网容器验证只能访问 `/v1`，拒绝其他 path、无 relay 时请求失败、产品容器不能访问公网/relay egress 网段、relay 只允许目标 host。记录请求不含真实 secret、Authorization 只在 relay 进程内增加的静态证据。此阶段不能发送到 ChatAnywhere。
5. **检查 tokenizer/provider 设置**：ChatAnywhere 用户配置仍由项目当前批准设置给出，不能根据上游论文默认 alias 推断应换模型。只在隔离配置中写明请求模型与推理强度；服务端实际模型身份不可见时记录 `unknown`。不为“兼容”偷偷切换到非项目批准模型、不同 provider 或模型档位。
6. **试跑准入前的真实凭据手动闸门**：上述静态与 dummy 预检全通过后，仍需确认桌面/容器/中继网络可用，真实 key 从 DPAPI 或用户指定密钥库在进程内解密，且不写入 registry 文件、命令参数、环境档案、trace、报告或 run manifest。以 stdin 单向注入 relay 进程内存；容器内只见非秘密 placeholder 和 relay URL。该步属于未来正式试跑前，当前尚未执行，也不能因已有 DSH runner 通过而假定 TraceTrial runner 兼容。

## 推荐落地边界

- 优先先对 Codex official adapter 做**无凭据静态适配审查**，确定能否将上游 loopback LiteLLM gateway 的 upstream endpoint 改为本机/容器 relay，并保持 Responses 协议兼容。确认前只可报告“路径待审”。
- DSH 需单独评审 JSON-RPC/SDK 到 ChatAnywhere 的协议链路；既有 DSH custom OpenAI provider patch 只证明本项目某个 DSH 入口尝试可配置，不证明 TraceTrial 官方 DSH image 和 SDK 接口可复用。
- 如果 TraceTrial runner 强制将真实 registry/key 复制进容器且没有安全可替换注入点，停止接入该官方 runner；改为由本地受控 adapter 驱动任务只能作为本地改编，且需记录失去官方 trace/scorer 可比性。
- 不使用公开 TraceTrial run 包中的历史模型配置/trace 当作本项目 credential 模板。公开 trace 的发布说明虽称做了凭据模式脱敏，也明确这只是模式匹配，不保证发现全部敏感字符串。

## 本轮未验证事项

固定 commit 上游源代码 API key 读取/保存完整路径、license 和任务源 notice、TraceTrial Codex Dockerfile/LiteLLM gateway 配置、DSH image 与 SDK 的确切模型请求格式、ChatAnywhere 对目标 API 协议的支持、各容器网络拓扑和 registry 是否进入 artifacts，均未通过源文件核实。没有检查本机 Docker 可用性，没有创建容器，没有解析真实 DPAPI key，没有网络连接或模型调用。因此当前工作站状态仍为“凭据路径存在于旧本地 runner 设计；TraceTrial 官方 runner 尚未做兼容预检”。

## 固定 checkout 源码补充审查（2026-12-10）

本节只读审查主 agent 指定的 `eval-private/tracetrial-calibration-20261210-l6/tracetrial_bench/model_registry.py`、`container_runtime.py` 约 730 行，以及 `litellm_gateway.py`、`llm_judge.py`。没有运行 runner、容器、模型或网络请求。

- `ModelRegistry.load(path)` 拒绝 symlink 和非普通文件，要求文件权限满足 `mode & 0o077 == 0`，再从 TOML 的 `[models]` 解析 `provider/model/base_url/api_mode/api_key`。它不支持 `api_key_env`，必须提供 `api_key` 字符串。Windows/NTFS 文件经 WSL 或容器挂载后的 mode 表现尚未核实。
- `resolve()` 把 TOML 的 key 放入 `ModelRuntimeSpec.api_key`。`container_runtime.py` 约 731–749 行将其赋给 `worker_env[HARNESSBENCH_MODEL_API_KEY]`，并通过 `docker exec --env HARNESSBENCH_MODEL_API_KEY` 注入 task worker 容器。若 TOML 含真实 key，真实 key 会越过边界进入 worker 环境；即使没挂载 TOML 文件，也不能称产品容器不可读凭据。
- `litellm_gateway.py` 的 gateway 配置引用 `os.environ/HARNESSBENCH_MODEL_API_KEY`，随后以 `model.api_key` 建 gateway 子进程环境。静态代码路径允许设想：TOML 用非秘密 placeholder，`base_url` 指向受限 relay，worker 和 gateway 只看 placeholder；relay 丢弃入站 Authorization、在内存添加真实 Bearer，仅向固定 ChatAnywhere host 转发。此方案未通过网络可达性、path/header 或调用格式验证，不是当前可启用的功能。
- Judge 走另一条链路。CLI 以 `--judge-model` alias 从同一 registry `resolve()`；`llm_judge.py::_request_judge()` 在评测宿主 Python 直接请求 `runtime.base_url + /chat/completions`，Authorization 用 `runtime.api_key`。Judge 不经过 task worker 内的 LiteLLM gateway。因此仅给 worker 配 relay 不够；同一 placeholder 将被 Judge 当作真实 token 直发到 base URL。Judge 需要单独的 host-side relay，或经源码确认的可安全替换注入点；否则必须选择 CLI/评分合同明确支持的非 LLM 校准流程，并只报告本地校准结果，不声称完整官方 combined score。

### Placeholder + relay 的双路径方案（待验证）

1. registry 临时文件只写 `HARNESSBENCH_RELAY_PLACEHOLDER_ONLY` 之类 dummy key，权限限制为 0600；真实 key 只从本地 DPAPI/获批凭据源进入运行器进程内存，不写 TOML。临时配置不放在 task workspace，容器/任务绝不挂载 `eval-private`。
2. worker alias 的 `base_url` 指向隔离内网 relay。task worker 和 LiteLLM 子进程只收到 dummy；relay 验证 dummy 后丢弃入站认证，在内存添加真实 Authorization，固定转发到 `api.chatanywhere.tech:443`。task 容器无直接公网路由、无 relay egress 网访问权。
3. Judge alias 单独指向 host-side loopback relay，Authorization 也用 dummy。host relay 仅接受本地连接和 `/v1/chat/completions`（最终 path 需对照 ChatAnywhere API），在内存注入真实 key 后 TLS 转发。不能假定现有 Docker relay 的容器 DNS、端口或网络可以供 Windows 宿主 Judge 使用。
4. execution 与 judge 用不同 alias，可分别配置 `base_url` 和 API mode，但模型名/推理强度必须与项目当前批准的 ChatAnywhere 设置一致。服务端模型身份不可见记 `unknown`。judge 内容与返回不得进入日志；只保留请求模型/强度、耗时、token 来源（有则记录）和脱敏状态码。
5. 用纯 dummy、假上游做无模型请求预检：schema parse/resolve、检查 worker env 只有 dummy、JudgeRuntime 只有 dummy、检查 `docker inspect` 是否存在 dummy env（只输出布尔，不输出 env 值）、network allowlist、relay path 拒绝行为、workspace 与 run artifacts 不含真实 key。不得调用 `run` 或 ChatAnywhere endpoint。该预检不能证明真实协议/凭据可用。

### 仍需确认

- 精确调用树中 worker 容器如何加入 network，以及是否可访问所配置 relay URL；容器自身的 task-service 网络可能隔离该路径。
- `api_mode` 当前支持 `chat_completions`；ChatAnywhere 的模型别名、reasoning 字段、响应/错误 schema 与官方 Codex harness/DSH SDK 路径是否兼容，未验证。论文版 DSH 走 SDK/JSON-RPC，不能推定项目本地 OpenAI-compatible DSH patch 适用。
- rate-limit/429 skip/retry 可能产生重试成本或重复运行，需记录所有 attempt。评测宿主 Judge 会直接从 registry 获得 key，可能绕开 task container 的网络 allowlist；不得把“task 容器不挂 registry”说成全流程隔离。
- Judge 的评分 prompt/响应、registry 解析对象或错误详情是否被 artifact 写入，须静态审计；任何日志、trace、run record 不得包含 API key 或 Authorization。

**状态更新**：已确认真实 registry key 默认注入 task worker env，Judge 则在 host 进程直连 base_url。故 dummy key + relay 是需要分别构造和审查的双 relay 方案，不能承诺当前兼容。当前准入状态是“等待无秘密配置/网络预检”，不是产品失败；本节没有真实凭据解析、容器操作或模型请求。
