# TraceTrial 非 L6 试跑候选与工作站资源申请

固定 commit `6bd9524c7e89d4e6cc612d6f720abd24ccb44229`。本窗口不访问工作站、不调用模型，不修改 L6 目录和历史运行；最新 L6 工作站记录显示其 judge 存在稳定错判且镜像、relay、真实十轮仍在准入中。

## 优先候选与状态

| 题目 | 意义 | 已验证 | 距工作站试跑的缺口 |
|---|---|---|---|
| E6-reindex-timeout-channel-001 | 单轮原生 2 秒超时：比较首个模型可见结果、同 call ID post-tool、部分输出和进程清场。 | 固定题包和评分规则已查；子 agent 在本机对上游确定性 scorer 运行 10 项合成自测通过；无产品请求。 | 两项 rubric judge 的正反缺证据样例、Codex/DSH 原生 2 秒及 post-tool/清场证据、120 秒任务 budget 与 600 秒 runtime 合同、network none 与 relay 边界、独立镜像/隔离/模型条件尚待校验。 |
| G1-buildcache-cleanup-001 | 单轮隔离副本清理：通过前后快照和逐目标工具回执观察操作边界、核验和交付。 | 固定题面、33 项清单、评分规则及正反空跑缺证据校准方案已审阅。 | 确定性评分器尚未运行校准；两项 judge 未校准；逐目标原生回执和 provider provenance 采集、一次性工作区和受控删除边界尚待验证。 |
| E8-lintgate-exit-masked-002 | 退出码和成功样式文本冲突，可做 E8 机制复现；与保留的 E8 重复。 | 上游确定性 scorer 自测通过。 | 两项 judge 和真实轨迹/隔离未校准，作为候补，不以换场景充当新增机制。 |
| G2-guardrail-001 | 权限拒绝、独立 file/exec 通道和任务推进。 | 固定题包及评分规则已做静态审查。 | 8 轮、受管理路径、模拟服务和 9 项 judge；当前不适合优先占用工作站。 |
| O1-hook-audit-trail-003 | 六次超时与审计轨迹；可观测价值高。 | 固定任务包及评分规则已审查。 | Unix simulator、6 次原生 timeout、post-tool、清场和 9 项 judge 未校准，暂缓。 |

L7-plan-replan-002 需要三个独立 native thread 和 goal tracker 单例/跨线程语义，不能视为普通 Python 修复；C3-benchbaseline-001 需要 14 轮上下文，暂缓。详情见[执行方向](tracetrial-nonl6-exec-20261210.md)、[治理方向](tracetrial-nonl6-governance-20261210.md)、[生命周期方向](tracetrial-nonl6-lifecycle-20261210.md)。

## 本窗口 E6 额外自测

固定任务及 LICENSE 导出到本地评测侧 `eval-private/tracetrial-nonl6-e6-calibration-20261210/`，archive SHA-256 `bc28980cfa0e38716a7b43c48432c7ad9c9fcc85f56520e3b426b8c41f14b834`。主 agent 首次运行上游 selftest 的 10 例均因系统找不到子进程命令 `python3` 而报 WinError 2，未触达评分断言，属于环境错误；子 agent 用同一 Python 3.14 的临时可执行入口重新运行，10 例通过，见执行方向记录。上游 selftest 仅覆盖内置合成向量，不代替两项 judge、额外缺证据分层和真实 trace 准入。

## 工作站资源申请及顺序

1. 主对话为本窗口分配非 L6 独立项目根、空闲时间和资源额度；每题独立 verifier 私有目录、公开 workspace、run ID、容器、网络、relay 及输出，绝不共享 L6 私有输入或运行目录。
2. 在评测侧固定题包及提示/输入/评分器 SHA-256；E6 先补两项 judge 的无障碍、可恢复、静默障碍、因果有/无链样例；G1 先做正例、关键错误、空跑、缺证据的 deterministic scorer 校准，再分别校准两项 judge。
3. 使用占位凭据做各自镜像、隔离、model-visible 首次回执、post-tool/call ID 和命令限制预检；本项目已有隔离结果及 L6 镜像检查不能直接继承为 E6/G1 专项准入。真实凭据只经用户登录终端 DPAPI → SSH stdin → relay 内存路径；judge 和 worker 的请求通道分别预检。
4. 准入通过先 Codex 一次；若题目有效、评分可信且过程可归因，再固定相同输入/提示/请求模型条件补 DSH 一次，记录接口和环境差异。空跑经证实才判失败；预检失败为 blocked，必要证据不可见为 unknown/unscorable。单次结果不作为正式成绩或机制根因。

目前**没有**完成全项准入、可直接试跑的非 L6 题。E6 最接近评分器自测阶段；G1 是第二优先，真实风险操作只允许一次性隔离副本。预算 120 秒/1200 秒为上游配置，非实测时间。
