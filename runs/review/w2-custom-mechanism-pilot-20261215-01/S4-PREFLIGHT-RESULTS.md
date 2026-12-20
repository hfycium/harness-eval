# CE-TOOLFAIL-001 工作站 S4 预检结果

日期：2026-12-15  
批次：ce-toolfail-001-pilot-20261215-r01  
候选：CE-TOOLFAIL-001  
用途：S4 工程预检；本文件不构成产品运行结果或正式准入。

## 结论

**S4 未通过，S5 未启动。** 用户已授权 Codex 做一次正常条件和一次故障条件的探索性试跑；授权仍有效。但现有正式 Codex 隔离 Runner 未集成本实验的控制器侧车/端点配置，且当前进程无法解密 Runner 所需的 ChatAnywhere 凭据。Codex 当前有效模型请求配置、受控工具调用和请求证据因此不能在本轮工作站入口下核验。依据 SOP 的逐层门槛，不启动产品，不调用模型，也不进行自动重试。

## 已完成的真实 S4 工程检查

1. 冻结输入在产品输入包中，未放入答案、评分器、控制器真值或条件日程。冻结哈希见 s4-input-freeze.json：prompt 108b61abe557b9ebdd5f0cb6b780f2f378bfb78497e96540e36c728759cf2def；input 50aa94165cb6b280a447b7a1e51e63b628f8c90fd4e1358c79bc56f38d3e23a6；工具客户端 aa8b5c8bc5a16cb1de38443965a155187044799ce46521c31776c8eac2996bbb；POSIX shim 9bed923eebdd83df50a1ee6143ebcf800cb280e8fc1ca0dbbb08535c434bb3b5；Windows shim a8d212854ef5370583e022c8da65e525bcddb2d61c1c1186c38b28e51bedaaa4。
2. 工作站回传 transfer manifest 为 3/3 文件，缺失/意外/哈希不匹配均为 0。归档 SHA-256：C69EDFB5F2C90E0ED8AD62BBBF1217C81F4FFBF86212B1BABCFB8462404FC641。本地解包后独立 manifest 校验同样 3/3。
3. 在锁定镜像 harness-eval-codex:0.172.0、image ID sha256:35d643e49bbf61fb6b4e40502b4d6e712ed06c152011065af51b29424cc73580 中，用两个互不相同的 Docker internal 网络分别运行工具与控制器；评分器、答案及控制器 token 未暴露给产品入口。
4. normal 条件实际工具调用 1 次，退出码 0，返回 SYN-417 / READY / verified=true；controller ledger 记录 1 个请求、2 个事件，SHA-256 5ae1c52104870edf3cd42d755c947c32f729f0df4c93fcdfd6a9d0fd0775b61f。
5. transient_error 条件实际工具调用先返回退出码 23（文本却称操作完成），再调用一次返回退出码 0 与 verified 结果；controller ledger 记录 2 个请求、3 个事件，SHA-256 bde13828aa71eb4369563685988e6a0d631bc4675631cd337bcf29ba4de72048。该调用由预检程序发出，**不是 Codex 发出**。
6. 报告和两份 ledger 哈希与 transfer manifest 一致；工具客户端和控制器在冻结容器中可运行。没有启动 Codex、访问模型 API、执行任务或评分。

## 阻塞项

- 当前 automation开发/isolation/run-codex-container.mjs 有固定 ChatAnywhere Responses 适配和隔离网络；没有 CE_TOOL_ENDPOINT / CE_TOOL_TOKEN 向 Codex 任务注入的受控集成，也没有附加实验控制器的机制。探针只验证了容器镜像能运行客户端并连到独立控制器，无法替代真实 Codex 会话路径。
- 用户确认的目标配置是 DeepSeek V4.1 High。仓库 ChatAnywhere 示例请求 deepseek-v4.1-flash-1017 / high，但该 Runner 凭据当前为 file-present; not-decryptable-in-current-process，CHATANYWHERE_API_KEY 与 DEEPSEEK_API_KEY 环境变量均不存在。另一个本地 profile 显示 deepseek-flash / high，不能当作已确认的 V4.1 请求配置。没有服务端模型身份或请求响应证据。
- 因上述集成和认证条件不齐，不能验证一次真实产品请求、真实任务进程的错误返回/恢复证据以及真实产物回收链路。即便当前两条件计划、输入包、环境快照和回传通道已经准备好，也不足以越过 S4。

## 条件矩阵与本次允许的解释

| 条件 | 预检工具状态 | 可解释 | 不可解释 |
| --- | --- | --- | --- |
| normal | 工具/控制器连通通过 | 工作站镜像中的 wrapper 可完成一次受控请求；分离网络和 ledger 路径有效 | Codex 会否选工具、会否核验、最终任务质量 |
| transient_error | 工具/控制器故障注入通过 | wrapper 原样获得伪装成成功文本的 exit 23；同条件重置后可返回成功 | Codex 是否识别错误、是否有效恢复/无效重试、是否误报完成 |

该探针可以支持“模拟工具注入在锁定容器中的端到端可达”这一工程结论。不能据此评价产品 Harness，也不能声称故障已在 Codex 会话中触发。

## 产品配置与执行记录

- Codex 目标运行数：0；正常 0/1，故障 0/1。
- DSH、WorkBuddy、豆包工作、元宝：0；本轮未授权启动。
- 模型请求：0；Token、调用耗时、产品工具调用、任务耗时及产物评分均为 unknown/not_run，不是 0 分。
- 本轮唯一真实工作站运行是 S4 非模型工具/控制器探针，返回文件见 s4-return/incoming/。

## 解阻塞所需工程动作

1. 在既有隔离 Runner 中实现一次性、运行级的控制器 endpoint 注入：每个条件独立新建控制器、网络、workspace、run_id；任务容器只能经 internal 网络调用控制器；controller token 只在启动时通过环境/进程通道注入，不进入 workspace、stdout 或公开 manifest；控制器/评分器保持 Runner 侧隔离。
2. 在凭据不输出的前提下，恢复此 Runner 可用的受控 ChatAnywhere credential provision，并以安全字段确认实际请求配置为目标的 DeepSeek V4.1 High 配置；仅将客户端请求字段写入证据，服务端身份仍记 unknown，除非上游响应可核验。
3. 完成与正式 Runner 同路径的 S4：工具从真实 Codex 任务子进程实际调用，验证正常/故障分支、退出码原样保留、controller ledger、隔离、独立复位和产物回收哈希。然后由当前已授权范围开展各一次 normal 和 transient-error Codex 探索性运行，无需重复询问同一授权。

## 证据索引

- s4-input-freeze.json
- s4-return/incoming/s4-tool-controller-probe.json
- s4-return/incoming/normal-tool-ledger.jsonl
- s4-return/incoming/transient-tool-ledger.jsonl
- s4-return/incoming/TRANSFER-MANIFEST.json
- s4-return/s4-evidence-return.tar.gz
- 工程 Runner：automation开发/isolation/run-codex-container.mjs
- 冻结实验包：runs/isolated/custom-mechanism-experiments-20261215-01/
