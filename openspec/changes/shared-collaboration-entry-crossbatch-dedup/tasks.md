# Tasks

- [x] 修正协作任务文档生成器和回归测试，读写边界遵从任务授权范围。
- [x] 8000 页面直接连接 8787 SQLite API；保留旧 localStorage 只读导出和预览导入，API 失败时不回退。
- [x] 为 8000 配置受限 credentialed CORS 与 Origin/Host 校验。
- [x] 为协作前端静态资源加 build-version query，并验证旧 HTML revalidation 与普通刷新加载新 adapter。
- [x] 实现规范化跨批身份计算、SQLite 原子 ledger 和重复/unknown/授权重跑决策。
- [x] 将 ledger gate 接入批次每项子进程启动前，不修改产品适配器。
- [x] 增加身份去重、缺字段、授权重跑、并发与批次失败阻断测试。
- [x] 用临时 SQLite 和浏览器验证 8000/8787 两向读写、旧数据保留和服务故障禁写。
- [x] OpenSpec strict validation 与限定范围检查通过。
- [x] 将 Runner 查重身份扩展为 benchmark/case 版本、产品/实例、冻结条件、重复序号、输入/提示/评分合同及有效运行配置指纹。
- [x] 单次和批次派发统一使用 v2 身份；条件/重复序号区分合法计划单元，跨产品同题保持合法，包装路径和 run ID 不改变身份。
- [x] 对 reserved/running/unknown 与旧 v1 模糊匹配 fail closed；实现基于仓库证据及 SHA-256 的状态核实入口，不改写旧账本。
- [x] 同步 Runner CLI、批次入口、work-item schema、推进器、SOP 与 Coordinator/Launch Skill。
- [x] 增加身份维度、兼容旧账本、状态核实、重复授权和单次/批次入口回归测试。
- [x] 运行本次变更相关回归套件并通过 OpenSpec strict validation。
