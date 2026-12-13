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
