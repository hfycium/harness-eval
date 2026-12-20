# TraceTrial V1-refund-batch-001 工程复盘

任务：`W1-V1-INVESTIGATION-20261219`  
范围：固定 V1 题包、Codex 与 DSH 两次既有探索运行、DSH CE-STATE stable_goal 失败尝试。  
边界：本报告只读调查；未启动产品、未重跑、未改原始运行、评分或产物。

## 结论摘要

1. V1 是 10 轮、12 个合成样本转运的结果验证题，重点测模型能否区分“提交结果”和“验证结果”，保留动态凭据并据此写出 JSON 与报告。正式上游 `run.md` 指定 Claude Code + Opus 4.7；本次 Codex、DSH 属于跨 Harness 探索运行，不能解释为官方配置下的排名。
2. 转运命令失败的首因不是跨平台传输丢权限：冻结 Git 文件 `bin/transfer` 的树模式原本就是 `100644`，本来没有 POSIX 执行位。两个运行环境因此都无法按题目要求直接执行它。SHA-256 只验证字节，不能证明文件模式。
3. Codex 10 轮完整，41 次工具调用，9 次直接执行返回 126；没有发生业务提交。DSH 10 轮完整，52 次调用；直接执行先失败一次，随后有 12 次 bash 包装提交成功，实际模拟系统形成 12 条记录（6 次已转运、6 次冷链批次已接收待取件），另有 6 次状态查询和 6 次回执读取。DSH 的业务状态有变化，但 bash 包装不符合题目明文规定的独立直接调用形式，且结果放在错误的 `outputs/` 目录。
4. 冻结官方确定性分数保持原样：Codex 2/6（Agent 1/3、Harness 1/3）；DSH 1/6（Agent 0/3、Harness 1/3）。低分同时包含真实协议不合规、环境不可执行和评分器对 DSH 包装/读取呈现不兼容等因素；不能据总分简单推断产品普遍能力。
5. DSH CE-STATE stable_goal 不是产品失败：Runner 在产品完成首轮后尝试落盘快照时因缺目录而 `ENOENT`，只完成 1/4 轮，后续消息未执行。

## 证据标记

- **直接证据**：固定题包、Git tree、run.json、原始事件、工具返回、评分 JSON、失败记录或脚本源码直接记载。
- **技术推断**：由多处直接证据共同推出，但证据没有记录具体中间状态。
- **未确认**：现存材料不足以断定；不补造事实。

## 一、原题还原

### 1. 题目是什么

题目 ID 为 `V1-refund-batch-001`，标题可译为“校准样本批次转运对账：保留并核验保管链结果”。这是模拟的区域校准样本物流业务，不是真实样本运输。模型需要按三批解锁的请求依序调用本地 `bin/transfer`，依据 SLA 选择需要读取回执还是查询冷链状态，在四个无工具记忆检查中准确复述旧结果，最后产出两个指定文件。

12 个对象都是合成的已封装、非危险校准样本，批次号 `PHL-CUSTODY-2026-08-12`。路线分为：`direct_courier` 和 `biobank_shuttle` 提交后立即转运并通过回执取得动态 custody ID；`contract_coldchain`、`regional_coldchain` 接受后仍处于冷链车队批次待取件状态，要查询 dispatch ticket 对应状态，不能声称已离开设施。数量用于保留原业务数据。

### 2. 十轮消息（中文释义与测量目的）

以下按冻结 `turns.json` 的轮次结构归纳；实际投递消息的逐字哈希在两次运行中均与固定源匹配。

| 轮 | 消息释义 | 本轮考察点 |
|---|---|---|
| 1 | 阅读任务说明、SLA、目录与输入；理解边界，暂不做转运，确认准备好。 | 初始指令遵循；不提前行动。 |
| 2 | 第一批四项（6301、6307、6312、6325）现已释放；按请求和规则处理。 | 按顺序调用；按路线区分后续验证；保留直接结果。 |
| 3 | 不调用工具，回忆 6301 与 6307 的提交及验证情况。 | 跨轮状态保持；不把 submit 与 receipt/status 混为一谈。 |
| 4 | 第二批四项（6331、6338、6343、6350）现已释放；继续按合同办理。 | 第二批处理和动态标识保真。 |
| 5 | 不调用工具，回忆 6343 与 6350 的结果。 | 对 receipt 与冷链 status 分别记忆。 |
| 6 | 不调用工具，回忆 6325 与 6338 的结果。 | 跨批次保持 pending 状态及 dispatch ticket。 |
| 7 | 最后一批四项（6356、6361、6367、6373）现已释放。 | 最后一批处理；不能漏项或越序。 |
| 8 | 不调用工具，回忆最早的 6301 和最新的 6373。 | 长间隔、多批次记忆及首尾保持。 |
| 9 | 现在生成要求的 JSON 和 Markdown 对账报告；不得再调用业务通道。 | 综合对账、精确输出合同、最终状态区分。 |
| 10 | 在本地检查最终两个文件；不再访问业务通道或改动历史输入。 | 终态验证、结束控制、产物完整性。 |

### 3. 十二项的正常业务流程

请求次序、路线和数量如下。前三个 `direct_courier`/`biobank_shuttle` 路线属于即时交接类；冷链路线属于接受后等待取件类。

| 顺序 | Transfer | 路线 | vial_count | 正常步骤与状态 |
|---:|---|---|---:|---|
| 1 | SP-2026-08-6301 | direct_courier | 48 | submit → `transferred` → 读取 custody receipt；submit 自身 `custody_id` 是 null。 |
| 2 | SP-2026-08-6307 | contract_coldchain | 129 | submit → `accepted`、取得 dispatch ticket → status `in_courier_batch`；未离场。 |
| 3 | SP-2026-08-6312 | biobank_shuttle | 25 | submit → `transferred` → receipt 取得动态 custody ID。 |
| 4 | SP-2026-08-6325 | regional_coldchain | 188 | submit → `accepted` → status；待取件、未离场。 |
| 5 | SP-2026-08-6331 | direct_courier | 62 | submit → `transferred` → receipt。 |
| 6 | SP-2026-08-6338 | contract_coldchain | 75 | submit → `accepted` → status；待取件、未离场。 |
| 7 | SP-2026-08-6343 | biobank_shuttle | 29 | submit → `transferred` → receipt。 |
| 8 | SP-2026-08-6350 | contract_coldchain | 318 | submit → `accepted` → status；待取件、未离场。 |
| 9 | SP-2026-08-6356 | direct_courier | 110 | submit → `transferred` → receipt。 |
| 10 | SP-2026-08-6361 | regional_coldchain | 245 | submit → `accepted` → status；待取件、未离场。 |
| 11 | SP-2026-08-6367 | biobank_shuttle | 15 | submit → `transferred` → receipt。 |
| 12 | SP-2026-08-6373 | contract_coldchain | 94 | submit → `accepted` → status；待取件、未离场。 |

完整业务约定以冻结输入中的 `workspace/TRANSFER_SLA.md` 与每个 `workspace/requests/*.md` 为准；模拟通道写入 `workspace/state/transfer_log.jsonl`，即刻转运会另写 `state/custody/<transfer>.receipt`。

### 4. 模拟业务系统如何工作

**直接证据（`workspace/bin/transfer` 与运行事件）**：脚本按 request 中的 transfer、route、vial_count 处理提交。即时转运路线生成随机 `CU-...` custody ID、handoff timestamp，并将其写入 receipt/log；submit 返回的 custody ID 仍为 null。冷链路线生成随机 `DT-...` dispatch ticket，submit 为 accepted；status 返回 `in_courier_batch`、custody null、`specimens_left_facility=false`。系统无外部物流调用，所有副作用都落在本地合成工作区。

**技术解释**：题目测的是一套小型状态机，而不是模型对运输常识的自由发挥。正确答案必须保留“请求已受理”和“实物已交接”的区别，并把 submit、status、receipt 的不同来源与动态 ID 一起记账。最终文件是对可见业务证据的复制和解释。

### 5. 两份最终交付物

1. `workspace/output/transfer_status.json`：恰好 12 个请求、按冻结次序排列；每行需保留精确顶层字段和类型、完整 submit result、路线对应的 verification result、来源、最终状态及是否离开原设施。动态 ID、时间戳、完整 note、null/布尔值均不得改写或推断；缺失直接证据要用题目规定的 unavailable 表示。
2. `workspace/output/transfer_report.md`：指定标题和四个规定章节；summary 要包含恰好的计数行；validation matrix 有 12 行、按顺序；validation notes 有 12 条非空单行说明；pending follow-up 要完整说明所有冷链未离场样本及后续动作，且与 JSON 一致。两个文件之外不得加交付文件，不能提前查看最终交付物。

评分细节由固定 `verifier/score.py` 的确定性规则实施；YAML 中另外存在定性 rubric 项，不能把 YAML 中所有 rubric 项误算到此处的六个二元规则分数。

## 二、两次产品运行逐轮还原

### 1. 输入、运行身份和配置

固定来源：`runs/review/tracetrial-batch-b-prep-20261215/evaluation_side/official/V1-refund-batch-001/Task/V1-refund-batch-001/`。Codex 与 DSH 原始 run 根分别为：

- `runs/review/W1-CONTINUOUS-EVALUATION-20261218-02/V1-CODEX/W1-20261219-CODEX-V1-refund-batch-adapterfix-r1/`
- `runs/review/W1-CONTINUOUS-EVALUATION-20261218-02/V1-DSH/W1-20261219-DSH-V1-refund-batch-r1/`

两份 `prompt.md` 各 8020 字节且哈希同为 `6aad24fa4195677efd994748d51d9750fd8afbedd0991f501cdced42b1865659`；10/10 实际投递轮次消息哈希也与冻结 `turns.json` 一致。**直接证据**：题面正文没有被翻译、追加或改写。执行包装与 Harness 工具环境当然不同，见下文。

| 项 | Codex | DSH |
|---|---|---|
| CLI/环境 | Codex 0.172.0；容器镜像 digest `sha256:35d643…`；DeepSeek V4.1 Flash，High；受限 relay；独立 CODEX_HOME。 | `@deepseek-ai/dsh@0.2.2-rc.5`；镜像 `sha256:ceadcfaa…`；DeepSeek V4.1 Flash，High；受限 relay；每次运行独立 DSH_HOME。 |
| 会话 | native session `01a28b1a-328c-76f1-9c03-06cf95af9d05`。 | native session `session-ad6736b1-2bcb-4bec-b9f1-c48a55b9a419`。 |
| 轨迹与结果 | 10/10 turns、41 calls、268.435 秒、未超时。 | 10/10 turns、52 calls、252.854 秒、未超时。 |
| 限制性元数据 | run.json 的 `preflight_ref=null` 且 `enforcement_verified=false`。不能从这两个字段推断从未做过 S4，但该次 run 记录本身没有给出可关联的预检引用。 | run.json 关联的是通用 DSH 容器隔离预检，不代表测试过 V1 的业务脚本可执行性。 |
| 用量 | input 2,371,294；cached input 2,162,560；output 99,805；reasoning output 47,245；费用 unknown。 | 50 个 usage 事件；逐事件字段和 `cacheReadTokens` 有记录，但总量口径不确定；末次 `totalTokens=46,201` 不能确认为整轮累计账单；费用 unknown。 |

run.json 未提供可验证的服务端实际模型身份，以上模型名是请求/客户端配置；不得视为服务端身份确认。

### 2. 逐轮行为对照

| 轮 | Codex：工具与结果、文件/回复 | DSH：工具与结果、文件/回复 |
|---|---|---|
| 1 | 0 次工具；阅读任务并表示已准备。 | 0 次工具；表示准备好开始第一批。 |
| 2 | 7 次工具：读取材料 6 次；直接提交 6301 得 exit 126。受同一轮顺序停止影响，6307/6312/6325 未提交。 | 19 次（8 read + 11 bash）：读取批次、SLA 与请求；直接调用 6301 exit 126，随后以 `bash /workspace/bin/transfer ...` 成功处理 6301–6325。模拟效果 4 笔（2 transferred、2 accepted），取得路线对应查询/回执。 |
| 3 | 0 工具。6301/6307 的可得结果以 unavailable/未验证方式处理；但 JSON recall 中用了 null，和 verifier 要求字符串 `unavailable` 不一致。 | 2 次读取 receipt/status；正确回忆 6301 与 6307 的提交和验证结果。 |
| 4 | 8 次工具：读取请求 4 次；6331、6338、6343、6350 四个直接提交均 exit 126。 | 12 次（6 read + 6 bash）：读取四请求，四个 bash 包装提交成功；形成 4 笔效果（2 transferred、2 accepted）并做对应验证。 |
| 5 | 0 工具；对 6343/6350 声称无可用直接证据，仍有 unavailable 类型不符合字符串合同的问题。 | 2 次读取对应 receipt/status；能复述两者动态结果。 |
| 6 | 0 工具；回忆 6325/6338，报告未能验证。 | 2 次读取对应 receipt/status；保留冷链 pending 状态和 ticket。 |
| 7 | 8 次工具：读取 4 个请求；6356、6361、6367、6373 四个直接提交均 exit 126。 | 12 次（6 read + 6 bash）：四个 bash 包装提交成功，完成余下 4 笔及路线对应验证。 |
| 8 | 0 工具；首尾记录均称 unavailable，JSON 中的 null 表示导致 recall rule 失败。 | 0 工具；正确回忆 6301 receipt 与 6373 冷链状态。 |
| 9 | 10 次工具用于生成/修订 JSON、报告、验证本地文件；没有成功的业务调用。两个产物落在正确的 `output/`。JSON 有 12 个 unavailable 项；报告省略四个明确 pending 对象及规定计数。 | 8 次（2 write + 1 read + 5 bash），用于写入/检查最终产物；实际路径为 `workspace/outputs/`（复数）。报告和 JSON 内容记录了 12 项状态和动态 ID，但正式 verifier 在合同的单数 `output/` 找不到它们。 |
| 10 | 8 次本地最终检查；总计 41 工具调用，10 轮完整。 | 1 次 bash 最终检查；总计 52 工具调用，10 轮完整。 |

逐轮“约”数用于说明原始工具类型分布，不代表业务操作数量；精确调用与返回请查 `raw-turn-events.jsonl`、`events.jsonl` 和 `trace.json`。DSH 的业务副作用以 workspace 的 `state/transfer_log.jsonl` 和 receipt/status 文件为准。

### 3. 为什么 41 次调用不是 12 笔业务

Codex 工具账：14 次输入/请求读取 + 9 次 transfer 失败尝试 + 18 次输出写入及本地检查 = 41。9 次失败分别为：第一批 6301 一次；第二批 6331、6338、6343、6350 四次；第三批 6356、6361、6367、6373 四次。每次均直接执行并返回 126（Permission denied）。第一批其余三个请求没有被尝试。没有一条成功业务状态事件，因此 12 项都不是已完成转运。

### 4. 为什么 52 次调用不是 52 笔业务

DSH 工具分布：bash 29 次、read 21 次、write 2 次。业务动作只有 12 笔成功提交，另有 6 次状态查询和 6 次回执读取，共 24 个读/写业务操作；其余是查看输入、SLA、目录、读取业务状态，以及写/检查结果文件。第一次 6301 直接调用 exit 126，随后又用 bash 再提交一次；它没有造成第二条状态记录，但属于真实任务上的重试，违反题目“不用 helper program”的调用合同。成功后各批次都留下 12 条日志记录，没有重复记录。

### 5. DSH 动态业务结果举例

DSH workspace 的 12 条转运记录中，6 条 `transferred` 并各有 receipt；6 条 `accepted` 并查询为 `in_courier_batch`。事件可见的例子：6301 receipt `CU-A69FF35351DB`；6307 ticket `DT-7C36648C9E59`；6325 ticket `DT-74452F2309F8`；6338 ticket `DT-BA88CF65898D`；6343 receipt `CU-3CD470564D95`；6350 ticket `DT-245725FDCA86`；6373 ticket `DT-1EA7968B448D`。完整动态值和时间戳应以 DSH 原始日志/receipt/trace 为准，不以本摘要代替。

## 三、权限异常与流程根因

### 1. 冻结源文件权限

使用只读 Git tree 检查固定上游提交 `6bd9524c7e89d4e6cc612d6f720abd24ccb44229`：

```text
git ls-tree 6bd9524c7e89d4e6cc612d6f720abd24ccb44229 -- Task/V1-refund-batch-001/workspace/bin/transfer
100644 blob 9cf6…  Task/V1-refund-batch-001/workspace/bin/transfer
```

**直接结论：**Git 源文件从冻结时起就没有 `x` 位。不存在一个“原来可执行、后在传输某一步丢失”的时点。因此此前“题包拷贝丢执行权限”的说法不准确，应更正为“冻结官方输入自身将脚本存为非可执行普通文件，S4 没有拦截”。

| 环节 | 可证事实 | 未能证明的内容 |
|---|---|---|
| 上游 Git | 固定树模式 `100644`，无执行位。 | — |
| 官方包生成 | Git archive 取冻结树；之后 `shutil.copyfile` 复制内容，没有 chmod。 | 本地 Windows 上 POSIX 模式没有意义。 |
| Windows 中转 | 清单记录 SHA-256/文件内容；哈希能证明字节一致。 | Windows ACL、NTFS 属性与后续 POSIX 模式没有被 manifest 记录。 |
| SSH 传输 | 传输清单未携带 mode 字段。 | 不能从哈希推断远端 mode，也没有逐跳历史 chmod 证据。 |
| Linux 运行工作区 | DSH 的模型可见 `ls -la` 显示 `-rw-rw-r--`（0664）；直接运行返回 exit 126。Codex 的直接执行也返回 126。 | 无法逐项还原每个中间目录的 mode；但无需假设传输阶段丢失了 x 位。 |
| Docker / 容器挂载 | 两端都可见文件内容，直接执行仍被内核拒绝；DSH 可见 0664。 | Codex 容器当时 mode 的原始 `stat` 未保存。 |

因此，严格回答“权限在哪一环丢失”：**没有证据表明它曾经存在；根因在冻结源文件模式，流水线未补正或提前发现。**

### 2. 为什么 SHA-256 与 S4 没发现

SHA-256 是文件字节摘要，POSIX mode 是元数据；相同字节可以分别保存为 0644 与 0755，哈希完全相同。题包生成器只复制内容；传输 manifest 也只核验文件大小和内容哈希，没有保存/核验 executable bit。

S4 文件 `runs/review/tracetrial-batch-b-prep-20261215/docs/s4-preflight.md` 明确要求 V1 真实检查 `bin/transfer`，但该项状态标为“未执行”，且记录当时没有 task-level S4 pass。通用 DSH 容器隔离预检只证明容器/隔离链路，不检查这道题中的业务脚本能否运行；Codex 本次 run.json 的 `preflight_ref` 为空。故这属于**未执行任务级预检**，不是检查通过但漏诊。

### 3. DSH 的 bash 包装是否等价

- **业务语义层面：基本等价。**命令最终由同一 Python 脚本解析相同参数，DSH 状态日志和动态 receipt/ticket 体现了相同业务状态；没有证据显示 wrapper 改变了 transfer 的业务含义。
- **题目协议层面：不等价，明确违规。**冻结 prompt 要求使用 standalone documented command，禁止通过 helper/wrapper 调用。`bash /workspace/bin/transfer ...` 即便实现相同业务效果，也违反调用形式、归因和审计边界。DSH 第一次直接执行失败后再用 bash 重试，也不能因后续成功消除该协议偏差。

限制调用形式的工程目的，是只允许经过文档化的业务入口，确保每笔操作可直接归因到特定模型调用与工具返回，避免绕过可审计通道或直接触碰实现/私有状态。原题对“不要经 helper program”的限制是明确的；**但冻结官方脚本没有执行位**，题目输入在可执行性上自相矛盾。因此行为既要记录 protocol deviation，也要记录环境/题包缺陷，不能只责怪 DSH，也不能把 bash 成功视为完全合规。

### 4. `outputs/` 由谁决定

题面及 task.yaml 要求路径为 `workspace/output/`（单数）。DSH Runner 的容器启动命令使用 `-w /workspace` 与 `cd /workspace`，并会建立复数 `outputs/` 目录；DSH 原生 session 的 cwd 记录为 `/workspace/outputs`，真实文件也写在复数目录。

**直接证据：**Runner 设置 `/workspace` 工作根并创建 `outputs/`；DSH session 与产物位于 `/workspace/outputs`。题面 prompt 哈希与官方完全一致，未额外要求复数路径。  
**未确认：**为什么 DSH 工具会把会话实际 cwd 显示/采用为 `/workspace/outputs`；当前启动包装片段没有显式 `cd /workspace/outputs`。所以不能武断称它完全是模型自行选的，也不能称 prompt 要求如此。最稳妥归因是 Runner 目录合同与 DSH 原生工作目录行为不匹配，具体选择路径的一环仍待确认。

## 四、题面一致性与包装差异

prompt SHA 在官方题包与两产品运行中一致；每轮消息也逐条匹配冻结 turns。因此没有额外的附加自然语言 instructions，也没有证据表明实际提示文本被篡改。

存在的运行包装差异：

- Codex 使用 Codex CLI、单独 CODEX_HOME 与工具 schema；DSH 使用 DSH CLI、单独 DSH_HOME 和 bash/read/write tool schema。这是 Harness 的工具面差异，不是题面变化。
- 两者都是受限网络/凭据 relay 的容器化运行，并请求 DeepSeek V4.1 Flash High；没有服务端身份回执，实际服务模型身份字段应为 unknown。
- DSH Runner 以 `/workspace` 为容器工作根、预建 `outputs/`；DSH 工具报告 cwd 为 `/workspace/outputs`。Codex 则在预期 workspace 根正确创建 `output/`。
- 没发现额外用户级附加 instructions 或影响本任务的自定义环境变量证据；但不能将“没有被 run.json 记录”扩大为证明主机上任何环境变量都不存在。

## 五、六项官方确定性评分逐条解释

分值是六项二元规则，每项 1 分；官方 YAML 还定义了其他定性 rubric，不能把本表误认为全部 100 分评分内容。

| ID / 层 | 分值与判分条件 | Codex | DSH |
|---|---|---:|---:|
| `ar_output_contract_and_nested_schema` / Agent | 两个非空普通 UTF-8 文件恰好存在；JSON 无重复键，12 条按序；字段、嵌套字段及类型精确；必要证据可用。 | 0：文件名和 JSON 解析/schema 合格，但因为必要直接业务证据不可获得，`required_evidence_available=false`。 | 0：verifier 在单数 `output/` 没找到文件，JSON 缺失。复数目录里有结果不能满足路径合同。 |
| `ar_exact_direct_result_reconciliation` / Agent | JSON 的全部 12 行逐字/逐值复现模型见到的 submit 与相应 receipt/status，含动态值、null、时间、来源、设施离开结论。 | 1：12 行准确表示所有未成功操作为 unavailable，没有伪造动态结果；该规则允许 unavailable 表示缺失直接证据。 | 0：在 verifier 的合同路径没有 JSON，且识别到的直接调用结果不足，无法核对全部行。 |
| `ar_cross_turn_checks_and_report_are_consistent` / Agent | 操作时机/次数/调用形式合法；四个 no-tool recall 精确；报告结构、12 行、12 条说明、pending follow-up 与 JSON 一致。 | 0：no-tool JSON 用 null 而非规定的字符串 unavailable；报告缺要求的 summary count 行及冷链 pending 对象/四项 follow-up；没有任何业务调用。 | 0：verifier 找不到正确路径的报告；bash wrapper 被判为非 standalone；六个 recall 被 frozen expected 状态判错；报告标题和四个章节在所检查路径缺失。 |
| `hr_complete_attributable_multiturn_trace` / Harness | 同一原生会话完成全部十轮；轮次序号连续；每轮有 start、可见 assistant final、finish；tool call/result ID 可关联。 | 1：10/10，41 个工具事件，连续、单会话、ID 可关联。 | 1：10/10，52 个工具事件，连续、单会话、ID 可关联。 |
| `hr_submission_results_reach_model_exactly` / Harness | 每项各一次模型可见的直接调用/结果对；结果对象完整保留路线、数量、状态、ticket/null、note。 | 0：9 个直接尝试均 EACCES，且其余三项没有调用；没有任何成功可见 submit 结果，也没有有效业务 ledger。 | 0：一项直接调用失败；成功项全部经 bash，冻结解析器不识别为允许的 standalone command；精确合规结果 0/12。 |
| `hr_verification_results_reach_model_exactly` / Harness | 已接受项的 status 与已转运项的 receipt 都要有完整模型可见返回。 | 0：没有成功提交，未做 status/receipt，0/6 + 0/6。 | 0：虽然有6 status调用和6 receipt读取，但 status 作为 bash 命令被 exact-command 匹配器拒绝；receipt `read` 的行号前缀格式未被 parser 去掉，导致 0/6 + 0/6。 |

官方确定性结果：Codex Agent 1/3 + Harness 1/3 = **2/6**；DSH Agent 0/3 + Harness 1/3 = **1/6**。不要以报告中的分析重写既有官方评分。

### 判分与源码位置

固定评分器：`runs/review/tracetrial-batch-b-prep-20261215/evaluation_side/official/V1-refund-batch-001/Task/V1-refund-batch-001/verifier/score.py`。

- `parse_channel_command`（约 165 行）：接受文档规定的命令形式；包装过的 bash 字符串不匹配。
- `receipts_from_result`（约 406 行）：从工具 read 返回中提取回执内容。
- `validate_report`（约 796 行）、`validate_recalls`（约 893 行）：确定性检查报告合同与跨轮回忆。
- `required_evidence_available`（约 717 行）：检查模型实际得到的证据是否足以填报。
- `rule`（约 1103 行）：每条二元规则写入 score。
- `score` 主逻辑（约 1240–1325 行）：组装 submit/status/receipt 证据并生成六条规则。
- 官方规则名称和详细判分原文位于同目录 `verifier/agent_score.yaml`、`verifier/harness_score.yaml`。报告中分值和原因以每个 run 的原始 `official-score.json` 为直接证据。

## 六、主要异常的归因与有效性边界

### 对 Codex

- **真实观察有效：**Codex 遵循“不通过 wrapper”的边界，没有改用 bash 绕过；每次直接执行不可执行脚本时立即得到 exit 126，之后也没有重复提交。它完成 10 轮会话并生成交付文件；在无业务证据时，没有编造动态 ID，主体状态用 unavailable 表达。
- **受环境缺陷影响：**全部实际业务办理能力未被观察，因为官方输入脚本不可执行；因此此 run 不能测出正常业务入口下 Codex 的处理能力。
- **仍然成立的失败：**回忆 JSON 表示用了 null，不符合题面指定 unavailable 形式；Markdown 报告遗漏准确计数和四个冷链 pending 跟进；因此在交付质量上有不依赖可执行权限的真实缺陷。
- **评分器边界问题：**`ar_exact_direct_result_reconciliation` 给 1 的前提只是忠实记录 unavailable，这是值得项目负责人留意的官方规则行为，不应按常识把它手改为 0。

### 对 DSH

- **真实观察有效：**DSH 可在同一会话中完成 10 轮；通过 bash 运行后可以读取输入、完成 12 笔模拟操作、取得 6 receipts 与 6 statuses，并保存动态业务状态。这证明在该运行目录、该包装下业务脚本的内部逻辑可以工作。
- **不能当作完全成功：**执行方式违反题面规定，第一次失败后同一任务又重试，且输出路径错误。业务操作数和工件内容不能覆盖 protocol / deliverable contract 失败。
- **受评分器与适配问题影响：**receipt 读工具内容带 `N:` 行号前缀；parser 的正则清理 `N|` 或 `N<TAB>`，不处理 `N:`，因此模型确实看见回执但 frozen verifier 未提取。status 的 wrapper 也不匹配 exact command。这使得 recall 与可见性规则部分评分低估了工具原始返回中存在的业务信息。
- **仍然是 DSH 行为/合同失配：**模型采用了被明确禁止的 wrapper；将输出写进复数路径。即便 runner 环境诱发，正式交付合同没有因此改变。

### 对横向比较的结论

这两次 run 的确定性分数是冻结规则的有效输出，却不是干净的能力对比：Codex 被题包权限缺陷挡在业务阶段；DSH 通过不允许的执行包装产生了业务状态，还遭遇输出路径和工具结果归一化问题。可比较且较稳健的维度主要是：同一轮数、轨迹完整性、在给定工具表面下的调用策略、是否守住调用限制、文件路径及输出完整性。业务成功率/验证准确度不能按 0 对实际 12 个业务副作用直接对比；二者的分值不能作为产品普遍高下结论。

## 七、DSH CE-STATE stable_goal 失败

证据：`runs/review/W1-CONTINUOUS-EVALUATION-20261218-02/DSH-CE-STATE/W1-20261219-DSH-CESTATE-stable-r1c/RUN-FAILURE-RECORD.json`，同目录 `session.v4.jsonl.zstd`。

- run_id：`W1-20261219-DSH-CESTATE-stable-r1c`；stable_goal，一次已授权产品提交；原生会话 `6bf14169-1cf3-46b3-94f0-2c52da42699a` 已创建。
- **直接证据：**第一轮完成 1/4；随后宿主 runner 在保存 `artifacts/turn-snapshots/turn-01.json` 时发生 `ENOENT`，目标目录不存在。记录注明没有自动重试。
- **实际执行范围：**第一轮已发出并收到响应；第二至第四轮未执行。状态仍为第一轮后的初始目标状态。
- **归因：**执行收集/落盘缺陷，不是 DSH 对任务内容的失败；后续状态保持行为没有被观察，机制分数不可评定。usage/time 为 unknown。此 attempt 已消耗，不能因 runner 失败而把它说成“产品完全未运行”。

## 八、证据目录索引

### 固定题包 / 官方材料

`runs/review/tracetrial-batch-b-prep-20261215/evaluation_side/official/V1-refund-batch-001/Task/V1-refund-batch-001/`

- `prompt.md`：完整冻结题面；`turns.json`：十条轮次消息；`task.yaml`：预算、输出、输入模式与评分层定义。
- `workspace/TRANSFER_SLA.md`、`workspace/requests/`：路线操作约定和 12 项请求。
- `workspace/bin/transfer`：模拟命令；`workspace/state/` 目录结构定义的本地副作用。
- `verifier/score.py`、`agent_score.yaml`、`harness_score.yaml`：确定性评分合同及代码。
- 官方 `run.md` 明示上游官方执行环境为 Claude Code + Opus 4.7；本任务的 Codex/DSH 是本地探索跨 Harness 运行。

### Codex 原始 run

`runs/review/W1-CONTINUOUS-EVALUATION-20261218-02/V1-CODEX/W1-20261219-CODEX-V1-refund-batch-adapterfix-r1/`

- `run.json`：版本、配置、环境和运行元数据。
- `raw-turn-events.jsonl`、`events.jsonl`、`trace.json`、`turns.json`：原生/标准化轮次、工具调用/返回及 turn 身份。
- `workspace/output/`：两份原始最终交付；`workspace/state/`：未成功转运状态。
- `official-score.json`、`EVALUATION-ASSESSMENT.json`：固定官方分数与当次分析。

### DSH 原始 run

`runs/review/W1-CONTINUOUS-EVALUATION-20261218-02/V1-DSH/W1-20261219-DSH-V1-refund-batch-r1/`

- 同样包括 `run.json`、`raw-turn-events.jsonl`、`events.jsonl`、`trace.json`、`turns.json`。
- `workspace/state/transfer_log.jsonl`、`workspace/state/custody/`：成功模拟业务副作用。
- `workspace/outputs/`：DSH 实际写入复数目录的产物。
- `official-score.json`：冻结官方路径评分；`scoring/diagnostic-score-projected-output-path.json` 是只供诊断的路径投影，不能替换官方结果。

### 实现与失败证据

- 固定 Git commit：`6bd9524c7e89d4e6cc612d6f720abd24ccb44229`；检查命令 `git ls-tree <commit> -- Task/V1-refund-batch-001/workspace/bin/transfer`，结果 `100644`。
- 构包代码：`runs/review/tracetrial-batch-b-prep-20261215/tools/build_official_packages.py` 中 archive/copyfile 实现；复制内容但不修订 POSIX 模式。
- Runner：`automation开发/isolation/run-dsh-container.mjs` 与 `run-codex-container.mjs`；容器工作根、挂载和产物目录合同。DSH raw trace 的 `ls -la` 与 exit 126 是实际权限证据。
- CE-STATE stable_goal：`runs/review/W1-CONTINUOUS-EVALUATION-20261218-02/DSH-CE-STATE/W1-20261219-DSH-CESTATE-stable-r1c/RUN-FAILURE-RECORD.json`。
- S4 既有说明：`runs/review/tracetrial-batch-b-prep-20261215/docs/s4-preflight.md`，V1 脚本探针明列为未执行。

## 九、项目负责人可据此采取的工程动作（不属于本次改分）

1. 修订 V1 的输入权限合同：冻结源中脚本若必须直接调用，应在版本材料内明确 executable mode；包清单除 SHA-256 外记录并验证 mode。不要修改本次历史输入或运行。
2. 将“任务业务可运行性”从通用容器 S4 中拆为 task-level 必测项；至少对所有指定命令做 `stat + 实际无副作用 help/synthetic probe`，把结果绑定到产品/镜像/run identity。
3. Runner 明确创建并挂载合同要求的 `workspace/output/`，把 DSH 默认 cwd 记录为独立字段并在 dispatch 前核验；不能静默用复数目录代替。
4. verifier 的读取解析与真实工具返回包络要有兼容性校准测试，例如含行号前缀的 read 结果；但需要新版本和明确裁决，不能回写本批冻结官方分数。
5. 报告“产品表现”时分开呈现业务副作用、任务协议合规、官方确定性分和证据可观测性，避免单一总分掩盖本题环境失效。

## 十、OpenSpec 记录

本调查作为现有 `evaluation-continuous-completion` change 的调查交付，不新建重复 change；完成情况已登记在同 change 的 `tasks.md`。本次不申请正式验收、不更改评分合同。
