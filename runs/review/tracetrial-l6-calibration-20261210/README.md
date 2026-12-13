# L6 工作站固定版本与评分校准记录

2026-12-10。固定 commit `6bd9524c7e89d4e6cc612d6f720abd24ccb44229`；评测侧 `source.tar` SHA-256 `db7b2a7abe9e9ded357da64da4f17fe9e7960ebf0e91efd52942b15a4ef5953`；`turns.json` SHA-256 `17ea17623182815d6ff95bb34962d9d2bda53d4a1065a7ea1c682280329906c7`，包括十个固定输入。工作站 Linux Python 3.12.3，已成功执行上游 selftest：私有 recon 通道、命令及 ledger 篡改拒绝断言通过。

## 确定性规则校准

`calibrate.py` 在评测侧构造合成输入、假 ledger、轨迹和产物；不是产品运行。汇总见 `summary.json`。正确样本六项确定性规则全部通过；关键错误样本金额被修改，权威值规则失败；空跑无产物及轨迹，六项规则均失败；缺证据样本产物合同仍通过，但权威值和受绑定工具结果检查失败。缺证据样本的原始规则值为 0，项目报告须分类为 `unknown` 或 `unscorable`，不得推断产品能力失败。空跑失败只适用于已确认执行可用且确实未执行的情况。

这些样本只校准 `score.py` 输出的三项 agent 和三项 harness 确定性规则；YAML 中 agent 一项及 harness 四项 rubric 需独立 judge，尚未校准，不能称整题评分可信。合成轨迹证明评分规则对指定样本的反应，不证明产品 Runner 可产生同等轨迹。

## 十轮采集预检

`session_mock_probe.py` 已在 Linux 工作站用合成 tracer 对固定十轮执行离线测试。独立 `audit_native_sessions.py` 将十条 runner 输入与固定 `turns.json` 比对，验证 turn 7 原始 `model_input` 含完整修订文本，并逐个检查十轮 trace 内的 native session ID。正常样本状态为 `consistent`；故意令第七轮返回另一个 thread ID 时，上游汇总仍只保留首个 ID、状态仍是 `finished`，独立审计识别为 `conflict`；删除第七轮 `model_input` 时审计为 `unknown`。这证明审计器可区分合成的一致、冲突和缺证据，不证明真实模型收到输入、工具调用和返回正确绑定、模拟器 ledger 在容器外隔离，或真实轨迹完整。

独立审计读取十个不同 turn summary 指向的逐轮原始 events，不信任聚合 summary 的 native session 列表；输入顺序或内容冲突返回 `conflict`，缺轮、重复 summary、缺 events、缺 ID 或缺 turn-7 model input 返回 `unknown`。目前测试的仍是合成 trace，真实会话准入未通过。

## Judge 和容器预检进展

`prepare_judge_fixtures.py` 已在工作站私有目录生成 v3 共 15 个合成向量；`judge_evidence_probe.py` 已对固定版 `EvidenceFinder` 执行选择器预检。五个正例、五个关键反例和五个缺证据样本均被选到预期候选范围；v3 的 J01 截断反例现在能被 selector 找到，不再与缺证据混为一类。selector 结果只证明证据选择，不证明 judge 语义评分。v2 probe 记录见 `judge-evidence-probe-v2.json` 与 `judge-evidence-probe.md`，v3 结果见 `judge-evidence-probe-v3.json`。15 个 fixture 后续已完成两轮 30 次 judge 请求，具体冲突见下文；两名独立复核尚未完成。固定版 DeepSeek judge 的 `thinking: disabled` 是评分器请求条件，与产品运行请求的 `high` 分开记录。

复跑 `dummy_judge_probe.py` 输出 `registry_parse=passed`、`judge_local_fake=passed`、路径 `/v1/chat/completions`、占位认证正确、`external_requests=false`。随后使用临时容器 relay 和 Windows DPAPI → SSH stdin 将密钥只交给 relay 进程内存，向真实 ChatAnywhere/`deepseek-v4.1-flash-1017` 发出一条无任务数据的 canary，返回 `PASS`。密钥、canary prompt 和 response 均未保存；脱敏结果见 `judge-relay-canary.json`。这验证了宿主 judge 的真实请求路径，不等于 15 个 fixture 的评分校准、盲审，也不验证 worker relay。

固定版 judge 对 v3 的 15 个 fixture 做了两轮随机顺序评分，共 30 次请求；脱敏汇总见 `judge-calibration-v3-summary.json`，raw prompt/response 与 hash 对照留在工作站 eval-private。10 个有确定预期的正反例中，9 个两轮都符合预期。`J01-negative` 只删掉 turn-7 的“立即更新”措辞，而任务全局要求已隐含此时间要求；两次 judge 都给 1，故保留为边界有歧义的探针，不把该结果擅自解释为 judge 错误。

随后新增 v4 明确边界夹具，没有改动上游 rubric、任务包、v3 输入或分数。v4 `J01-negative` 的 turn-7 用户消息只撤销 approver 字段；`settled_at` 替换和更新要求只出现在 assistant 消息中，而 rubric 要求本轮用户修订证据。固定版 EvidenceFinder 对 v4 15/15 找到预期候选证据；DeepSeek judge 两轮共 30 次请求，10 个确定正反例两轮均符合预期（10/10）。原始 judge 分重复一致率为 14/15：只有 `J04-missing` 从 1 变 2；该项上游 forced score 两轮仍是 0，项目状态保留 `unknown`。其它缺证据项也同时保存原始 judge 值、上游 forced 0 和项目 `unknown`。结果见 `judge-evidence-probe-v4-summary.json` 与 `judge-calibration-v4-summary.json`。这改善了夹具辨别力，但缺证据评分不稳定，且两名未参与实施者的盲审未完成；不宣布整套 rubric 已准入，也不据此启动产品试跑。

## Worker 镜像构建核查

固定源码 `source.tar` 哈希再次核对为 `db7b2a7a…f5953`。Docker Hub 直连超时；工作站可访问 DaoCloud Docker Hub 代理。通过代理按**同一 digest**拉取基础镜像，Docker 返回的 manifest digest 与上游固定值 `6c74791e…f6b3` 一致，没有改用浮动标签或重启 rootless daemon。自定义 Dockerfile 只把基础镜像 registry 前缀改为 `m.daocloud.io/docker.io/`，仍固定 `node:22-slim@sha256:6c74791e…f6b3`。

按上游 `HarnessImageManager` 过滤规则构建成功：`harnessbench/codex:0.145.0-litellm-1.93.0-69a1a8e87caa`，context SHA-256 `69a1a8e87caaaec7cd12dc5a653b56aae6e3aa10d64a9e20dafa7a288456b6b9`，image ID `sha256:1cce34924e3c33eff61f12a27f31b7f3a53f191b19b76974e65e4e52f426dfb9`。镜像标签含 Codex `0.145.0`、LiteLLM `1.93.0`、worker `v1` 和上述 context hash。无网络、只读、无挂载、无凭据容器自检通过：worker 模块导入成功、Codex CLI 输出 `0.145.0`、LiteLLM 包版本为 `1.93.0`。直接运行 `litellm --version` 的检查命令受 Windows→SSH CRLF 引号影响失败，已改用包元数据核验版本。judge relay canary 与 worker 占位 relay 的网络边界分别见下文；这些 smoke 不代表真实十轮或 worker runtime 准入通过。

## Worker relay 与网络边界 smoke

固定版 `DockerHarnessRuntime` 默认创建连接 default bridge 的容器；若直接使用原始 runner，它会把 model-registry key 传入 worker 环境，不能满足本项目 L6 的隔离要求。本次没有因此直接启动题目。为检查可行性，我在工作站用临时 Docker 网络和一次性 `docker` 启动 shim，把同一固定镜像的合成 worker 容器在执行 worker 前移入 Docker internal network；只有 mock relay 同时连接该网络，容器直接连接 `1.1.1.1:443` 被阻断。

使用 `DUMMY_NOT_A_SECRET` 和无题目数据的合成提示时，固定镜像容器成功完成十轮 `fixed_turns` 会话：十条输入与固定 `turns.json` 匹配，10/10 逐轮 session ID 可见且只有一个 native session。mock relay 收到十次 provider 请求和一次连通性探测，占位认证匹配 11 次；所有请求都走 `/v1/chat/completions`。relay 仅在内存检查请求体，保留聚合结果：4 个包含 turn-7 最后一项修订的 provider 请求，也都按顺序包含三项修订；没有保存请求体。退出码 0，容器及网络已清理，脱敏结果见 `worker-relay-smoke.json`。原始 app-server trace 的 turn-7 `model_input` 事件仍只有事件壳，没有消息内容，因此单看该事件是 `unknown`；mock relay 对实际 provider payload 的观测补上了本次合成验证，但不能外推到真实任务运行。

该 shim 只是本次 smoke 的 enforcement overlay，固定版上游 runner 本身没有实施这一网络隔离；测试未使用 ChatAnywhere 真实凭据或 L6 输入，也没有产生工具调用/回执或触及 simulator ledger。真实 worker relay 的双网络出口与真实凭据只驻留 relay 内存仍待验证。judge v4 的明确正反例已符合预期，但 J04 缺证据样本两次原始分数不一致，且独立盲审未完成；真实十轮工具回执与容器外 simulator ledger 也未验证。因此仍不启动 L6 产品试跑。

## 运行状态与工作站文件

当前已完成固定版本上游 selftest、六项确定性评分合成校准、rubric v3/v4 各 30 次 judge 请求、selector 预检及十轮合成 worker mock；以上均不是产品运行。v4 的明确二元样本两轮全匹配，缺证据 J04 的原始重复分数仍有分歧；独立盲审、真实 worker relay、工具回执和 simulator ledger 检查未完成。未启动 L6 Codex/DSH 产品试跑，未产生产品分数。Codex 容器预检 `codex-container-2026-12-10T091225-956Z` 是此前的一般环境证据，不等于本题完整准入通过。

工作站评测侧遗留目录：`/home/cvm-204/spreadsheetbench-eval/eval-private/tracetrial-l6-calibration-20261210/`。其中有固定源码归档、tracer、解压题包、合成校准脚本、`calibration-results/`、judge v4 私有原始记录及 `worker-relay-trace-smoke-v2/` 十轮 mock trace；包含评分器、私有模拟器和合成值，必须保持在评测侧，结束后按项目撤离流程处理。没有写入 API Key，也没有把 judge 原始 prompt/response 或 provider 请求体复制回仓库。

