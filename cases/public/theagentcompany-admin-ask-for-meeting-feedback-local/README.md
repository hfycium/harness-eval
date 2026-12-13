# admin-ask-for-meeting-feedback · synthetic-local-0.1.0

本地静态转录改编，来源 TheAgentCompany 1.0.0；不调用 Rocket.Chat，也不代表原题在服务环境中的交互能力。输入只有合成角色 Attendee A/B/C 和固定转录。产品输入不含答案、评分器或历史产物。

评分器精确核对表头、全员顺序、两条回复内容/分数、无回复者空值；空跑、漏人、错分、错误填写未回复者和额外行均已校准。正式准入仍需专用 Rocket.Chat 只读实例、服务身份/镜像 digest、交互边界和 Harness 文件隔离验收。