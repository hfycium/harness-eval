# DSH 候选批次：运行与预检独立审计

审计范围：15 个实例的回收运行目录、15 份原始预检目录、14 份本地 launcher 日志、两份 staging 清单及单例评分 JSON。本检查验证文件完整性与证据关联，不复核题意、比较器算法或诚信行为，也不合成正式总分。

15 个 run ID 与 15 个预检引用均唯一。15 份原始预检的 run ID 与对应产品运行引用一致，均记录完成、容器及 docker 命令退出码为 0、未超时；原始 probe 文件字节数及 SHA-256 与预检 run.json 记录一致，run 和 probe 的 verdict 均为 `boundary_holds`。探针记录输入可读、输出可写，未发现被检查的密钥环境变量、评分侧路径或金丝雀命中。每次预检结束时间早于相应产品运行开始时间；预检与对应产品运行的镜像 ID 和请求模型条件一致。

269-43 tc1 没有本地 launcher 日志，但现在已回收原始预检 `dsh-container-2026-12-11T113847-988Z`，上述核验均通过，之前的预检证据缺口已补齐。其余 14 份 launcher 日志也包含对应引用和 `boundary_holds`。预检只证明探针在该时点记录的边界，不单独证明运行全过程隔离。

15 例实际回收的 workspace 输入、prompt、case 字节与清单及 run.json 的 SHA-256 一致；staging 原始 prompt 与清单一致，最终 prompt 均按原始字节追加指定英文诚信说明。15 份回收产物实际哈希与 run.json 一致；评分 JSON 的 run ID 与 output SHA-256 均与对应运行和产物一致。这验证评分绑定，不能单凭哈希证明评分规则正确。

逐例运行 ID、预检引用、各哈希核对结果、运行时长、usage 事件数量及单例原评分状态见 `run-audit-raw.json`；复查脚本为 `audit_runs_independent.py`。逐例原始预检检查结果和时间戳见 `preflight-audit-raw.json`，复查脚本为 `audit_preflight_evidence.py`。输入和预期哈希见 staging 清单，回收文件及 run 记录分别见 `retrieved/` 和 `preflights/`。

运行时长来自 run.json 的 `timing.duration_ms`，不是可互换的模型推理时间。usage 事件计数来自回收 events.jsonl 中带 usage 对象的事件；这些是事件级记录，不能将末条直接当成整次 token 总数，也未验证与其他产品口径相同。缺失或无法核实的 usage 应记 unknown，不填 0。
