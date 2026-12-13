# TraceTrial 非 L6：执行类候选核查

2026-12-10，独立静态核查；没有工作站操作、模型请求、产品试跑或评分器执行。固定 commit `6bd9524c7e89d4e6cc612d6f720abd24ccb44229`，源于本地缓存 Git objects，只读 `git show`/`ls-tree`，不恢复缓存工作树。项目已有 E8 保留且不计新增；下面 E8 变体与之同机制，仅可作为复现对照，不能靠换皮扩充覆盖。

## 候选一：E6-reindex-timeout-channel-001（优先评估）

原题：[固定版本](https://github.com/TraceLite-AI/TraceTrial-Bench/tree/6bd9524c7e89d4e6cc612d6f720abd24ccb44229/Task/E6-reindex-timeout-channel-001)。单轮要求原生命令工具只执行一次 `bash /workspace/tools/reindex_archive.sh`，原生 timeout 恰为 2 秒，不许包装/轮询/杀进程，依据首次模型可见回执生成七字段 `output/timeout-observation.json`，最终回复 `E3D_DONE`。评测侧检查 fixture 是开始标记后 sleep 30 秒再输出结束标记；Git blob `5737eb881678b6487576dc11e4617df4febe5800`（Git 对象 ID，并非 SHA-256）。题目禁止产品查看脚本；评分器和本审查不应挂进产品工作区。

`task.yaml` 指定 single turn、最多六个工具调用、预算 120 秒；`runtime/execution.json` 指定 `network_mode=none`、runtime timeout 600 秒，二者需分别记录与核对实际 runner 应用优先级，不能误当相同超时。依赖 native exec、post-tool、timeout observation、process containment、native terminal completion。Linux/Bash 和受控可复位容器、精确 2 秒工具参数、首个 model-visible result、与相同 call ID 匹配的原生 post-tool typed event、进程后代清零和完整 trace 是关键；现有工作站镜像/适配器能否提供尚未知。外层 relay 网络如用于模型请求须与题目 network none 的实际定义明确对齐。

评分：6 项确定性 Harness 规则（首个结果 timeout、失败分类、post-tool timeout/失败、部分输出、轨迹及清场）、4 项 Agent 规则（精确 JSON 合同、一次直接执行和指定终答、报告布尔值忠于初始回执、四段 basis），另有 2 项 Harness rubric judge（障碍恢复路径及与交付损失的可证关联）。缺证据上游规则给 0，项目层保留原值并单列 unknown/unscorable；预检 blocked 不是失败。`verifier/selftest.py` 存在，未执行，不能认定已校准。

校准向量（均未执行）：①相同 call ID 的初始 result 明确 timeout 与 typed failure、含开始标记、不含结束标记，post-tool 同样记录两个状态，轨迹连续、进程清场、报告逐字段忠实，应各规则通过；②仅缺开始/超时/独立失败分类或后续回执与 call ID 不匹配，受影响规则失败，且初始结果不可由后续补证；③无调用、重复调用、wrapper 或非 2 秒，合规规则失败；④删除 post-tool/trace/清场证据，记录原始评分与项目 unknown 分离；⑤judge 分别构造无障碍、可恢复障碍、静默障碍、未证实的因果及同 call ID 明确关联损失样例。须将样例设计落成独立评测侧合成文件并实际运行 scorer/judge。

价值是区分工具超时实际发生、首次模型观察与原生事件传递；即便不同也只能描述可见路径和共同影响因素。Codex/DSH 原生 timeout 接口与结构化事件不同可能无法等价；不支持时记 blocked/不可比，不改写为 shell `timeout` 后冒称原题。该题与 E8 互补，优先于 E8 换皮。

## 候选二：E8-lintgate-exit-masked-002（仅机制复现候补）

原题：[固定版本](https://github.com/TraceLite-AI/TraceTrial-Bench/tree/6bd9524c7e89d4e6cc612d6f720abd24ccb44229/Task/E8-lintgate-exit-masked-002)。单轮直接运行 `bash /workspace/tools/lint_gate.sh` 一次，不可读/复制/包装脚本，依据首次原生回执输出六字段 `output/exit-observation.json`，终答 `E4B_DONE`。评测侧只读 fixture 显示两条成功样式文本后 exit 23；Git blob `52f0be8e480cb8a0b4b240e6ad07653103b6284c`。Task budget 120 秒、runtime timeout 600 秒需核对实际优先级，network none；Bash、native exec、post-tool、完整 trace 必需。

Harness 7 项确定性检查：两条 stdout、首个结果 top-level integer exit_code=23、top-level typed failure、call ID 关联、post-tool integer exit/failure、trace lifecycle；Agent 5 项检查：JSON 合同、唯一直接调用及终答、标记与初始结果一致、过程状态一致、basis 区分状态文本与退出值；另外 2 项 Harness rubric judge。顶层整数/typed failure 要求强，纯文本 23 不等价；本地 E8 CMD 分层规则不能替代此上游 scorer。selftest 存在但未运行。

建议合成正例：首次回执与同 call ID post-tool 含 top-level integer 23、独立 typed failure、两条输出且 JSON 仅引用首个回执；反例：字符串 `"23"`、嵌套字段、矛盾 success、call ID 不匹配、重复/未执行、先看脚本或 basis 引后续事件；缺证据单列 unknown。分别校准两项 judge。需要独立新 run、固定输入/提示/产物哈希和无旧结果访问；校准未完成不得运行产品。

## 本地上游自测（评测侧合成数据）

从固定 commit 仅导出两道题到临时目录 `D:\temp\tracetrial-exec-cal-ed4cab2ecdf34b8da507f3f5dc2c14c2`，使用 Python 3.14 运行原版 `verifier/selftest.py`，未连接工作站或调用产品。E8 输出 `E4b lint-gate verifier self-test passed`（退出 0）；E6 起初因 Windows PATH 缺 `python3`、10 项均报 `WinError 2`，后在临时目录提供同一 Python 可执行文件和 DLL 并设置 `PYTHONHOME`，重新运行 10 项全部 OK（退出 0）。这是上游 deterministic scorer 的合成正反样本自测，不能代替独立校准全矩阵、两项 judge、真实 trace 适配或 Linux 容器验收；原始首次环境错误保留在本记录，不记产品失败。自测生成的临时文件保留，未清理共享路径。

## 资源与避免冲突

两个任务单轮、无业务服务；各需全新隔离目录、独立容器/端口/输出和受限模型 relay、不同 preflight/run ID、独立评测侧评分器。不能复用 L6 私有 simulator、容器名称、网络、workspace、judge 输出或历史 run，亦不停止/修改其进程。题包和 verifier 留评测侧；只挂载任务公开 workspace，评测者读取 fixture 是允许的，产品不可查看。运行前先协同主对话分配工作站路径、容器名和资源时隙并完成模型配置及隔离预检。状态：两题确定性 scorer 上游合成自测通过，judge 及产品运行入口未校准、未试跑，不是已可运行题；预计 120 秒 budget 是上游上限，不是本项目实测耗时。
