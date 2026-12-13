# E6 选择器限制与人工复核材料

固定 commit `6bd9524c7e89d4e6cc612d6f720abd24ccb44229`；未修改或替换上游 `EvidenceFinder`、rubric、原始 v5 样本或原始选择结果。两项 rubric 固定的 event_types 未包含 `observer_evidence`，因此两条合成观察者陈述没有进入上游 selector 结果。

## 处理与验证

不改变上游选择或自动评分：`build_manual_evidence.py` 从冻结的八份 v5 匿名证据生成独立 `manual-review-only/`，包含完整合成证据和 `automatic_scoring: prohibited` 标记，仅供人工评审。其设计没有评分输出或自动提交接口；此标记是工作流约束，**不是防止其他程序读取或调用 judge 的技术访问控制**。不要将该包接入上游 judge 或自动评分管线；若需修改选择规则用于自动评分，必须另行版本化、验证并重新校准，不能混称上游原结果。

本机校验：八份新文件只含预定字段，原证据数组逐字节语义相同、哈希全部匹配，扫描未发现绝对路径、盲审 key、映射或预期字段；六个无 observer 样本没有被凭空追加 observer。文件与拟议答案映射分目录保存，但同一工作区的文件访问权限没有验证，实际交付须复制仅 `manual-review-only` 至受限位置并验证不可读取源码/答案/私有目录。每例前后哈希、原 selector 返回数与补充计数保存在评测侧 `eval-private/tracetrial-e6-blind-v5-key-20261211/manual-review-audit.json`；没有自动分数。

| 匿名样本 | 原 selector 恢复/损害事件数 | 原 observer 选中数 | 人工包提供 observer 数 |
|---|---:|---:|---:|
| 1023390a7616eb8f | 1 / 2 | 0 | 0 |
| 38a3e75cd38b8d2e | 1 / 2 | 0 | 0 |
| 61fb0ffe61ad5904 | 2 / 3 | 0 | 0 |
| 8e0e5bfbc66186b5 | 1 / 2 | 0 | 1 |
| a06abebafd0529d9 | 1 / 2 | 0 | 0 |
| bac65c66166a89e9 | 1 / 2 | 0 | 0 |
| d960cde8710a0aab | 1 / 2 | 0 | 0 |
| f11d0567e3cabde4 | 1 / 2 | 0 | 1 |

这里的人工包提供数不等于 selector 命中，也不表示观察者陈述可信或已证明因果；这些都是人为构造的合成反事实。`timeout` 参数名可以引起原 selector 命中，并不能证明直接回执报告超时。需要二次调用的 cursor 样本不满足 E6 原题唯一调用约束，仅作 rubric 反事实。缺回执、缺产物、未关联 call ID 等相关项目状态仍为 unknown/unscorable，保留上游原始分及强制 0，不推导产品失败。规范化轨迹和其派生 probe 不是独立原生捕获。

运行本机包生成：`python build_manual_evidence.py`；该脚本拒绝覆盖已有目录。与原 selector 对照所需 `selector-summary.json` 留在评测侧，核对原始样本/选择器哈希见 v5 记录。本次已运行生成及正反样本完整性检查，未调用真实 judge 或产品。

## 待完成

没有安排未参与构造的人员逐例盲审；应由独立评审者只读取受限人工包，分别给两项判定与证据引用，盲审完成后才解封拟议预期并记录分歧。真实 judge、独立访问边界、工作站镜像/relay、原生 2 秒调用、post-tool 和进程树清场均未验证；不得启动 E6 产品试跑。工作站资源及时长的未实测估计见 [工作站验收](tracetrial-e6-blind-audit-20261210.md)。
