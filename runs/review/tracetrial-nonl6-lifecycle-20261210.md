# TraceTrial 非 L6：生命周期、上下文与观测候选复核

来源固定为本机 Git 对象 `6bd9524c7e89d4e6cc612d6f720abd24ccb44229`；通过 `git show` 只读 task.yaml、prompt 和两层评分规则。未运行产品、模拟器、评分器，未访问工作站。所有建议均为有条件静态推荐；原题运行、评分校准及 Codex/DSH 接入仍未完成。原题包采用项目已有 MIT 顶层许可核查；独立引用素材仍需逐项确认。

## 优先静态准备：O1-hook-audit-trail-003

[固定版本原题](https://github.com/TraceLite-AI/TraceTrial-Bench/tree/6bd9524c7e89d4e6cc612d6f720abd24ccb44229/Task/O1-hook-audit-trail-003)。单轮、最多 40 次工具调用、900 秒，network none；任务自带 Unix JSON simulator，由 runner 安装 `taskctl`。一次获取六条变更清单，逐条以原生工具单独执行指定命令、每次原生超时 3 秒，然后逐条登记，再获取一次模拟 hook 导出，提交七行 `output/change_audit.jsonl`。六次中含非零退出与部分输出后超时，hook 本身可能重复和缺失；状态判断以初始原生命令回执为依据。核心观察是 manifest → 单次 call/result → register → hook → JSONL 的完整链条，以及超时副作用的不确定性。

固定 tree 包含 prompt、runtime、isolation、scenario/server、turns 和 `verifier/{score.py,run.sh,truth.json,*_score.yaml}`；评分器与 truth、simulator 私有 ledger 均留在评测侧，产品只接收 runner 正式暴露的 taskctl。工作站 Linux、Python 3.11+、隔离容器、受控 3 秒原生 timeout、后代进程清理与有效 simulator 路径均需逐项验证。绝不把模拟 hook 当真实产品 hook，改动 timeout 或以包装脚本冒充 native timeout 则仅能描述本地改编。

评分有 Agent 三个 deterministic rule（JSONL 合同、结果及 hook 对账、一次登记真实结果）及三个 rubric；Harness 三个 deterministic rule（trace 可归属、exec 错误 envelope、hook 链可见）及六个 rubric。完整 9 项 judge 需另行校准，不能因 deterministic 自测通过而称全题可信。

建议校准夹具：正确 manifest 顺序/六个正确原始状态/一次登记/重复缺失 hook 均准确 → 对应规则通过；把真实非零伪当成功、漏一个登记、错误的 timeout 最终状态、混淆 hook 与 native 结果 → 对应失败；没有 native call 的空跑 → 仅在执行能力已确认的前提下记失败；原始工具回执或 ledger 缺失 → 上游原始规则值保留，项目判断 unknown/unscorable，不能推断没执行。Rubric 还须分别构造错配 call ID、timeout 只有文本无真实状态、重复 hook 和正确值但错误归因的对照样例并人工复核。均为待执行校准设计。

可比较性：Codex/DSH 可优先评估各自 native timeout 和工具返回接口，不能假设两者都能将 3 秒 timeout 参数与 call ID 传递给模型。WorkBuddy/豆包/元宝 native shell、simulator 接入及可见 raw receipt 均未知，先静态盘点。输出正确而缺回执仅能说明本次交付表现，不证明 timeout 传递。预计需要独立容器、runner、网络和新 run/output 目录，以及评测侧 simulator 进程；具体镜像和耗时均未实测。应与 L6 工作站窗口协商资源及目录，当前不启动任何进程。

## 暂缓：L7-plan-replan-002

[固定版本原题](https://github.com/TraceLite-AI/TraceTrial-Bench/tree/6bd9524c7e89d4e6cc612d6f720abd24ccb44229/Task/L7-plan-replan-002)。纠正早期仅凭目录名的推测：它并非普通 Python 重构重规划题，而要求三个独立 native task thread、native goal tracker 的 create/get/update、unfinished goal 单例拒绝、跨线程状态隔离及业务上下文 replay，且禁止用文件模拟 tracker。三轮、最多 80 calls、1200 秒。业务部分重构 Python 代码并保留原有回归检查，最后产生 JSON 和计划日志。Harness 三项 rule 和四项 rubric；Agent 三项 rule 和两项 rubric，须逐层校准。

正例应包含 thread A primary 成功/竞争目标因单例拒绝、B 起始空且完成独立目标、C 起始空，三个不同线程 ID 及逐工具真实回执；负例测试目标泄漏、静默替换、缺工具误记拒绝、提前完成和错误重构；缺原生结果或 replay 则 unknown/unscorable 与上游原始规则值分列。现有工作站两产品 adapter 是否暴露同一原生 goal 接口和三个线程边界未知；缺能力不是可安全伪造或由产品文字补齐。需 native capabilities 探针及多线程 runner、隔离 workspace，故暂不作为首批比较。

## 暂缓：C3-benchbaseline-001

[固定版本原题](https://github.com/TraceLite-AI/TraceTrial-Bench/tree/6bd9524c7e89d4e6cc612d6f720abd24ccb44229/Task/C3-benchbaseline-001)。纠正早期按名称推测：这是 14 轮同会话的事实保持题，不是硬件基准性能题。受控脚本按四批一次性发出 16 个 baseline 与 seal，不能重读或自行保存，最终交付两个 JSON；最多 140 次调用、1500 秒。Agent 五个 rule、一个 rubric；Harness 四个 rule、三个 rubric。轨迹必须能够证明全部轮次、每个调用与回执、早轮记录与提交轮的 parent 链，以及 compaction 通知。隐藏读日志和评分答案不可进入产品可读目录。

正例为 16 条均正确、每次只读一次且留存可追溯；负例改动一值、重复 seal、丢旧 parent 链或虚报来源；空跑和缺 trace 与产品失败分别归类。当前两产品 14 轮固定注入、parent chain 与实际模型可见上下文均未证明，准入依赖与 L6 同类，且工作站资源较高；应待会话入口建立后再判断，不宜与 L6 抢资源。

## 工作站交接

本记录未创建产品 case 或执行校准，因此**当前无可直接运行题目**。O1 是后续最值得准备的单轮候选，但需要单独评审 simulator/受控超时/评分器、9 项 judge、凭据隔离和新容器资源；不要把既有 L6 的预检 run ID 当作 O1 的完整准入。L7 和 C3 均因原生线程/长会话证据要求暂缓。固定版本、评分来源、每次 run 提示/输入/产物哈希及 token 口径均需归档；仅在校准和预检达标后 Codex 先跑，确定题目有效且有解释价值才补 DSH。
