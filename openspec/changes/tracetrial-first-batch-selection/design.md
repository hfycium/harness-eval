# 设计与证据合同

## 证据层级

- **上游事实**：固定 commit 中的任务文件、许可、runner/evaluator 源码与依赖说明。
- **本地已验证**：仓库中可关联到 case、校准、run 原始事件、产物和复核记录的事实。
- **待验证**：产品入口、权限、轨迹导出、Mac 运行、凭据、请求模型及服务端模型身份等未实测信息。

论文和公开榜单只用于背景，不作为本项目成绩。

## 评分状态

每个任务结果独立记录 `passed`、`failed`、`blocked`、`unknown` 或 `unscorable`。通过需要目标状态及关键证据齐全；关键行为/产物错误为 failed；凭据、客户端或环境前置条件未满足为 blocked；关键观测缺失为 unknown；题面/评分规则不确定或产物不可可靠评分为 unscorable。空跑记录为 failed only when confirmed execution was available and the product did not perform the requested action; otherwise classify by preflight evidence.

## 运行隔离

答案、参考轨迹和评分器不进入产品可访问目录。每次运行使用新目录和固定输入、提示哈希；预检确认可见文件和可访问边界。发现读取旧结果或越界访问时单独保留证据，不将本次分数直接作为可比成绩。

## 试跑准入

顺序固定为：逐题核对上游固定版本与完整任务包 → 校准评分器 → 检查本机 Codex/工作区、请求模型/推理强度、固定输入和提示、输出合同、权限隔离及轨迹采集 → 先运行 Codex 一次 → 对题目有效、评分可信且过程有归因价值的候选再运行 DSH 一次。

本阶段不等待 Mac、不运行 WorkBuddy、豆包工作或元宝专家模式。后续五产品接入仅做静态盘点，等本轮题目筛选完成后另行安排。Codex/DSH 尽量保持同题、同输入、同提示和同请求模型条件；逐 run 记录实际环境、工具入口及轨迹差异，不能把入口差异藏在同条件描述中。环境或凭据预检阻塞记 `blocked`，不记产品失败。服务端模型身份不可见记 `unknown`。Token 仅在来源和统计口径相同的条件下比较；缺失保持 unknown，不填 0。

## 归因

逐例按题面、调用/返回、回复、产物和评分顺序定位最早偏差。分别标注题面/评分、环境、工具执行、产物回收、可观察 Harness 相关行为及证据缺口。观察到的相关性不作为内部机制因果证明。

## L6 准入实现与当前证据

- 固定十轮和六项确定性规则沿用固定 commit 的评测源码，在工作站以合成输入校准。缺证据导致的原始 0 保留在上游层，项目归因可标 `unknown`/`unscorable`。
- 五项 rubric 使用评测侧合成夹具，经固定版 EvidenceFinder 探测证据选择；selector 命中只表示候选证据被找到，不作为 judge 语义判断。宿主 judge 的真实 relay 已通过一条无任务数据 canary；fixture 评分、重复盲评和独立复核仍是单独准入项。固定版 judge 的 `thinking: disabled` 属评分器条件，应与产品运行的 `high` 分开记录；若增加 high judge，只作为单独校准的本地分，不覆盖上游 raw score。
- v3 fixtures 完成 30 次固定版 judge 请求；确定性正反例为 9/10。v3 J01 只遗漏 turn-7 用户消息中的更新措辞，而全局提示已有立即更新要求，故保留为语义边界歧义探针。v4 重新设计明确反例后完成 30 次请求：10/10 明确正反例符合预期、selector 覆盖 15/15，但原始重复一致率 14/15（J04-missing 得分 1、2）。缺证据时分别保留 judge 原始分、upstream 强制 0 和项目 `unknown`；两名独立盲审未完成前不准入产品试跑。
- `audit_native_sessions.py` 将十条 `conversation_turn_started` 输入与固定 `turns.json` 比对，确认 turn 7 完整修订进入 `model_input`，并逐轮读取 native session ID；不信任上游 aggregate summary。合成测试已覆盖一致、session 冲突和 turn-7 证据缺失三种分类；真实轨迹还需检查工具调用/回执关联及私有 simulator ledger。
- Codex worker 镜像使用上游 `HarnessImageManager` 的 worker 源文件过滤和 context hash；以内容寻址的固定版本标签构建。Docker Hub 直连超时后，经 DaoCloud 代理按同一固定 digest 拉取 Node 基础镜像并成功构建。构建通过无网络/只读/no-mount 运行时检查；仍要用 dummy relay 验证网络边界、worker 和 judge 两条分开的请求路径及凭据不落盘。
- Worker relay smoke 用固定镜像、占位 key、合成输入和临时 Docker internal network 完成十轮 fixed_turns 会话：输入吻合固定 turns，逐轮 session ID 10/10 且为同一 session；relay 只保存聚合计数，观察到 turn-7 revisions 在同一 provider payload 按序齐全，worker exit 0。标准 trace 的 turn-7 model_input 事件无消息正文，mock relay 的实时观测补充了合成输入证据。网络切换由单独 start shim 完成，固定版 Docker runtime 并未原生实施该边界；真实 ChatAnywhere relay 双网络路径与真实凭据只驻留 relay 内存仍未验证。详见 `worker-relay-smoke.json`。
- 当前已完成确定性合成校准、rubric v4 judge 重复评分和十轮 mock provider-input 检查，但独立盲审、J04 缺证据分歧、真实 ChatAnywhere worker relay、工具结果绑定及容器外 simulator ledger 尚未解决，不满足真实 Codex 试跑条件；DSH 仅在 Codex 证明任务、评分和过程有归因价值且 DSH 自身预检通过后补测。
