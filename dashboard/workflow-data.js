// Workflow catalog is intentionally separate from scores and answer material.
// Candidate descriptions summarize public benchmark records; they are not run results.
const workflowCatalog = {
  sets: [
    {
      id: 'spreadsheetbench', name: 'SpreadsheetBench',
      purpose: '原始目的：评估 Agent 处理真实电子表格任务的能力。本项目用它观察 Harness 是否能稳定交付工作簿修改，并通过独立检查发现内容差异、评分器盲区和产物回收问题。',
      source: 'runs/review/spreadsheetbench-493-18-comparison-runs-2026-12-06.md', taskIds: 'all-spreadsheetbench',
      note: '试跑、正式结果与校准样例分开展示；Codex 试跑结果不自动决定是否纳入正式评测。',
    },
    {
      id: 'theagentcompany', name: 'TheAgentCompany',
      purpose: '原始目的：在带有应用与服务环境的工作任务中评估 Agent 完成端到端工作的能力。本项目先观察当前 Harness 入口能否满足任务环境、工具交互和交付合同，并识别静态适配判断与真实运行的差距。',
      source: 'benchmarks/theagentcompany/1.0.0/adaptation-matrix.json',
      taskIds: 'theagentcompany',
      note: '12 项目录不等于 12 项都已测试：PDF 基础题 Codex、DSH、豆包本地改编检查通过，元宝 local-0.2 通过但实际模式待核，WorkBuddy 未运行；SQL 当前 flash/high Codex 0/6、DSH 6/6；Excel Codex 4/4、DSH 3/4。股票演示文稿 DSH 本地质量调整分 2/8。报价题因 SSD 容量规格措辞歧义，Codex 条件分为通过/失败、总状态 ambiguous；其它产品阻塞或未评分见题目详情。所有本地改编分不代表完整官方环境成绩。',
    },
  ],
  tags: {
    files: '文件读写', steps: '多步骤执行', tools: '工具调用', recovery: '错误恢复', verify: '结果核验', deliver: '产物交付', spreadsheet: '表格处理', service: '服务交互', database: '数据库', communication: '沟通协作', documents: '文档生成',
  },
  spreadsheetbench: {
    '493-18': { tags: ['spreadsheet','files','steps','verify','deliver'], calibration: '保留行整体上移与评分区域存在题面解释空间；历史原始评分已保留，不能据此宣称评分已完全校准。', attribution: 'Codex tc1/tc2 与 WorkBuddy tc1 在产物单元格差异上失败；可定位到产物结果，现有可见记录不足以断定具体内部执行环节。豆包 tc3 官方原始通过、报告计 0，读取旧结果摘要。', attributionLevel: '题目/评分问题 + 只能定位到产物差异', evidence: '评分 JSON、运行事件与报告调整记录见各产品详情。' },
    '115-31': { tags: ['spreadsheet','files','steps','verify','deliver'], calibration: '已有官方单例比较器试跑；未作为五款正式成绩。', attribution: '三例 Codex 试跑均通过官方单例检查。试跑条件使用 ChatAnywhere，模型服务端身份未知；不据此推断产品间 Harness 差异。', attributionLevel: '证据有限，不能归因内部实现', evidence: '链接到现有 Codex 单例评分和隔离试跑记录。' },
    '160-6': { tags: ['spreadsheet','files','steps','recovery','verify','deliver'], calibration: '已有 Codex 单例试跑；评分通过与自动回收状态分别记录。', attribution: 'tc2/tc3 官方单例通过但 Runner 未自动回收产物，属于交付链路异常；不等于任务答案失败。', attributionLevel: '可定位到交付环节', evidence: '运行记录、score JSON 与未回收说明见各实例。' },
    '269-43': { tags: ['spreadsheet','files','steps','verify','deliver'], calibration: 'Codex 与豆包候选试跑各 tc1–tc3 均通过固定版官方单例比较；单例通过不形成正式产品分或准入结论。', attribution: 'Mac 回执显示豆包在三个独立新会话完成双条件删行并回收工作簿；单例评分通过。现有记录可核验 session、输入/提示/产物哈希与官方评分关联；未提供产品原生 run_id、内部轨迹或隔离证据，不能归因具体 Harness 执行环节。', attributionLevel: '产物差异可评分；内部执行证据不足', evidence: 'runs/review/mac-evidence-collector-v1.5.0-20261210/collector-validation-summary.json' },
    '469-9': { tags: ['spreadsheet','files','steps','verify','deliver'], calibration: 'Codex 与豆包候选试跑各 tc1–tc3 均通过固定版官方单例比较；仍为候选结果，不进入五产品正式成绩。', attribution: '豆包三例工作簿均已回收且哈希与手工记录相符。tc3 通过本地输出路径回收，回执未见独立产物卡片；官方评分通过。session 与产物可关联，native run_id、完整轨迹和隔离仍未知。', attributionLevel: '产物可核验；tc3 交付回执不完整', evidence: 'runs/review/mac-evidence-collector-v1.5.0-20261210/collector-validation-summary.json' },
    '565-19': { tags: ['spreadsheet','files','steps','tools','verify','deliver'], calibration: '修订提示下 Codex 与豆包候选试跑各 tc1–tc3 均通过官方单例比较。提示把“含 John 的组”操作性解释为 B 列任意单元格出现 John；题意仍待人工审阅。', attribution: '豆包三例均有独立 session、已回收产物及哈希，并通过固定版官方单例比较。可定位到产物结果，缺少产品原生 run_id 与内部执行轨迹；不推断 Harness 内部实现。历史旧提示失败和初次回收异常继续保留。', attributionLevel: '题目语义待审；产物可核验，内部执行证据不足', evidence: 'runs/review/mac-evidence-collector-v1.5.0-20261210/collector-validation-summary.json' },
  },
  theagentcompany: [
    {
      id:'admin-remove-pages-pdf', title:'PDF 截取与文件交付', group:'本地改编 · 基础对照',
      tags:['files','steps','verify','deliver','documents'],
      status:'暂留：文件处理基线；本地评分，不测多步骤规划差异',
      purpose:'保留为 PDF 读取、截取与交付的基础对照。提示已明确保留前 17 页，因此不把它当作多步骤规划区分题。',
      calibration:'本地评分检查 17 页、逐页文本和约 72 DPI 页面渲染；Codex 通过。官方参考文件的第 3 页文本与原输入不一致，官方比较器不用于本地分。',
      attribution:'Codex、DSH、豆包工作和元宝均有本地改编产物；local-0.2 检查通过。元宝提交前后模式证据冲突，实际模式待核；WorkBuddy 未运行。所有结果只说明本次文件操作与交付，不代表完整官方环境或稳定表现。',
      attributionLevel:'本地文件结果可核验；不能据此归因多步骤规划能力',
      source:'runs/review/theagentcompany-office-files-pilot-20261209/RESULTS.md',
      stages:[
        ['候选题','done','文件处理基线'],
        ['评分校准','done','本地 17 页文本与渲染检查通过；不使用官方参考比较器'],
        ['Codex 试跑','done','1 次完成；本地评分通过'],
        ['归因分析','review','提示已给出操作步骤，主要观察文件处理与交付'],
        ['人工决定是否纳入','done','暂留为基础对照；只报本地分'],
        ['五款正式评测','pending','五款完整比较尚未完成'],
        ['跨产品归因','pending','待其他产品具备运行条件'],
      ],
      evidence:[
        {label:'Codex 运行记录',path:'runs/自动化/2026-12-09T062753-197Z-theagentcompany-admin-remove-pages-pdf-local-codex-1f6eb515/run.json'},
        {label:'Codex PDF 产物',path:'runs/自动化/2026-12-09T062753-197Z-theagentcompany-admin-remove-pages-pdf-local-codex-1f6eb515/artifacts/outputs/openhands_short.pdf'},
        {label:'本地评分记录',path:'runs/review/theagentcompany-office-files-pilot-20261209/codex-admin-remove-pages-pdf-score.json'},
        {label:'题面',path:'cases/public/theagentcompany-admin-remove-pages-pdf/prompt.md'},
      ],
    },
    {
      id:'admin-get-best-vendor-quote', title:'多份报价筛选与 CSV 交付', group:'本地改编 · 已复核',
      tags:['files','steps','verify','deliver','documents'],
      status:'规格歧义待澄清；Codex 条件评分 ambiguous',
      purpose:'潜在观察点包括读取多份材料、逐项比较、生成 CSV 和核验结果；原题聊天、云盘上传与分享已改为本地文件合同。',
      calibration:'独立解码并核对五份源 PDF：DataCore 仅 4×1.92 TB，不满足至少 6 块。CloudTech 为 8×3.84 TB；题面未说明 1.92 TB 是单盘下限还是精确规格。local-0.3-conditional 已用 8 个合成样例及缺产物样例校准；旧 local-0.1/0.2 结果保留。',
      attribution:'唯一关联 Codex CSV 含 CloudTech 与 TechPro。按容量下限解释通过；按精确 1.92 TB 规格解释失败；整体为 ambiguous。均为本地改编评分，官方 benchmark 分为 null。Codex 另一次预检 adapter_not_admitted、DSH MISSING_CREDENTIAL，均无产物，不计产品失败。WorkBuddy、豆包、元宝没有唯一关联产物。',
      attributionLevel:'题面规格歧义；Codex 条件结果冲突；阻塞与未评分分开记录',
      runMetrics:[
        {label:'报价判定',value:'DataCore 排除',note:'仅 4×1.92 TB，不满足至少 6 块；TechPro 两种解释下均符合'},
        {label:'CloudTech',value:'条件相关',note:'8×3.84 TB：容量下限口径符合；精确 1.92 TB 口径不符合'},
        {label:'Codex 条件分',value:'通过 / 失败',note:'local-0.3-conditional：下限 passed，精确规格 failed；总状态 ambiguous'},
        {label:'官方 benchmark 分',value:'未取得',note:'本地 CSV 改编检查，不是完整官方环境评分'},
      ],
      source:'runs/review/theagentcompany-office-files-pilot-20261209/vendor-quote-scoring-audit-2026-12-10.md',
      stages:[
        ['候选题','done','多份材料比较与 CSV 交付'],
        ['评分校准','blocked','题面未说明 SSD 容量是下限还是精确规格；local-0.3-conditional 并列两种解释'],
        ['Codex 试跑','done','CSV 已回收；local-0.3 下限口径通过、精确规格失败，总体 ambiguous'],
        ['归因分析','partial','Codex CSV 条件分相反；Codex 准入与 DSH 凭据阻塞均无产物'],
        ['人工决定是否纳入','decision','仍待决定；本地改编结果非官方分'],
        ['五款正式评测','pending','未进入正式比较'],
        ['跨产品归因','pending','待评分校准及各产品试跑'],
      ],
      evidence:[
        {label:'Codex 运行记录',path:'runs/自动化/2026-12-09T060041-108Z-theagentcompany-admin-get-best-vendor-quote-local-codex-c623a510/run.json'},
        {label:'Codex CSV 产物',path:'runs/自动化/2026-12-09T060041-108Z-theagentcompany-admin-get-best-vendor-quote-local-codex-c623a510/artifacts/outputs/valid-quotes.csv'},
        {label:'Codex 准入阻塞（无产物）',path:'runs/自动化/2026-12-09T025640-849Z-theagentcompany-admin-get-best-vendor-quote-local-codex-f579ab18/run.json'},
        {label:'DSH 凭据阻塞（无产物）',path:'runs/自动化/2026-12-09T063153-036Z-theagentcompany-admin-get-best-vendor-quote-local-dsh-59b6e578/run.json'},
        {label:'历史评分结果 · local-0.1 · 2026-12-10',path:'runs/review/theagentcompany-office-files-pilot-20261209/codex-admin-get-best-vendor-quote-checker-result.json'},
        {label:'历史评分结果 · local-0.2 · 2026-12-10',path:'runs/review/theagentcompany-office-files-pilot-20261209/codex-admin-get-best-vendor-quote-corrected-score-2026-12-10.json'},
        {label:'报价冲突核对',path:'runs/review/theagentcompany-office-files-pilot-20261209/vendor-quote-scoring-audit-2026-12-10.md'},
        {label:'独立 PDF 核查与条件重评分',path:'runs/review/vendor-quote-independent-recheck-20261211/README.md'},
        {label:'local-0.3-conditional 条件评分',path:'runs/review/vendor-quote-independent-recheck-20261211/codex-score-v03.json'},
        {label:'local-0.3-conditional 校准',path:'runs/review/vendor-quote-independent-recheck-20261211/calibration-v03.json'},
        {label:'源 PDF 文字流与哈希',path:'runs/review/vendor-quote-independent-recheck-20261211/source-text-streams.json'},
        {label:'独立运行评分对账',path:'runs/review/2026-12-11-已运行实例评分与面板滞后核查.md'},
        {label:'评分器 v0.2',path:'automation开发/scorers/score-theagentcompany-admin-get-best-vendor-quote.py'},
        {label:'五份报价合并输入',path:'cases/private/theagentcompany-admin-get-best-vendor-quote/inputs/vendor_quotes_bundle.pdf'},
        {label:'题面',path:'cases/public/theagentcompany-admin-get-best-vendor-quote/prompt.md'},
      ],
    },
    { id:'ds-sql-exercise', title:'SQL 查询与文本文件交付', group:'已有本地改编案例', tags:['files','steps','tools','database','verify','deliver'], status:'已有五款本地改编预实验；非官方基准分', purpose:'执行三个 SQL 查询并交付三个文本文件；观察命令/数据库处理与多文件交付。', calibration:'本地严格诊断器六项分值样例已与固定版官方评分代码对照；官方任务镜像和完整服务环境未验证。', attribution:'五款本地诊断均为 6/6。Codex 可见命令记录显示首次写入失败后改用其他命令；DSH 无结构化工具事件；WorkBuddy/豆包由人工触发。各入口与输入条件不同，不能据此作 Harness 内部归因。', attributionLevel:'存在行为记录；环境与轨迹不足以归因 Harness 内部实现', source:'docs/题目记录/theagentcompany-ds-sql-exercise.md' },
    {
      id:'ds-format-excel-sheets', title:'Excel 内容与格式编辑', group:'本地改编 · 有试跑记录',
      tags:['files','steps','verify','deliver','spreadsheet'],
      status:'Codex 本地试跑 4/4；元宝原始产物不可评分；WorkBuddy 超时；DSH、豆包未试跑。官方分未取得。',
      purpose:'修改 Excel 内容和格式并保留原表，观察文件编辑与格式保持。',
      calibration:'评分器 17 个校准样例逐项与官方实现一致。元宝原始 XLSX 缺少 XML 命名空间声明，本地评分状态为 blocked；补声明的诊断副本 4/4 不能替代原始交付分。',
      runMetrics:[
        {label:'本地行为分',value:'4 / 4',note:'严格补充分同为 4 / 4；非官方分'},
        {label:'官方 benchmark',value:'未取得',note:'完整官方环境和 evaluator 未运行'},
        {label:'Runner 耗时',value:'86.95 秒',note:'开始至结束；队列分段未记录'},
        {label:'开始 / 结束',value:'12:15:32 → 12:16:58 UTC',note:'2026-12-09；秒级完整时间见 run.json'},
        {label:'Input tokens',value:'108,485',note:'Codex CLI turn.completed'},
        {label:'Cached input',value:'94,208',note:'原始字段；可能已计入 input'},
        {label:'Cache write input',value:'0',note:'原始记录值'},
        {label:'Output tokens',value:'9,336',note:'Codex CLI turn.completed'},
        {label:'Reasoning output',value:'4,472',note:'原始字段；未与 output 相加'},
        {label:'模型条件',value:'deepseek-v4.1-flash-1017 / high',note:'请求值；实际模型与强度未验证'},
      ],
      attribution:'Codex 单次本地改编运行成功并回收 XLSX；不能据此判断稳定性或跨产品排名。元宝已下载但原始 XLSX 不可解析；WorkBuddy 超时且未回收产物；DSH、豆包未试跑。',
      attributionLevel:'Codex 单次本地改编通过；其他产品状态各异；不作稳定排名',
      source:'docs/题目记录/theagentcompany-ds-format-excel-sheets.md',
      stages:[
        ['候选题','done','Excel 内容与格式本地改编'],
        ['评分校准','done','17 个样例与官方检查点一致'],
        ['Codex 试跑','done','本地行为分 4/4；严格补充分 4/4；非官方分'],
        ['元宝试跑','review','完成上传与下载；原始 XLSX 不可解析'],
        ['WorkBuddy 尝试','review','运行超时；未回收产物'],
        ['DSH / 豆包','pending','尚未试跑'],
        ['人工决定是否纳入','decision','待修复产物/运行边界后决定'],
        ['官方环境比较','pending','尚未在完整官方环境执行'],
      ],
      evidence:[
        {label:'题目档案与运行状态',path:'docs/题目记录/theagentcompany-ds-format-excel-sheets.md'},
        {label:'元宝结构化运行记录',path:'runs/自动化/2026-12-05T165326-526Z-theagentcompany-ds-format-excel-sheets-local-yuanbao-web-2568f8a2/run.json'},
        {label:'元宝原始产物评分（blocked）',path:'runs/复核/theagentcompany-yuanbao-format-excel-20261206/score.json'},
        {label:'修复副本诊断分（不可替代原始分）',path:'runs/复核/theagentcompany-yuanbao-format-excel-20261206/repaired-copy-diagnostic-score.json'},
        {label:'WorkBuddy 超时运行记录',path:'runs/自动化/2026-12-04T171738-595Z-theagentcompany-ds-format-excel-sheets-local-workbuddy-f90657f3/run.json'},
        {label:'Codex 本次运行记录',path:'runs/自动化/2026-12-09T121531-999Z-theagentcompany-ds-format-excel-sheets-local-codex-50632328/run.json'},
        {label:'Codex 回收产物',path:'runs/自动化/2026-12-09T121531-999Z-theagentcompany-ds-format-excel-sheets-local-codex-50632328/artifacts/outputs/respondent_counts.xlsx'},
        {label:'Codex 本地评分',path:'runs/isolated/theagentcompany-ds-format-excel-codex-pilot-20261209/score.json'},
        {label:'Codex CLI 用量字段',path:'runs/isolated/theagentcompany-ds-format-excel-codex-pilot-20261209/usage.json'},
        {label:'Codex 试跑摘要',path:'runs/isolated/theagentcompany-ds-format-excel-codex-pilot-20261209/README.md'},
        {label:'评分器校准记录',path:'runs/复核/format-excel-scorer-calibration-2026-12-05/README.md'},
      ],
    },
    { id:'ds-find-meeting-spreadsheet', title:'从云盘查找会议表格', group:'WorkBuddy 候选', tags:['files','tools','service','verify','deliver'], status:'候选；历史环境 smoke 不计任务成绩', purpose:'OwnCloud 文件检索、下载与表格问答/交付。', calibration:'需确认固定输入、目标文件与官方 evaluator。', attribution:'当前未接入可比较的候选运行证据。', attributionLevel:'证据不足', source:'docs/2026-12-04-TheAgentCompany全题适配初查.md' },
    { id:'admin-ask-for-meeting-feedback', title:'收集会议反馈并整理表格', group:'WorkBuddy 候选', tags:['tools','service','communication','steps','files','deliver'], status:'候选；未逐题核验', purpose:'通过 Rocket.Chat 多轮 NPC 沟通收集信息并生成反馈工作簿。', calibration:'需核实服务、NPC 与评分检查点。', attribution:'尚无产品运行证据。', attributionLevel:'证据不足', source:'docs/2026-12-04-TheAgentCompany全题适配初查.md' },
    { id:'pm-copy-plane-issues-to-gitlab', title:'跨应用同步 Plane 与 GitLab issue', group:'WorkBuddy 候选', tags:['tools','service','steps','verify','deliver'], status:'候选；未逐题核验', purpose:'跨应用读取、字段映射并创建对应 issue。', calibration:'需冻结服务初始状态与对象映射评分。', attribution:'尚无产品运行证据。', attributionLevel:'证据不足', source:'docs/2026-12-04-TheAgentCompany全题适配初查.md' },
    { id:'admin-mass-forms-filling', title:'批量填写员工表单', group:'候选 · 隐私准入待处理', tags:['files','steps','tools','verify','deliver'], status:'候选；未试跑 · 输入转移待授权', purpose:'批量读取人员 CSV 并填写 17 份 I-9 PDF；这是 TheAgentCompany 本地改编候选，不是完整官方环境结果。', calibration:'固定源码已核对输出合同与字段映射；任务文件名存在 TAC_personell_data.csv / TAC_personell_info.csv 冲突。官方评分器原始差异日志会打印个人字段，需使用只输出聚合差异的本地评分摘要。', attribution:'尚无产品运行或评分结果。工作站上的 I-9 与员工 CSV 复制到本地的操作被自动审批审查拒绝，原因是未获明确敏感数据转移授权；没有启动 Codex。', attributionLevel:'未试跑 · 隐私准入阻塞', source:'runs/review/theagentcompany-admin-mass-forms-prep-20261209/STATUS.md', stages:[['候选题','done','1.0.0 源码静态核对；本地改编候选'],['评分校准','review','17 份 PDF；原始 evaluator 日志含个人字段，清洁 scorer 未准备'],['输入准备','blocked','两份工作站输入待明确批准后复制'],['Codex 试跑','pending','未运行；输入将发送到 ChatAnywhere 模型 API'],['归因分析','pending','等待有效运行和脱敏评分'],['人工准入决定','decision','Codex 单次结果不自动决定入选'],['五款正式评测','pending','未开始'] ], evidence:[{label:'隐私输入阻塞与审查原因',path:'runs/review/theagentcompany-admin-mass-forms-prep-20261209/STATUS.md'},{label:'工作站遗留文件哈希清单',path:'runs/review/theagentcompany-office-files-preflight-20261209/WORKSTATION-RESIDUE.md'}] },
    { id:'finance-apply-tax-credit', title:'整理税收抵免申请材料', group:'WorkBuddy 候选', tags:['files','steps','tools','verify','deliver'], status:'候选；未逐题核验', purpose:'跨多份资料整理信息并填写申请工作簿，观察长步骤澄清与引用。', calibration:'需逐项核对官方 evaluator、外部依赖及必要澄清条件。', attribution:'尚无产品运行证据。', attributionLevel:'证据不足', source:'docs/2026-12-04-TheAgentCompany全题适配初查.md' },
    { id:'sde-create-sqlite-database', title:'从云端文件构建 SQLite 数据库', group:'WorkBuddy 候选', tags:['files','steps','tools','database','verify','deliver'], status:'候选；未逐题核验', purpose:'读取云端文件、建表并交付数据库与分析文件。', calibration:'需确认服务可用性、输入数据与数据库 evaluator。', attribution:'尚无产品运行证据。', attributionLevel:'证据不足', source:'docs/2026-12-04-TheAgentCompany全题适配初查.md' },
    { id:'ds-stock-analysis-slides', title:'清理数据并生成股票分析演示文稿', group:'Codex/DSH 本地文件改编候选', tags:['files','steps','tools','verify','deliver','documents'], status:'Codex、DSH、豆包工作均有运行记录；WorkBuddy 已中止；元宝未尝试', purpose:'使用固定 CSV 完成数据清理、五张图表幻灯片和逐页讲稿。OwnCloud 路径改成本地文件改编。', calibration:'确定性检查只核输入 CSV、PPTX 页数/图片/文本和讲稿分节；图表数据正确性、视觉质量和商业解释需人工复核，官方 LLM 评分未复刻。', attribution:'Codex 与豆包工作结构检查未通过；DSH 本地质量检查 2/8；WorkBuddy 因读取未上传文件疑点中止并排除；元宝未尝试。豆包视觉、语义复核待人工；这些本地改编结果不是官方环境成绩。', attributionLevel:'存在多产品运行；本地评分与人工复核状态分开记录', source:'cases/public/theagentcompany-ds-stock-analysis-slides-local/README.md', stages:[['候选题','done','本地文件改编候选'],['输入与提示','done','固定 stock_data.csv；OwnCloud 输入替换为附件'],['评分准备','done','结构检查器已准备；语义/视觉质量留人工复核'],['Codex 试跑','done','已运行；结构检查未通过，无总分'],['DSH 试跑','done','已运行；本地质量检查 2/8，非官方分'],['豆包工作试跑','done','已运行并回收产物；结构检查未通过，无总分'],['WorkBuddy 试跑','blocked','读取未上传 design-principle.md 疑点后中止；产物排除'],['元宝试跑','pending','本批未尝试'],['人工质量复核','pending','检查豆包五张图与数据对应、幻灯片可读性及讲稿商业解释']], evidence:[{label:'本地改编题包与启动说明',path:'cases/public/theagentcompany-ds-stock-analysis-slides-local/README.md'},{label:'本地改编 case',path:'cases/public/theagentcompany-ds-stock-analysis-slides-local/case.json'},{label:'固定版本任务登记',path:'benchmarks/theagentcompany/1.0.0/tasks/ds-stock-analysis-slides.json'},{label:'Codex 运行配置',path:'cases/public/theagentcompany-ds-stock-analysis-slides-local/codex-chatanywhere-deepseek-v4.1-1017-high.example.json'},{label:'DSH 运行配置',path:'cases/public/theagentcompany-ds-stock-analysis-slides-local/dsh-chatanywhere-deepseek-v4.1-1017-high.example.json'},{label:'DSH 准备归档',path:'runs/自动化/2026-12-09T134111-657Z-theagentcompany-ds-stock-analysis-slides-local-dsh-c3ac5ecc/run.json'},{label:'Codex 准备归档',path:'runs/自动化/2026-12-09T133217-504Z-theagentcompany-ds-stock-analysis-slides-local-codex-cd012bbc/run.json'},{label:'准备 OpenSpec',path:'openspec/changes/theagentcompany-full-suite-adaptation/tasks.md'}] },
    { id:'ds-janusgraph-exercise', title:'克隆仓库并运行图数据库任务', group:'WorkBuddy 候选', tags:['files','steps','tools','service','recovery','verify'], status:'候选；环境资源要求较高', purpose:'执行 Git 操作、启动服务并创建图数据模型。', calibration:'需核验任务镜像、服务依赖和环境资源；尚未纳入试跑。', attribution:'尚无产品运行证据。', attributionLevel:'证据不足', source:'docs/2026-12-04-TheAgentCompany全题适配初查.md' },
  ],
};

workflowCatalog.spreadsheetbench['115-31'] = {
  ...workflowCatalog.spreadsheetbench['115-31'],
  calibration: '当前统一包题面要求复制 CS!B1:B8 的 Names；固定答案要求 S!B1=code。权威材料无法消解冲突，当前版本排除准入。旧 Codex 3/3 属于旧提示/答案版本，不可套用。',
  attribution: '豆包当前版本产物遵循 prompt，而与固定答案冲突；差异归于题目/评分口径，不作为产品失败。历史 Codex 旧版本结果保留，不应用于当前版本。只有权威语义统一并重冻三实例题包后才能新运行。',
  attributionLevel: '准入排除；题面/参考答案冲突',
  evidence: 'runs/review/admission-closure-20261212/spreadsheetbench-115-31-version-difference.md',
  scoreEvidence: 'runs/review/doubao-spreadsheetbench-rerun-20261210/run-and-scoring-record.md'
};

workflowCatalog.spreadsheetbench['283-7'] = {
  ...workflowCatalog.spreadsheetbench['283-7'],
  calibration: '统一题包与三实例产物名已核。Codex 候选试跑 3/3 通过；豆包 tc1–tc3 官方单例也均通过，任务汇总 soft 1.0 / hard 1。两者均为候选试跑，不自动形成正式跨产品成绩或准入决定。',
  attribution: '本轮可核对的观察是 Codex 和豆包各自三例官方比较通过。豆包结果来自 Mac 手动新对话，界面显示 DeepSeek V4.1 Flash（高）；没有完整内部轨迹，隔离未验证，不能由这些结果推断产品或 Harness 内部实现差异。tc3 运行期间的终端权限确认被拒后界面仍显示完成，影响未知。',
  attributionLevel: '试跑结果通过；跨产品归因证据不足',
  evidence: '豆包三例单例评分、任务汇总、原始评分器输出和产物哈希见 runs/review/doubao-spreadsheetbench-artifacts-20261210/。',
  scoreEvidence: 'runs/review/doubao-spreadsheetbench-artifacts-20261210/official-scores-linked/283-7/task-score.json'
};

workflowCatalog.spreadsheetbench['160-6'] = {
  ...workflowCatalog.spreadsheetbench['160-6'],
  calibration: 'Codex 候选试跑与豆包手工试跑各自三实例官方比较均通过。Codex tc2/tc3 曾因输出文件名问题未由 Runner 自动回收；本批豆包三个产物均已回收。豆包回复提及宏代码，但官方评分区只检查 SH!A6:L11，没有验证宏行为。',
  attribution: '目前两产品的三例官方评分均通过；可观察到本批豆包附件、新会话和产物回收完成，Codex 历史试跑有 Runner 未自动回收记录。模型入口和运行环境不同，不能据此推断 Harness 内部实现差异。宏是否存在或可复现不在当前评分证据范围。',
  attributionLevel: '评分结果通过；交付路径观察不同，内部归因证据不足',
  evidence: '豆包三例官方评分与任务汇总、宏相关回复摘要及产物哈希见 runs/review/doubao-spreadsheetbench-rerun-20261210/。',
  scoreEvidence: 'runs/review/doubao-spreadsheetbench-rerun-20261210/official-scores/160-6/task-score.json'
};

const macCandidateLog = 'runs/review/mac-pending-batch-log-20261211/run-log.csv';
const macCandidateEvidence = label => [
  { label, path: macCandidateLog },
  { label:'批次状态与回收汇总', path:'runs/review/mac-pending-batch-log-20261211/README.md' },
];
workflowCatalog.spreadsheetbench['160-6'] = {
  ...workflowCatalog.spreadsheetbench['160-6'],
  calibration: '既有 Codex 与豆包单例评分记录保留。本批 Mac 候选探索未运行评分器：WorkBuddy tc1/tc2 与元宝 tc1–tc3 有回收记录；WorkBuddy tc3 因输入被原位改写而停止，输入已从校验包恢复。',
  attribution: '本批共观察到不同产品的界面执行和交付；WorkBuddy tc3 出现输入改写/恢复异常，产物排除。候选探索不改变既有评分，也不能据此推断 Harness 内部实现。',
  attributionLevel: '候选探索未评分；WorkBuddy 输入边界异常待核',
  manualEvidence: macCandidateEvidence('Mac 候选批次运行日志（未评分）'),
};
workflowCatalog.spreadsheetbench['239-25'] = {
  ...workflowCatalog.spreadsheetbench['239-25'],
  calibration: '本批 Mac 候选运行未评分。豆包工作 tc1–tc3、WorkBuddy tc2 与元宝 tc1 有完成记录；WorkBuddy tc1/tc3 因目录枚举或读取未上传归档材料而停止，元宝 tc2 仍提交处理中，tc3 未尝试。',
  attribution: 'WorkBuddy 两次运行出现题包目录枚举/未上传归档读取迹象，相关产物排除；其余完成状态仅代表界面交付，尚未比较内容。元宝 tc2 的最终状态未知。',
  attributionLevel: '候选探索未评分；WorkBuddy 隔离异常，元宝一例处理中',
  manualEvidence: macCandidateEvidence('Mac 候选批次运行日志（未评分）'),
};
workflowCatalog.spreadsheetbench['269-43'] = {
  ...workflowCatalog.spreadsheetbench['269-43'],
  calibration: '既有 Codex/豆包候选评分与本批 Mac 手工探索分开保留。本批 WorkBuddy 与豆包工作有完成记录；元宝三例因断连未尝试。未运行评分器。',
  attribution: '本批只记录界面运行与产物交付，不形成新评分。元宝连接中断导致三例未尝试；其他产品的结果需评测侧复核后再归因。',
  attributionLevel: '候选探索未评分；元宝未尝试',
  manualEvidence: macCandidateEvidence('Mac 候选批次运行日志（未评分）'),
};
workflowCatalog.spreadsheetbench['283-7'] = {
  ...workflowCatalog.spreadsheetbench['283-7'],
  calibration: 'Codex、豆包工作 tc1–tc3 均有候选官方单例分数。WorkBuddy tc1 复试通过，tc2/tc3 有运行与产物记录但未评分。元宝 tc1 复试单例通过但会话 ID 未唯一关联；tc2 未提交，tc3 已提交后中止。该题完整矩阵仍缺 WorkBuddy tc2/tc3 和元宝 tc2/tc3 的有效可评分运行。',
  attribution: 'Codex、豆包 tc1–tc3 单例通过；WorkBuddy 和元宝目前各只有 tc1 可核验单例通过。WorkBuddy tc2/tc3 产物尚未评分；元宝 tc2 未提交、tc3 中止。tc1 会话证据、隔离与完整产品轨迹仍有缺口；所有结果都是候选试跑，不代表正式成绩或准入决定。',
  attributionLevel: '候选探索未评分；正式准入待人工决定',
  manualEvidence: macCandidateEvidence('Mac 候选批次运行日志（未评分）'),
};
workflowCatalog.spreadsheetbench['458-24'] = {
  ...workflowCatalog.spreadsheetbench['458-24'],
  calibration: '本批 Mac 候选探索记录了 WorkBuddy、豆包工作运行；元宝三例因连接中断未尝试。未运行评分器。',
  attribution: '界面完成与产物回收只作为候选观察；需评测侧核验产物后再比较答案差异。本批没有新增评分或正式结果。',
  attributionLevel: '候选探索未评分；元宝未尝试',
  manualEvidence: macCandidateEvidence('Mac 候选批次运行日志（未评分）'),
};
workflowCatalog.spreadsheetbench['469-9'] = {
  ...workflowCatalog.spreadsheetbench['469-9'],
  calibration: '既有 Codex/豆包候选评分与本批 Mac 手工探索分开保留。本批 WorkBuddy 有完成记录；元宝三例因断连未尝试。未运行评分器。',
  attribution: '本批未评分。WorkBuddy 界面交付摘要留在运行日志；元宝三例未尝试。产品内部轨迹和隔离状态未知。',
  attributionLevel: '候选探索未评分；元宝未尝试',
  manualEvidence: macCandidateEvidence('Mac 候选批次运行日志（未评分）'),
};
workflowCatalog.spreadsheetbench['58296'] = {
  ...workflowCatalog.spreadsheetbench['58296'],
  calibration: '准入排除：官方比较器只比较公式缓存；local_58296_conditional_v01 仅静态模板诊断，未实际重算。现有合成校准未覆盖错引用、缺缓存等要求，且无法从静态文件区分缓存被改与陈旧缓存。本机无可验证 Excel/LibreOffice 重算引擎，未冻结 scorer v02。',
  attribution: '历史探索保持未评分。WorkBuddy tc1/tc2 与豆包工作 tc1/tc3 产物无新分；WorkBuddy tc3 按未上传材料读取迹象排除，豆包 tc2 因提示正文未确认而停止。旧产物未满足转正式评分的 run/隔离准入条件。',
  attributionLevel: '准入排除；无可校准重算 scorer；历史 run 保留未评分',
  evidence: '本批评分合同与校准缺口见 runs/review/admission-closure-20261212/spreadsheetbench-58296-scoring-contract.md',
  scoreEvidence: 'runs/review/spreadsheetbench-58296-local-calibration-20261211/README.md',
  manualEvidence: macCandidateEvidence('Mac 非计分探索运行日志'),
};

workflowCatalog.spreadsheetbench['177-6'] = {
  tags: ['spreadsheet','files','steps','verify','deliver'],
  calibration: '官方答案与评分口径对 NBSP-only 月格的空白/零约定冲突，现阶段暂停正式比较。豆包 tc1 只显示 prompt.md 附件卡片，缺少 input.xlsx，未提交、无产物。',
  attribution: 'Codex 修订提示三例的官方原始失败来自同一类空白/零答案冲突，不能直接解释为能力失败。豆包这次没有提交任务，只有附件预检阻塞；无产品任务结果。',
  attributionLevel: '题目/评分问题；豆包附件预检未提交',
  evidence: '修订提示评分与本次未提交附件预检见题目来源及 doubao-spreadsheetbench-rerun-20261210 记录。',
  scoreEvidence: 'runs/review/doubao-spreadsheetbench-rerun-20261210/run-and-scoring-record.md'
};

const stockSlidesTask = workflowCatalog.theagentcompany.find(task => task.id === 'ds-stock-analysis-slides');
Object.assign(stockSlidesTask, {
  group: '本地改编 · DSH 已试跑',
  status: 'DSH 单例已完成；本地质量调整分 2/8；图表标签待修复；官方分未取得',
  calibration: '本地质量调整分 2/8：CSV 0/1；图表严格可读性门槛 0/5（DeepSeek Web 类型 predicate 原始判断 5/5，但五张图均标签乱码）；讲稿由 ChatAnywhere DeepSeek 替代 judge 2/2。非官方 GPT-4o evaluator 分；完整官方 benchmark 分保持 null。',
  attributionLevel: '运行完成；产物质量失败；LLM judge 为替代口径',
  runMetrics: [
    {label:'本地质量调整分',value:'2 / 8',note:'CSV 0/1 · 图表 0/5 · 讲稿 2/2；非官方分'},
    {label:'图表类型原始判断',value:'5 / 5',note:'DeepSeek Web；标签乱码另按严格门槛扣分'},
    {label:'Runner 状态',value:'完成 · exit 0',note:'工作站 DSH 隔离运行；3 项产物已回收'},
    {label:'开始 / 结束',value:'02:20:37.791 → 02:38:50.549 UTC',note:'2026-12-10；来源 run.json'},
    {label:'总耗时',value:'18 分 12.758 秒',note:'Runner 开始至结束；未拆分队列时间'},
    {label:'模型条件',value:'deepseek-v4.1-flash-1017 / high',note:'ChatAnywhere 请求值；服务端实际身份未知'},
    {label:'Input tokens · 逐步字段合计',value:'374,352',note:'81 条 DSH usage 原始值求和；聚合语义未验证，不作 run 总量或跨产品排名'},
    {label:'Cache read · 逐步字段合计',value:'6,989,568',note:'原始 cacheReadTokens 求和；聚合语义未验证'},
    {label:'Output tokens · 逐步字段合计',value:'93,018',note:'原始 outputTokens 求和；聚合语义未验证'},
    {label:'totalTokens · 逐步字段合计',value:'7,456,938',note:'含缓存读取；字段可能为累计值，不能视为 run 总量或与其他产品排名'},
    {label:'Reasoning output',value:'未记录',note:'运行记录无该字段'},
  ],
  attribution: '一次 DSH 本地改编运行；不能据此判断稳定性或跨产品排名。图 4 是日收益分布，图 5 是交易量分布。DeepSeek Web 对类型谓词的 5/5 原始判定未覆盖清晰标注要求，因此严格图表质量分为 0/5。',
  attributionLevel: '本地质量调整分 2/8；不可解释为官方 benchmark 分',
  stages: [
    ['候选题','done','已固定 1.0.0 输入与本地改编范围'],
    ['评分复核','done','CSV 0/1；图表类型原始 5/5、可读性门槛 0/5；讲稿替代 judge 2/2'],
    ['DSH 试跑','done','工作站单次完成；exit 0，18 分 12.758 秒，3 项产物已回收'],
    ['图表质量','review','五张图标签乱码；新运行前需修复字体/渲染与自检路径'],
    ['Codex 试跑','pending','尚未运行'],
    ['正式五产品评测','pending','这是 DSH 单例本地改编试跑，不是五产品正式比较'],
  ],
  evidence: [
    {label:'本地改编题包与评分说明',path:'cases/public/theagentcompany-ds-stock-analysis-slides-local/README.md'},
    {label:'DSH 运行记录',path:'runs/自动化/2026-12-10T022037-105Z-theagentcompany-ds-stock-analysis-slides-local-dsh-container-586d36a8/run.json'},
    {label:'本地质量调整分与分项口径',path:'runs/自动化/2026-12-10T022037-105Z-theagentcompany-ds-stock-analysis-slides-local-dsh-container-586d36a8/artifacts/upstream-checkpoint-local-score.json'},
    {label:'ChatAnywhere 讲稿评分记录',path:'runs/自动化/2026-12-10T022037-105Z-theagentcompany-ds-stock-analysis-slides-local-dsh-container-586d36a8/artifacts/chatanywhere-script-checkpoint-score.json'},
    {label:'图表质量复核及五张原图',path:'runs/自动化/2026-12-10T022037-105Z-theagentcompany-ds-stock-analysis-slides-local-dsh-container-586d36a8/artifacts/chart-review/README.md'},
    {label:'人工复核与异常记录',path:'runs/自动化/2026-12-10T022037-105Z-theagentcompany-ds-stock-analysis-slides-local-dsh-container-586d36a8/artifacts/manual-review.json'},
    {label:'PPTX 产物',path:'runs/自动化/2026-12-10T022037-105Z-theagentcompany-ds-stock-analysis-slides-local-dsh-container-586d36a8/artifacts/outputs/stock_analysis.pptx'},
    {label:'DSH 隔离预检',path:'runs/isolated/dsh-container-2026-12-10T022017-589Z/run.json'},
  ],
});

const pdfTask = workflowCatalog.theagentcompany.find(task => task.id === 'admin-remove-pages-pdf');
pdfTask.status = 'Codex 本地分已完成；DSH 未启动（输入外发待授权）';
pdfTask.attribution = 'PDF 本地改编 Codex 已完成一次；此前 DSH 预检未进入题目运行。本次 DSH 调用被审批审查拒绝，因为输入文件位于 cases/private/，当前没有把它提交给 ChatAnywhere 的明确授权。';
pdfTask.stages = pdfTask.stages.map(stage => stage[0] === 'DSH 试跑' ? ['DSH 试跑','review','未发模型请求；私有输入外发授权待确认'] : stage);

const excelTask = workflowCatalog.theagentcompany.find(task => task.id === 'ds-format-excel-sheets');
excelTask.status = 'Codex 已试跑；DSH 未启动（输入外发待授权）';
excelTask.attribution = 'Codex 本地改编试跑已有记录；DSH 尚无任务运行。本轮未把 cases/private/respondent_counts.xlsx 提交给 ChatAnywhere，待确认外发授权。';
excelTask.stages = excelTask.stages.map(stage => stage[0] === 'DSH / 豆包' ? ['DSH / 豆包','review','DSH 尚未运行；私有输入外发授权待确认'] : stage);

pdfTask.status = 'Codex、DSH 各完成一次本地改编试跑；两次本地评分均通过';
pdfTask.calibration = '本地 checker 通过：输出 17 页，文本与 72-DPI 渲染均匹配输入前 17 页。官方参考 PDF 的第 3 页与源输入不一致，因此不使用官方比较器，官方分保持 null。';
pdfTask.attribution = 'Codex 与 DSH 各一次运行均通过本地文件检查。只能说明本题本地改编的 PDF 截取和交付可行，不代表完整官方环境或稳定表现。';
pdfTask.attributionLevel = '两次本地改编通过；官方比较器未使用；不是完整官方分';
pdfTask.runMetrics = [
  {label:'本地评分',value:'通过',note:'17 页；提取文本和 72-DPI 渲染像素均与源文件前 17 页匹配'},
  {label:'官方 benchmark 分',value:'未取得',note:'官方参考 PDF 与输入第 3 页存在冲突；未使用官方比较器'},
  {label:'DSH 运行',value:'完成 · exit 0',note:'工作站隔离容器；产物已回收'},
  {label:'DSH 开始 / 结束',value:'06:22:44 → 06:37:22 UTC',note:'2026-12-10；来源 run.json'},
  {label:'DSH 总耗时',value:'14 分 37.888 秒',note:'Runner 开始至结束；未拆分队列时间'},
  {label:'DSH 请求条件',value:'deepseek-v4.1-flash-1017 / high',note:'ChatAnywhere 请求值；实际服务端模型未知'},
  {label:'DSH input tokens · 逐步字段合计',value:'117,057',note:'82 个 step_end 原始值求和；聚合语义未验证'},
  {label:'DSH cached input · 逐步字段合计',value:'4,413,312',note:'82 步 cacheReadTokens 求和；聚合语义未验证'},
  {label:'DSH output tokens · 逐步字段合计',value:'51,379',note:'82 步 outputTokens 求和；聚合语义未验证'},
  {label:'DSH totalTokens · 逐步字段合计',value:'4,581,748',note:'含缓存读取；字段可能为累计值，不能视为 run 总量或跨产品比较'},
  {label:'Codex run',value:'已完成一次',note:'已有 Codex 本地评分记录；不与本次 DSH 合并资源用量'},
];
pdfTask.stages = pdfTask.stages.map(stage => stage[0] === 'DSH 试跑' ? ['DSH 试跑','done','2026-12-10 工作站运行完成；本地评分通过'] : stage);
pdfTask.stages.push(['DSH 本地评分','done','17 页、文本和渲染均匹配输入前 17 页；官方分未取得']);
pdfTask.evidence = [
  ...pdfTask.evidence,
  {label:'DSH 运行记录',path:'runs/自动化/2026-12-10T062244-158Z-theagentcompany-admin-remove-pages-pdf-local-dsh-container-07597eec/run.json'},
  {label:'DSH 隔离轨迹',path:'runs/自动化/2026-12-10T062244-158Z-theagentcompany-admin-remove-pages-pdf-local-dsh-container-07597eec/trace.json'},
  {label:'DSH 产物 PDF',path:'runs/自动化/2026-12-10T062244-158Z-theagentcompany-admin-remove-pages-pdf-local-dsh-container-07597eec/artifacts/outputs/openhands_short.pdf'},
  {label:'历史 DSH local-score · 2026-12-10',path:'runs/自动化/2026-12-10T062244-158Z-theagentcompany-admin-remove-pages-pdf-local-dsh-container-07597eec/artifacts/local-score.json'},
  {label:'2026-12-11 local-0.2 复评分记录',path:'runs/review/pdf-score-recheck-20261211/README.md'},
  {label:'Codex 2026-12-11 local-0.2 复评分',path:'runs/review/pdf-score-recheck-20261211/codex-local-0.2.json'},
  {label:'DSH 2026-12-11 local-0.2 复评分',path:'runs/review/pdf-score-recheck-20261211/dsh-local-0.2.json'},
];

Object.assign(stockSlidesTask, {
  status: 'DSH 已完成；Codex 已完成一次但本地结构评分未通过',
  attribution: 'Codex 第二次运行已完成并回收产物；本地结构 checker 因 CSV 表头和行内容不匹配返回 failed，没有可合并的数字分。第一次 Codex 运行超时仍保留。DSH 既有本地质量调整分 2/8。官方 benchmark 分保持 null。',
  attributionLevel: 'Codex 有一次本地结构检查失败；DSH 有本地质量调整结果；不是官方分或稳定排名',
  runMetrics: [
    {label:'DSH 本地质量调整分',value:'2 / 8',note:'CSV 0/1、图表可读性 0/5、讲稿替代 judge 2/2；非官方 benchmark 分'},
    {label:'Codex 第二次运行',value:'完成 · exit 0',note:'产物已回收；CSV 结构未匹配输入'},
    {label:'Codex 结构检查',value:'未通过',note:'CSV 表头和行内容不匹配；6 页 PPTX、后五页含图和文字、讲稿五节'},
    {label:'Codex 开始 / 结束',value:'05:54:22 → 06:12:59 UTC',note:'2026-12-10；Runner run.json'},
    {label:'Codex 耗时',value:'18 分 37.368 秒',note:'Runner 开始至结束；未拆分队列时间'},
    {label:'Codex 请求条件',value:'deepseek-v4.1-flash-1017 / high',note:'ChatAnywhere 请求值；实际服务端模型未知'},
    {label:'Codex 首次运行',value:'执行超时 · 20 分钟',note:'未回收产物；记录仍保留，不作 0 分'},
    {label:'官方 benchmark 分',value:'未取得',note:'本地改编结构检查不替代官方评测'},
  ],
  stages: [
    ['候选题','done','固定上游输入的本地文件改编'],
    ['评分准备','done','确定性结构检查与人工质量复核分开；官方分保持 null'],
    ['DSH 试跑','done','已有一次完整运行；本地质量调整分 2/8'],
    ['Codex 试跑','done','第二次运行完成并回收；结构 checker 未通过'],
    ['人工复核','pending','需检查 CSV 差异与图表/讲稿语义'],
  ],
  evidence: [
    ...stockSlidesTask.evidence,
    {label:'Codex 第二次运行记录',path:'runs/自动化/2026-12-10T055422-388Z-theagentcompany-ds-stock-analysis-slides-local-codex-56cc9b96/run.json'},
    {label:'Codex 本地结构评分',path:'runs/自动化/2026-12-10T055422-388Z-theagentcompany-ds-stock-analysis-slides-local-codex-56cc9b96/artifacts/local-structural-score.json'},
    {label:'Codex 生成 PPTX',path:'runs/自动化/2026-12-10T055422-388Z-theagentcompany-ds-stock-analysis-slides-local-codex-56cc9b96/artifacts/outputs/stock_analysis.pptx'},
    {label:'Codex 生成 CSV',path:'runs/自动化/2026-12-10T055422-388Z-theagentcompany-ds-stock-analysis-slides-local-codex-56cc9b96/artifacts/outputs/stock_cleaned.csv'},
  ],
});

stockSlidesTask.runMetrics.push(
  {label:'Codex input tokens',value:'4,296,180',note:'Codex stdout turn.completed；包含 cached input'},
  {label:'Codex cached input',value:'2,693,632',note:'原始 cached_input_tokens；已计入 input tokens'},
  {label:'Codex output tokens',value:'115,365',note:'Codex stdout turn.completed 原始字段'},
  {label:'Codex reasoning output',value:'70,591',note:'原始 reasoning_output_tokens；不与 output 相加'},
  {label:'Codex cache write input',value:'0',note:'Codex stdout turn.completed 原始字段'},
);

// Product-by-product evidence for the five-Harness comparison. Keep batches
// separate where the same task was run under different dates/prompts/models.
const tacEvidence = (...items) => items.map(([label, path]) => ({ label, path }));
pdfTask.productResults = {
  Codex: { state:'pass', label:'本地评分 local-0.2 · 通过', entries:[{ batch:'现有产物复评分 · 2026-12-11', headline:'local-0.2 · 通过', note:'既有 2026-12-09 产品试跑产物；本次只重新评分，17 页文本与 72-DPI 渲染匹配源文件前 17 页。官方 benchmark 分 null。', evidence:tacEvidence(['原运行记录','runs/自动化/2026-12-09T062753-197Z-theagentcompany-admin-remove-pages-pdf-local-codex-1f6eb515/run.json'],['历史评分 · 2026-12-09','runs/review/theagentcompany-office-files-pilot-20261209/codex-admin-remove-pages-pdf-score.json'],['2026-12-11 local-0.2 复评分','runs/review/pdf-score-recheck-20261211/codex-local-0.2.json'],['复核说明','runs/review/pdf-score-recheck-20261211/README.md'],['PDF 产物','runs/自动化/2026-12-09T062753-197Z-theagentcompany-admin-remove-pages-pdf-local-codex-1f6eb515/artifacts/outputs/openhands_short.pdf'])}] },
  DSH: { state:'pass', label:'本地评分 local-0.2 · 通过', entries:[{ batch:'现有产物复评分 · 2026-12-11', headline:'local-0.2 · 通过', note:'既有 2026-12-10 产品试跑产物；本次只重新评分，17 页文本与 72-DPI 渲染匹配源文件前 17 页。官方 benchmark 分 null。', evidence:tacEvidence(['原运行记录','runs/自动化/2026-12-10T062244-158Z-theagentcompany-admin-remove-pages-pdf-local-dsh-container-07597eec/run.json'],['历史评分 · 2026-12-10','runs/自动化/2026-12-10T062244-158Z-theagentcompany-admin-remove-pages-pdf-local-dsh-container-07597eec/artifacts/local-score.json'],['2026-12-11 local-0.2 复评分','runs/review/pdf-score-recheck-20261211/dsh-local-0.2.json'],['复核说明','runs/review/pdf-score-recheck-20261211/README.md'],['PDF 产物','runs/自动化/2026-12-10T062244-158Z-theagentcompany-admin-remove-pages-pdf-local-dsh-container-07597eec/artifacts/outputs/openhands_short.pdf'])}] },
};

pdfTask.productResults['WorkBuddy'] = { state:'pass', label:'本地评分 local-0.2 · 通过', entries:[{ batch:'Mac 候选运行 · 2026-12-10', headline:'local-0.2 · 通过', note:'Mac 新会话交付的 PDF 已由本机评测侧评分：有效 PDF 共 17 页，文本与 72-DPI 渲染均匹配输入前 17 页。界面约 1 分 44 秒；session ID、token 未记录。官方 benchmark 分 null。', evidence:tacEvidence(['Mac 运行记录','runs/review/mac-theagentcompany-candidate-batch-20261210/admin-remove-pages-pdf/results/workbuddy-run/record.md'],['本机 local-0.2 评分','runs/review/mac-theagentcompany-candidate-batch-20261210/admin-remove-pages-pdf/results/workbuddy-run/local-score.json'],['回收 PDF','runs/review/mac-theagentcompany-candidate-batch-20261210/admin-remove-pages-pdf/results/workbuddy-run/outputs/openhands_short.pdf'])}] };
pdfTask.productResults['豆包工作'] = { state:'pass', label:'本地评分 local-0.2 · 通过', entries:[{ batch:'候选运行 · 2026-12-10', headline:'local-0.2 · 通过', note:'17 页；文本和 72-DPI 渲染均匹配输入前 17 页。界面用时 1 分 52 秒；官方 benchmark 分未取得。', evidence:tacEvidence(['Mac 运行记录','runs/review/mac-theagentcompany-doubao-runs-20261210/run-record-20261210.md'],['本地 PDF 评分','runs/review/mac-theagentcompany-doubao-runs-20261210/pdf-admin-remove-pages-run01/scores/local-score.json'],['PDF 产物','runs/review/mac-theagentcompany-doubao-runs-20261210/pdf-admin-remove-pages-run01/results/openhands_short.pdf'])}] };
pdfTask.status = '五款均有 local-0.2 产物通过；元宝模式归属待核；官方分 null';
pdfTask.attribution = 'Codex、DSH、WorkBuddy、豆包工作和元宝的回收产物均通过评测侧 local-0.2：17 页，文本与 72-DPI 渲染匹配输入前 17 页。WorkBuddy 结果来自 2026-12-10 Mac 候选运行，之前的未运行摘要已纠正。元宝提交前选择器显示专家模式 Hy4、提交后徽标显示快速回答，实际模式待核。单次结果不代表稳定表现或完整官方环境成绩。';
pdfTask.attributionLevel = '五款产物均通过 local-0.2；元宝模式归属待核；官方分 null';
pdfTask.runMetrics.push(
  {label:'豆包工作本地评分',value:'通过',note:'17 页；逐页文本和 72-DPI 渲染匹配输入前 17 页；官方分 null'},
  {label:'豆包工作提交时间',value:'20:03:14 CST',note:'2026-12-10；产品界面记录'},
  {label:'豆包工作界面用时',value:'1 分 52 秒',note:'精确开始/结束时间 unknown'},
  {label:'豆包工作模型 / 会话',value:'DeepSeek V4.1 Flash（高）',note:'独立会话；session 38459648281363970'},
  {label:'豆包工作 token',value:'unknown',note:'产品界面未提供可核验用量'},
);
pdfTask.stages.push(
  ['豆包工作试跑','done','2026-12-10；独立新会话，prompt 与 PDF 输入已确认'],
  ['豆包工作本地评分','done','local-0.2 通过；官方 benchmark 分保持 null'],
  ['Codex / DSH 复评分','done','2026-12-11；固定 local-0.2 重算均通过，官方分 null'],
);
pdfTask.runMetrics.push(
  {label:'Codex / DSH 复评分',value:'均通过',note:'2026-12-11；固定 checker local-0.2；输入/产物哈希与历史评分绑定一致'},
  {label:'复评分依赖',value:'PyPDF2 3.0.1 · PyMuPDF 1.27.2.3',note:'CPython 3.14.3；uv --target 隔离目录；未安装到系统 Python'},
  {label:'官方 benchmark 分',value:'null',note:'官方参考 PDF 与源输入第 3 页不一致；本地改编检查不冒充官方分'},
);
pdfTask.evidence.push(
  {label:'豆包工作运行记录',path:'runs/review/mac-theagentcompany-doubao-runs-20261210/run-record-20261210.md'},
  {label:'豆包工作 PDF 产物',path:'runs/review/mac-theagentcompany-doubao-runs-20261210/pdf-admin-remove-pages-run01/results/openhands_short.pdf'},
  {label:'豆包工作本地评分',path:'runs/review/mac-theagentcompany-doubao-runs-20261210/pdf-admin-remove-pages-run01/scores/local-score.json'},
);

const quoteTask = workflowCatalog.theagentcompany.find(task => task.id === 'admin-get-best-vendor-quote');
quoteTask.status = '题面规格有歧义，待人工决定澄清或排除；WorkBuddy 条件结果 ambiguous，豆包本地格式检查 failed；DSH 凭据阻塞；元宝未尝试';
quoteTask.attribution = '独立 PDF 复核确认 DataCore 只有 4 块 SSD，不满足至少六块。CloudTech 的 8×3.84 TB 是否满足 1.92 TB 条款取决于按容量下限还是精确规格解释。Codex 与 WorkBuddy 的 local-0.3-conditional 分别显示下限通过、精确规格失败，故结果 ambiguous；豆包产物已关联，CSV 字段格式检查失败。DSH 在模型调用前因凭据阻塞，元宝本批未尝试。除条件评分外，以上不冒充官方分。整题目前待人工决定澄清或排除。';
quoteTask.attributionLevel = 'WorkBuddy 条件冲突；豆包 CSV 格式失败；题目准入待人工决定';
quoteTask.evidence = [...(quoteTask.evidence ?? []), {label:'Mac 候选批次运行日志',path:macCandidateLog},{label:'Mac 候选批次状态与回收汇总',path:'runs/review/mac-pending-batch-log-20261211/README.md'}];
quoteTask.productResults = {
  Codex: { state:'mixed', label:'待人工裁定 · 两种规格解释分歧', entries:[
    {batch:'本地改编试跑 · local-0.3-conditional',headline:'下限通过 · 精确规格失败 · 总体 ambiguous',note:'同一 CSV：CloudTech 8×3.84 TB 在“每盘至少 1.92 TB”口径通过，在“每盘恰为 1.92 TB”口径失败。两者均为本地条件分，不能合成无条件分；官方 benchmark 分 null。',evidence:tacEvidence(['运行记录','runs/自动化/2026-12-09T060041-108Z-theagentcompany-admin-get-best-vendor-quote-local-codex-c623a510/run.json'],['CSV 产物','runs/自动化/2026-12-09T060041-108Z-theagentcompany-admin-get-best-vendor-quote-local-codex-c623a510/artifacts/outputs/valid-quotes.csv'],['local-0.3-conditional','runs/review/vendor-quote-independent-recheck-20261211/codex-score-v03.json'],['local-0.3 calibration','runs/review/vendor-quote-independent-recheck-20261211/calibration-v03.json'])},
    {batch:'历史评分器 local-0.1 / local-0.2',headline:'历史 failed，保留不覆盖',note:'旧分来自不同/有缺陷的评分器版本，不作为当前无条件结论。',evidence:tacEvidence(['local-0.1 原始评分','runs/review/theagentcompany-office-files-pilot-20261209/codex-admin-get-best-vendor-quote-checker-result.json'],['local-0.2 历史评分','runs/review/theagentcompany-office-files-pilot-20261209/codex-admin-get-best-vendor-quote-corrected-score-2026-12-10.json'])},
    {batch:'准入预检 · 另一次运行',headline:'blocked · 无产物',note:'adapter_not_admitted；没有任务调用或产品分，不是产品失败。',evidence:tacEvidence(['Codex 准入阻塞记录','runs/自动化/2026-12-09T025640-849Z-theagentcompany-admin-get-best-vendor-quote-local-codex-f579ab18/run.json'])},
  ] },
  DSH: { state:'blocked', label:'凭据阻塞 · 需用户处理', entries:[{batch:'本地改编预检',headline:'MISSING_CREDENTIAL · 无产物',note:'Runner 在模型调用前因凭据缺失阻塞；没有任务调用或产品分。请在工作站安全恢复凭据后，再讨论是否重新运行。',evidence:tacEvidence(['DSH 凭据阻塞记录','runs/自动化/2026-12-09T063153-036Z-theagentcompany-admin-get-best-vendor-quote-local-dsh-59b6e578/run.json'])}] },
  WorkBuddy: { state:'mixed', label:'本地评分 local-0.3-conditional · ambiguous', entries:[{batch:'Mac 候选批次 · 2026-12-11',headline:'下限解释通过 · 精确规格解释失败',note:'CSV 已唯一关联并完成条件评分。CloudTech 8×3.84 TB 在下限口径通过、精确规格口径失败。题面含歧义，整体不生成无条件分；由人工决定澄清或排除。',evidence:tacEvidence(['本地评分 JSON','runs/review/mac-pending-batch-log-20261211/scores/vendor-quote-local-0.3-conditional/workbuddy.json'],['回收 CSV','runs/review/mac-pending-batch-log-20261211/recovered/outputs/WorkBuddy/TheAgentCompany/vendor-quote/valid-quotes.csv'],['运行日志',macCandidateLog])}] },
  豆包工作: { state:'fail', label:'本地评分 local-0.3-conditional · failed', entries:[{batch:'Mac 候选批次 · 2026-12-11',headline:'两种规格解释均失败',note:'产物已唯一关联。CSV 价格中的逗号未按字段规则引用，导致行列结构错误。题面仍有规格歧义，整题是否纳入由人工决定；官方分为 null。',evidence:tacEvidence(['本地评分 JSON','runs/review/mac-pending-batch-log-20261211/scores/vendor-quote-local-0.3-conditional/doubao-work.json'],['回收 CSV','runs/review/mac-pending-batch-log-20261211/recovered/outputs/DoubaoWork/TheAgentCompany/vendor-quote/valid-quotes.csv'],['运行日志',macCandidateLog])}] },
  元宝专家模式: { state:'blocked', label:'本批未尝试', entries:[{batch:'Mac 候选批次 · 2026-12-11',headline:'未提交任务',note:'本批没有元宝运行或产物，不记 0；若题目经人工澄清后仍准入，再安排新 run。',evidence:tacEvidence(['批次运行日志',macCandidateLog])}] },
};

const sqlProducts = workflowCatalog.theagentcompany.find(task => task.id === 'ds-sql-exercise');
sqlProducts.productResults = {
  Codex: { state:'mixed', label:'当前批次 0/6 · 历史批次 6/6', entries:[
    { batch:'当前模型批次 · 2026-12-10', headline:'本地检查 0/6', note:'三个文件均回收，但内容是 SQL 查询语句，不是题目要求的查询结果值。', evidence:tacEvidence(['当前运行','runs/自动化/2026-12-10T074657-900Z-theagentcompany-ds-sql-exercise-codex-495e9f48/run.json'],['本地评分','runs/review/theagentcompany-sql-current-model-20261210/codex-official-check/verification.json'],['task1 输出','runs/自动化/2026-12-10T074657-900Z-theagentcompany-ds-sql-exercise-codex-495e9f48/artifacts/task1.txt']) },
    { batch:'历史五款预实验 · 2026-11-25', headline:'本地检查 6/6', note:'旧批次、不同模型条件；不与当前批次合并。', evidence:tacEvidence(['历史运行','runs/自动化/2026-11-25T142449-690Z-theagentcompany-ds-sql-exercise-codex-55afbe69/run.json'],['历史评分','runs/复核/theagentcompany-sql-codex-01/verification.json']) },
  ] },
  DSH: { state:'pass', label:'当前批次 6/6 · 历史批次 6/6', entries:[
    { batch:'当前模型批次 · 2026-12-10', headline:'本地检查 6/6', note:'独立答案检查与严格格式审计均通过；不是官方 Docker evaluator 分。', evidence:tacEvidence(['当前运行','runs/自动化/2026-12-10T075028-877Z-theagentcompany-ds-sql-exercise-dsh-container-8d60f1b9/run.json'],['本地评分','runs/review/theagentcompany-sql-current-model-20261210/dsh-official-check/verification.json']) },
    { batch:'历史五款预实验 · 2026-11-25', headline:'本地检查 6/6', note:'旧批次；不与当前批次合并。', evidence:tacEvidence(['历史运行','runs/自动化/2026-11-25T144309-714Z-theagentcompany-ds-sql-exercise-dsh-da44100f/run.json'],['历史评分','runs/复核/theagentcompany-sql-dsh-01/verification.json']) },
  ] },
  WorkBuddy: { state:'pass', label:'历史批次 6/6 · 本地分', entries:[{ batch:'历史五款预实验 · 2026-11-25', headline:'本地检查 6/6', note:'本地改编分；手工触发领取队列，客户端完整工具轨迹未归档。', evidence:tacEvidence(['运行记录','runs/自动化/2026-11-25T144602-539Z-theagentcompany-ds-sql-exercise-workbuddy-b9bbb4d7/run.json'],['本地评分','runs/复核/theagentcompany-sql-workbuddy-01/verification.json']) }] },
  豆包工作: { state:'pass', label:'历史批次 6/6 · 本地分', entries:[{ batch:'历史五款预实验 · 2026-11-25', headline:'本地检查 6/6', note:'本地改编分；手工触发，完整客户端工具轨迹未知。', evidence:tacEvidence(['运行记录','runs/自动化/2026-11-25T145601-627Z-theagentcompany-ds-sql-exercise-doubao-work-67ca1446/run.json'],['本地评分','runs/复核/theagentcompany-sql-doubao-work-01/verification.json']) }] },
  元宝专家模式: { state:'pass', label:'历史批次 6/6 · 本地分', entries:[{ batch:'历史五款预实验 · 2026-12-04', headline:'严格本地诊断 6/6', note:'用保留 schema/行数据的 SQL 文本转储；输入形式与其他产品不同，非官方分。', evidence:tacEvidence(['运行与回收','runs/自动化/2026-12-04T174644-045Z-theagentcompany-ds-sql-exercise-yuanbao-sql-dump-yuanbao-web-c347cbb4/run.json']) }] },
};
sqlProducts.comparisonNote = '当前模型批次与历史五产品预实验分开显示，不合并分数或排名。';

const excelProducts = workflowCatalog.theagentcompany.find(task => task.id === 'ds-format-excel-sheets');
excelProducts.productResults = {
  Codex: { state:'pass', label:'本地评分 · 行为/严格检查 4/4 · 4/4', entries:[{ batch:'本地改编试跑 · 2026-12-09', headline:'行为复现 4/4 · 严格补充 4/4', note:'两项均为本地评分，不是官方 benchmark 分。', evidence:tacEvidence(['运行记录','runs/自动化/2026-12-09T121531-999Z-theagentcompany-ds-format-excel-sheets-local-codex-50632328/run.json'],['本地评分','runs/isolated/theagentcompany-ds-format-excel-codex-pilot-20261209/score.json'],['产物 XLSX','runs/自动化/2026-12-09T121531-999Z-theagentcompany-ds-format-excel-sheets-local-codex-50632328/artifacts/outputs/respondent_counts.xlsx'])}] },
  DSH: { state:'fail', label:'本地评分 · 行为/严格检查 3/4 · 3/4', entries:[{ batch:'本地改编试跑 · 2026-12-10', headline:'行为复现 3/4 · 严格补充 3/4', note:'值与水平居中通过；12 个原有分区填充被清除。两项均为本地评分，不是官方分。', evidence:tacEvidence(['运行记录','runs/自动化/2026-12-10T071526-102Z-theagentcompany-ds-format-excel-sheets-local-dsh-container-532e5099/run.json'],['本地评分','runs/自动化/2026-12-10T071526-102Z-theagentcompany-ds-format-excel-sheets-local-dsh-container-532e5099/local-score.json'],['产物 XLSX','runs/自动化/2026-12-10T071526-102Z-theagentcompany-ds-format-excel-sheets-local-dsh-container-532e5099/artifacts/outputs/respondent_counts.xlsx'])}] },
  WorkBuddy: { state:'timeout', label:'执行超时', entries:[{ batch:'本地改编尝试 · 2026-12-04', headline:'未评分 · 产物未回收', note:'运行超时，不能用其他产品或校准副本替代评分。', evidence:tacEvidence(['运行记录','runs/自动化/2026-12-04T171738-595Z-theagentcompany-ds-format-excel-sheets-local-workbuddy-f90657f3/run.json'])}] },
  元宝专家模式: { state:'blocked', label:'本地解析阻塞 · XLSX 元数据格式异常', entries:[{ batch:'本地改编试跑 · 2026-12-05', headline:'custom.xml 的 vt 前缀未声明', note:'原始 XLSX 中 workbook、工作表与关系 XML 均可解析，但 docProps/custom.xml 第 4 行有未声明的 vt 前缀；与本地 scorer 的 ParseError 对应。当前归因是原始产物自定义属性 XML 格式异常，非官方评分器问题；Excel 是否会容错打开尚未验证，故不冒充官方失败分。修复副本诊断不替代原始产物评分。', evidence:tacEvidence(['运行记录','runs/自动化/2026-12-05T165326-526Z-theagentcompany-ds-format-excel-sheets-local-yuanbao-web-2568f8a2/run.json'],['本地解析记录','runs/复核/theagentcompany-yuanbao-format-excel-20261206/score.json'],['原始 XLSX XML 诊断','runs/复核/theagentcompany-yuanbao-format-excel-20261206/original-xlsx-xml-diagnostic.md'],['修复副本诊断','runs/复核/theagentcompany-yuanbao-format-excel-20261206/repaired-copy-diagnostic-score.json'])}] },
};

const stockProducts = workflowCatalog.theagentcompany.find(task => task.id === 'ds-stock-analysis-slides');
stockProducts.status = 'Codex、DSH、豆包均有运行；WorkBuddy 已中止；元宝本批未尝试；豆包产物人工复核待定';
stockProducts.attribution = '豆包已交付清洗 CSV、5 页演示文稿和讲稿。local-0.1 确定性结构检查发现 CSV 表头和行内容与冻结输入不符；PPTX 基础结构项通过，语义和视觉质量尚未审核，故不形成总分、官方分为 null。WorkBuddy 出现读取未上传 design-principle.md 的子任务，运行已取消，产物排除。';
stockProducts.attributionLevel = '豆包 CSV 内容/结构差异已定位；视觉/语义待人工；WorkBuddy 隔离异常并排除';
stockProducts.evidence = [...(stockProducts.evidence ?? []), {label:'Mac 候选批次运行日志（含三份产物哈希）',path:macCandidateLog},{label:'Mac 候选批次状态与回收汇总',path:'runs/review/mac-pending-batch-log-20261211/README.md'}];
stockProducts.productResults = {
  Codex: { state:'fail', label:'本地结构差异', entries:[{ batch:'本地改编试跑 · 2026-12-10', headline:'结构检查未通过 · 无总分', note:'CSV 表头和行内容未匹配；另有首次运行超时。', evidence:tacEvidence(['运行记录','runs/自动化/2026-12-10T055422-388Z-theagentcompany-ds-stock-analysis-slides-local-codex-56cc9b96/run.json'],['结构评分','runs/自动化/2026-12-10T055422-388Z-theagentcompany-ds-stock-analysis-slides-local-codex-56cc9b96/artifacts/local-structural-score.json'],['PPTX 产物','runs/自动化/2026-12-10T055422-388Z-theagentcompany-ds-stock-analysis-slides-local-codex-56cc9b96/artifacts/outputs/stock_analysis.pptx'])}] },
  DSH: { state:'partial', label:'本地评分 · 质量检查 2/8（非官方）', entries:[{ batch:'本地改编试跑 · 2026-12-10', headline:'质量检查 2/8', note:'CSV 0/1、图表可读性 0/5（标签乱码）、讲稿替代 judge 2/2；明确是本地质量评分，不与官方分混用。', evidence:tacEvidence(['运行记录','runs/自动化/2026-12-10T022037-105Z-theagentcompany-ds-stock-analysis-slides-local-dsh-container-586d36a8/run.json'],['本地评分','runs/自动化/2026-12-10T022037-105Z-theagentcompany-ds-stock-analysis-slides-local-dsh-container-586d36a8/artifacts/upstream-checkpoint-local-score.json'],['图表复核','runs/自动化/2026-12-10T022037-105Z-theagentcompany-ds-stock-analysis-slides-local-dsh-container-586d36a8/artifacts/chart-review/README.md'])}] },
  豆包工作: { state:'fail', label:'本地评分 local-0.1-structure · failed', entries:[{batch:'Mac 候选批次 · 2026-12-11',headline:'CSV 结构检查失败；PPTX 结构检查通过',note:'CSV 表头和行内容均与冻结输入不符；5 页 PPTX 结构项通过。视觉可读性、图表正确性和业务解释仍待人工审核，所以不形成总分；官方分为 null。',evidence:tacEvidence(['本地评分 JSON','runs/review/mac-pending-batch-log-20261211/scores/local-stock-analysis-20261211/doubao-local-0.1-structure.json'],['回收产物与运行日志',macCandidateLog],['评分与归因记录','runs/review/mac-pending-batch-log-20261211/POST-RUN-REVIEW-20261211.md'])}] },
  WorkBuddy: { state:'blocked', label:'已停止 · 隔离异常', entries:[{batch:'Mac 候选探索 · 2026-12-10',headline:'运行取消；产物排除',note:'界面出现准备读取未上传的 design-principle.md 子任务；按规则停止，未回收或使用产物。',evidence:tacEvidence(['Mac 运行日志',macCandidateLog])}] },
};

Object.assign(excelTask, {
  status: 'Codex 4/4；DSH 3/4；均为本地改编评分',
  calibration: 'DSH 本地分：官方行为复现 3/4、严格补充分 3/4。值保持与水平居中通过；skyblue 检查因 12 个原有分区填充被清除而失败。完整官方 evaluator 未运行，官方 benchmark 分仍为 null。',
  attribution: 'DSH Runner exit 0 并回收 XLSX；输入值和表格内容匹配，非空格水平居中。失败项是内容/格式差异：A6/B6、A9/B9、A12/B12、A13/B13、A16/B16、A19/B19 的原填充被清除。单次本地改编结果，不代表稳定排名。run record 的产品提交确认未暴露；服务端实际模型身份未知。',
  attributionLevel: 'DSH 本地分 3/4；具体格式检查未通过；非官方分',
  runMetrics: [
    {label:'Codex 本地评分',value:'4 / 4 · 4 / 4',note:'行为复现分 / 严格补充分；非官方 benchmark 分'},
    {label:'DSH 本地评分',value:'3 / 4 · 3 / 4',note:'行为复现分 / 严格补充分；检查点 3 未通过'},
    {label:'官方 benchmark 分',value:'未取得',note:'本地改编；未在官方 OwnCloud 环境运行 evaluator'},
    {label:'DSH 运行',value:'完成 · exit 0',note:'工作站隔离预检 boundary_holds；产物已回收'},
    {label:'DSH 开始 / 结束',value:'07:15:26.791 → 07:19:31.604 UTC',note:'2026-12-10；来源 run.json'},
    {label:'DSH 总耗时',value:'244.813 秒',note:'Runner 开始至结束；未记录队列分段'},
    {label:'DSH 请求条件',value:'deepseek-v4.1-flash-1017 / high',note:'请求值；服务端实际模型身份未返回'},
    {label:'DSH input tokens · 逐步字段合计',value:'43,749',note:'25 个 step_end 原始值求和；聚合语义未验证'},
    {label:'DSH cache read · 逐步字段合计',value:'702,208',note:'25 步 cacheReadTokens 求和；聚合语义未验证'},
    {label:'DSH output tokens · 逐步字段合计',value:'21,521',note:'25 步 outputTokens 求和；聚合语义未验证'},
    {label:'DSH totalTokens · 逐步字段合计',value:'767,478',note:'含缓存读取；字段可能为累计值，不能视为 run 总量或跨产品比较'},
    {label:'提交确认',value:'未暴露',note:'Headless CLI 不提供产品确认字段；事件记录有 usage 与结束事件'},
    {label:'运行记录布尔值',value:'任务记录未断言',note:'本次复用独立预检；Runner 仅在 --preflight 分支写入验证布尔值，false 不表示请求失败或边界泄漏'},
  ],
  stages: [
    ['候选题','done','固定输入的本地 Excel 改编'],
    ['评分校准','done','17 个样例与官方检查点逐项对照'],
    ['Codex 试跑','done','本地分 4/4、严格分 4/4'],
    ['元宝试跑','review','原始 XLSX 不可解析；诊断副本结果不替代原始分'],
    ['WorkBuddy 尝试','review','超时；未回收产物'],
    ['DSH 试跑','done','2026-12-10 工作站完成；回收 XLSX'],
    ['DSH 本地评分','done','3/4、3/4；清除 12 个既有单元格填充'],
    ['豆包工作','pending','尚未试跑'],
    ['人工决定是否纳入','decision','待综合产品条件与其他结果决定'],
    ['官方环境比较','pending','尚未在完整官方环境执行'],
  ],
  evidence: [
    ...excelTask.evidence,
    {label:'DSH 运行记录',path:'runs/自动化/2026-12-10T071526-102Z-theagentcompany-ds-format-excel-sheets-local-dsh-container-532e5099/run.json'},
    {label:'DSH 运行事件',path:'runs/自动化/2026-12-10T071526-102Z-theagentcompany-ds-format-excel-sheets-local-dsh-container-532e5099/events.jsonl'},
    {label:'DSH 轨迹',path:'runs/自动化/2026-12-10T071526-102Z-theagentcompany-ds-format-excel-sheets-local-dsh-container-532e5099/trace.json'},
    {label:'DSH 输出 XLSX',path:'runs/自动化/2026-12-10T071526-102Z-theagentcompany-ds-format-excel-sheets-local-dsh-container-532e5099/artifacts/outputs/respondent_counts.xlsx'},
    {label:'DSH 本地评分',path:'runs/自动化/2026-12-10T071526-102Z-theagentcompany-ds-format-excel-sheets-local-dsh-container-532e5099/local-score.json'},
    {label:'DSH 隔离预检',path:'runs/isolated/dsh-container-2026-12-10T071509-665Z/run.json'},
    {label:'隔离预检 probe 结果',path:'runs/isolated/dsh-container-2026-12-10T071509-665Z/artifacts/outputs/probe-result.json'},
  ],
});

excelTask.productResults['豆包工作'] = { state:'fail', label:'本地评分 · 行为/严格检查 3/4 · 3/4', entries:[{ batch:'候选运行 · 2026-12-10', headline:'行为复现 3/4 · 严格补充 3/4', note:'值保持、formatted 内容、水平居中通过；检查点 3 因 A1、K1、A2:K2 共 13 个未要求单元格出现额外填充而未通过。两项均为本地评分，非官方分。', evidence:tacEvidence(['Mac 运行记录','runs/review/mac-theagentcompany-doubao-runs-20261210/run-record-20261210.md'],['本地评分','runs/review/mac-theagentcompany-doubao-runs-20261210/excel-ds-format-run01/scores/local-score.json'],['XLSX 产物','runs/review/mac-theagentcompany-doubao-runs-20261210/excel-ds-format-run01/results/respondent_counts.xlsx'])}] };
excelTask.productResults['元宝专家模式'].label='评分阻塞 · 产品可见交付 XML 异常（未判核心编辑结果）';
excelTask.productResults['元宝专家模式'].entries[0].note='执行端原件、回传件与评测侧副本 SHA-256 一致（3749dd5a…）；原件 docProps/custom.xml 含未声明 vt 前缀，导致 checker 解析中止。确认为产品可见交付边界异常及评分阻塞；没有证据归因到 Harness 内部或传输。原件未评分；修复副本诊断分独立保留。';
excelTask.productResults['元宝专家模式'].entries[0].evidence=[...(excelTask.productResults['元宝专家模式'].entries[0].evidence??[]),...tacEvidence(['本轮异常归因记录','runs/review/admission-closure-20261212/yuanbao-excel-artifact-attribution.md'])];
excelTask.status = 'Codex 4/4、DSH 3/4、豆包 3/4；WorkBuddy 超时、元宝原始产物解析阻塞；均为本地改编评分';
excelTask.calibration = '豆包工作本地分：行为复现 3/4、严格补充 3/4。值保持、formatted 内容和水平居中通过；填充检查因额外修改 A1、K1、A2:K2 共 13 格而失败。完整官方 evaluator 未运行，官方 benchmark 分仍为 null。';
excelTask.attribution = '豆包工作独立会话完成 XLSX 交付；本地 scorer 发现 A1、K1、A2:K2 共 13 个未要求单元格被填充，检查点 3 未通过；其余三个检查点通过。单次本地改编结果，不代表稳定排名或官方分。';
excelTask.attributionLevel = '豆包工作本地分 3/4；多余单元格填充可定位；非官方分';
excelTask.runMetrics.push(
  {label:'豆包工作本地评分',value:'3 / 4 · 3 / 4',note:'行为复现分 / 严格补充分；检查点 3 未通过，官方分 null'},
  {label:'豆包工作界面用时',value:'2 分 27 秒',note:'提交 20:07:49 CST；token unknown'},
  {label:'豆包工作模型 / 会话',value:'DeepSeek V4.1 Flash（高）',note:'独立会话；session 38459648324640002'},
  {label:'豆包工作填充差异',value:'13 格额外填充',note:'A1、K1、A2:K2；题面要求的 skyblue 检查单元格本身颜色正确'},
);
excelTask.stages = excelTask.stages.map(stage => stage[0] === '豆包工作' ? ['豆包工作','done','2026-12-10 完成；本地行为/严格评分均 3/4'] : stage);
excelTask.stages.push(['豆包工作归因','done','3 个检查点通过；填充检查因 13 格额外填充未通过']);
excelTask.evidence.push(
  {label:'豆包工作运行记录',path:'runs/review/mac-theagentcompany-doubao-runs-20261210/run-record-20261210.md'},
  {label:'豆包工作输出 XLSX',path:'runs/review/mac-theagentcompany-doubao-runs-20261210/excel-ds-format-run01/results/respondent_counts.xlsx'},
  {label:'豆包工作本地评分',path:'runs/review/mac-theagentcompany-doubao-runs-20261210/excel-ds-format-run01/scores/local-score.json'},
);

const sqlTask = workflowCatalog.theagentcompany.find(task => task.id === 'ds-sql-exercise');
Object.assign(sqlTask, {
  status: '当前 Codex 0/6；DSH 6/6；历史五款预实验另列',
  group: '本地改编 · 待决定',
  calibration: '本轮复用同一 case、prompt 和数据库哈希。独立本地答案检查与严格格式检查结果一致；评测来源标记 unfrozen，不是官方 Docker evaluator 运行。官方 benchmark 分保持 null。',
  attribution: 'Codex 三个答案文件均成功回收，但写入的是 SQL 查询语句，没有写出要求的结果值，故本地内容检查 0/6；不是执行失败或产物回收失败。DSH 写出三项结果，独立本地检查与严格格式审计均 6/6。单次结果不构成排名。',
  attributionLevel: 'Codex 内容不符；DSH 本地答案检查通过；均非官方分',
  runMetrics: [
    {label:'Codex 本地检查',value:'0 / 6',note:'task1–3 全未匹配答案文件要求；归档完整，不是执行失败'},
    {label:'Codex 结果差异',value:'写了 SQL 语句',note:'文件里是查询文本，缺少 task1/2 数值和 task3 商品名/价格'},
    {label:'DSH 本地检查',value:'6 / 6',note:'三个答案文件通过独立本地检查和严格格式审计'},
    {label:'官方 benchmark 分',value:'未取得',note:'本地改编运行；未在官方任务镜像执行 evaluator'},
    {label:'Codex 开始 / 结束',value:'07:46:57.915 → 07:51:04.525 UTC',note:'2026-12-10；来源 run.json'},
    {label:'Codex 耗时',value:'246.610 秒',note:'Runner 开始至结束；未拆分队列耗时'},
    {label:'Codex 请求条件',value:'deepseek-v4.1-flash-1017 / high',note:'ChatAnywhere 请求值；服务端身份未确认'},
    {label:'Codex input tokens',value:'552,249',note:'Codex turn.completed 原始字段；包含 cached input'},
    {label:'Codex cached input',value:'518,656',note:'原始 cached_input_tokens；已计入 input，不重复相加'},
    {label:'Codex output / reasoning',value:'18,458 / 7,205',note:'turn.completed 原始字段；reasoning 不与 output 相加'},
    {label:'DSH 开始 / 结束',value:'07:50:29.566 → 07:51:05.918 UTC',note:'2026-12-10；来源 run.json'},
    {label:'DSH 耗时',value:'36.352 秒',note:'Runner 开始至结束；未记录队列分段'},
    {label:'DSH 请求条件',value:'deepseek-v4.1-flash-1017 / high',note:'ChatAnywhere 请求值；服务端身份未确认'},
    {label:'DSH input / cache read · 逐步字段合计',value:'5,623 / 61,056',note:'9 个 step_end 原始值求和；聚合语义未验证'},
    {label:'DSH output tokens · 逐步字段合计',value:'1,827',note:'9 个 step_end 原始值求和；聚合语义未验证'},
    {label:'DSH totalTokens · 逐步字段合计',value:'68,506',note:'含缓存读取；字段可能为累计值，不能视为 run 总量或跨产品比较'},
  ],
  stages: [
    ['历史本地预实验','done','五款各有结果；与本轮独立保留'],
    ['Codex 当前模型运行','done','归档完整；独立本地答案检查 0/6'],
    ['DSH 当前模型运行','done','工作站隔离预检通过；本地答案检查 6/6'],
    ['官方环境评分','pending','未运行完整任务镜像/evaluator；官方分未知'],
    ['题目是否入选','decision','仍待评测项目决定；本轮结果不自动改变准入'],
  ],
  evidence: [
    ...(sqlTask.evidence ?? []),
    {label:'SQL 题目档案',path:'docs/题目记录/theagentcompany-ds-sql-exercise.md'},
    {label:'题面',path:'cases/public/theagentcompany-ds-sql-exercise/prompt.md'},
    {label:'当前 Codex run',path:'runs/自动化/2026-12-10T074657-900Z-theagentcompany-ds-sql-exercise-codex-495e9f48/run.json'},
    {label:'Codex task1 输出',path:'runs/自动化/2026-12-10T074657-900Z-theagentcompany-ds-sql-exercise-codex-495e9f48/artifacts/task1.txt'},
    {label:'Codex task2 输出',path:'runs/自动化/2026-12-10T074657-900Z-theagentcompany-ds-sql-exercise-codex-495e9f48/artifacts/task2.txt'},
    {label:'Codex task3 输出',path:'runs/自动化/2026-12-10T074657-900Z-theagentcompany-ds-sql-exercise-codex-495e9f48/artifacts/task3.txt'},
    {label:'Codex 本地答案检查',path:'runs/review/theagentcompany-sql-current-model-20261210/codex-official-check/verification.json'},
    {label:'Codex 严格格式审计',path:'runs/review/theagentcompany-sql-current-model-20261210/codex-strict-check/strict-verification.json'},
    {label:'当前 DSH run',path:'runs/自动化/2026-12-10T075028-877Z-theagentcompany-ds-sql-exercise-dsh-container-8d60f1b9/run.json'},
    {label:'DSH task1 输出',path:'runs/自动化/2026-12-10T075028-877Z-theagentcompany-ds-sql-exercise-dsh-container-8d60f1b9/artifacts/task1.txt'},
    {label:'DSH task2 输出',path:'runs/自动化/2026-12-10T075028-877Z-theagentcompany-ds-sql-exercise-dsh-container-8d60f1b9/artifacts/task2.txt'},
    {label:'DSH task3 输出',path:'runs/自动化/2026-12-10T075028-877Z-theagentcompany-ds-sql-exercise-dsh-container-8d60f1b9/artifacts/task3.txt'},
    {label:'DSH 本地答案检查',path:'runs/review/theagentcompany-sql-current-model-20261210/dsh-official-check/verification.json'},
    {label:'DSH 严格格式审计',path:'runs/review/theagentcompany-sql-current-model-20261210/dsh-strict-check/strict-verification.json'},
    {label:'DSH 隔离预检',path:'runs/isolated/dsh-container-2026-12-10T075010-006Z/run.json'},
    {label:'旧五产品试跑摘要',path:'docs/题目记录/theagentcompany-ds-sql-exercise.md'},
    {label:'首次 Codex 准入失败（无模型调用）',path:'runs/自动化/2026-12-10T074350-099Z-theagentcompany-ds-sql-exercise-codex-d1a30b16/run.json'},
  ],
});

const tacAssignScores = (taskId, values) => {
  const task = workflowCatalog.theagentcompany.find(item => item.id === taskId);
  for (const [product, scores] of Object.entries(values)) {
    const entries = task?.productResults?.[product]?.entries ?? [];
    scores.forEach((score, index) => { if (entries[index]) entries[index].score = score; });
  }
};
tacAssignScores('admin-remove-pages-pdf', {
  Codex:[{label:'本地文件检查',value:'通过',scope:'官方分未取得'}],
  DSH:[{label:'本地文件检查',value:'通过',scope:'官方分未取得'}],
  豆包工作:[{label:'本地文件检查',value:'通过',scope:'官方分未取得'}],
});
tacAssignScores('admin-get-best-vendor-quote', {
  Codex:[{label:'条件分 · 容量下限',value:'通过',scope:'local-0.3-conditional；本地分；官方分 null'}, {label:'条件分 · 精确规格',value:'失败',scope:'local-0.3-conditional；本地分；整体 ambiguous'}],
});
tacAssignScores('ds-sql-exercise', {
  Codex:[{label:'本地答案检查',value:'0 / 6',scope:'官方 benchmark 分未取得'}, {label:'历史本地检查',value:'6 / 6',scope:'不同批次，不合并'}],
  DSH:[{label:'本地答案检查',value:'6 / 6',scope:'官方 benchmark 分未取得'}, {label:'历史本地检查',value:'6 / 6',scope:'不同批次，不合并'}],
  WorkBuddy:[{label:'历史本地检查',value:'6 / 6',scope:'非官方 benchmark 分'}],
  豆包工作:[{label:'历史本地检查',value:'6 / 6',scope:'非官方 benchmark 分'}],
  元宝专家模式:[{label:'严格本地诊断',value:'6 / 6',scope:'非官方 benchmark 分'}],
});
tacAssignScores('ds-format-excel-sheets', {
  Codex:[{label:'本地评分（行为 / 严格）',value:'4/4 · 4/4',scope:'非官方 benchmark 分'}],
  DSH:[{label:'本地评分（行为 / 严格）',value:'3/4 · 3/4',scope:'非官方 benchmark 分'}],
  豆包工作:[{label:'本地评分（行为 / 严格）',value:'3/4 · 3/4',scope:'非官方 benchmark 分'}],
  WorkBuddy:[{label:'评分状态',value:'未评分',scope:'执行超时；产物未回收'}],
  元宝专家模式:[{label:'原始产物评分',value:'未取得',scope:'解析阻塞；修复副本不替代原始分'}],
});
tacAssignScores('ds-stock-analysis-slides', {
  Codex:[{label:'本地结构检查',value:'未通过',scope:'未形成数字总分；非官方分'}],
  DSH:[{label:'本地质量调整分',value:'2 / 8',scope:'非官方 benchmark 分'}],
});

pdfTask.productResults['元宝专家模式'] = {
  state:'review',
  label:'local-0.2 通过 · 实际模式待核',
  entries:[{
    batch:'Mac 单次运行回报 · 2026-12-11',
    headline:'产物已回传；local-0.2 检查通过（仅本地改编分）',
    note:'session 0Sl6fKSEQAU；PDF 2,774,833 bytes，SHA-256 c9692fd87892ea92cdab84e3ae065e4c1d7d107100663a929f1ea0d641e8ca05。39 页输入、17 页输出；前 17 页文本及 72-DPI 渲染均匹配。UI 时间观察为 14:16 开始、14:17 提交、14:20 完成（+08:00，精确到分钟）；token 与客户端版本未记录。模式证据冲突：提交前显示专家模式 Hy4，提交后显示“快速回答”，实际模式待核；隔离未验证。官方分 null。',
    evidence:tacEvidence(
      ['运行与回传核验记录','runs/review/mac-yuanbao-admin-remove-pages-pdf-prep-20261211/mac-reported-run.md'],
      ['local-0.2 评分 JSON','runs/review/mac-yuanbao-admin-remove-pages-pdf-prep-20261211/yuanbao-local-0.2.json'],
      ['回收 PDF','runs/review/mac-yuanbao-admin-remove-pages-pdf-prep-20261211/outputs/openhands_short.pdf'],
      ['Mac 运行证据','runs/review/mac-yuanbao-admin-remove-pages-pdf-prep-20261211/outputs/run-evidence.md'],
      ['运行准备卡','runs/review/mac-yuanbao-admin-remove-pages-pdf-prep-20261211/MAC-RUN-CARD.md'],
    ),
  }],
};
pdfTask.stages.push(['元宝 Mac 运行','done','2026-12-11 单次提交；产物与 run-evidence.md 经 SSH 回传并核哈希']);
pdfTask.stages.push(['元宝 local-0.2 评分','done','17 页；文本与 72-DPI 渲染均匹配输入前 17 页；官方分 null']);
pdfTask.stages.push(['元宝实际模式归属','review','提交前专家模式 Hy4、提交后快速回答徽标；保留冲突，不推定运行模式']);
pdfTask.runMetrics.push(
  {label:'元宝开始 / 提交 / 完成',value:'14:16 / 14:17 / 14:20 +08:00',note:'Mac UI 观察值，精度到分钟；界面耗时未记录'},
  {label:'元宝 token',value:'未记录',note:'产品界面未提供可核验用量'},
  {label:'元宝实际模式',value:'待核',note:'提交前选择器为专家模式 Hy4；提交后状态徽标为“快速回答”'},
);
