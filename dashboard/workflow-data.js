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
      note: 'Three synthetic-local tasks have calibrated scorers and Codex candidate pilots (SQLite 12/12, meeting spreadsheet 2/2, feedback 4/4). DSH has completed all three candidate pilots with matching local scores (12/12, 2/2, 4/4); per-task API requests are not separately instrumented, while each preflight request succeeded. These are local adaptation scores, not official results. Mac GUI runs remain pending.',
    },
  ],
  tags: {
    files: '文件读写', steps: '多步骤执行', tools: '工具调用', recovery: '错误恢复', verify: '结果核验', deliver: '产物交付', spreadsheet: '表格处理', service: '服务交互', database: '数据库', communication: '沟通协作', documents: '文档生成',
  },
  spreadsheetbench: {
    '493-18': { tags: ['spreadsheet','files','steps','verify','deliver'], calibration: '保留行整体上移与评分区域存在题面解释空间；历史原始评分已保留，不能据此宣称评分已完全校准。', attribution: 'Codex tc1/tc2 与 WorkBuddy tc1 在产物单元格差异上失败；可定位到产物结果，现有可见记录不足以断定具体内部执行环节。豆包 tc3 官方原始通过、报告计 0，读取旧结果摘要。', attributionLevel: '题目/评分问题 + 只能定位到产物差异', evidence: '评分 JSON、运行事件与报告调整记录见各产品详情。' },
    '115-31': { tags: ['spreadsheet','files','steps','verify','deliver'], calibration: '已有官方单例比较器试跑；未作为五款正式成绩。', attribution: '三例 Codex 试跑均通过官方单例检查。试跑条件使用 ChatAnywhere，模型服务端身份未知；不据此推断产品间 Harness 差异。', attributionLevel: '证据有限，不能归因内部实现', evidence: '链接到现有 Codex 单例评分和隔离试跑记录。' },
    '160-6': { tags: ['spreadsheet','files','steps','recovery','verify','deliver'], calibration: '已有 Codex 单例试跑；评分通过与自动回收状态分别记录。', attribution: 'tc2/tc3 官方单例通过但 Runner 未自动回收产物，属于交付链路异常；不等于任务答案失败。', attributionLevel: '可定位到交付环节', evidence: '运行记录、score JSON 与未回收说明见各实例。' },
    '269-43': { tags: ['spreadsheet','files','steps','verify','deliver'], calibration: '五款各 tc1–tc3 共 15 例均有候选单例通过（benchmark_score=null）：Codex/DSH/豆包为既有候选批次，WorkBuddy 三例按 Mac 批次回传产物评分，元宝三例按 12-11 回传评分。题面存在 616B / 621B(BOM) / 854B(中文改写并写入答案区) 三种字节版本未冻结，因此不形成正式任务级分或准入结论。', attribution: '产物哈希与评分记录对应，逐格比较无差异，单例通过数值可信；但题面刺激不一致、WorkBuddy 无 run ID 且三例 UI 时间重叠、元宝模式与诚信未验证，且五款在该题 15/15 无区分度，不能据此比较产品能力或推断 Harness 内部实现。', attributionLevel: '五款候选单例全通过；题面未冻结，不可作能力归因', evidence: 'runs/review/spreadsheetbench-269-43-283-7-admission-audit-20261213/README.md' },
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
      attribution:'Codex、DSH、WorkBuddy、豆包工作和元宝均有本地改编产物；local-0.2 检查通过。元宝提交前后模式证据冲突，实际模式待核。所有结果只说明本次文件操作与交付，不代表完整官方环境或稳定表现。',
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
      attribution:'Codex 与 WorkBuddy local-0.3 条件结果随 SSD 规格解释而变，均为 ambiguous；豆包 CSV 本地格式检查失败。DSH 凭据阻塞、元宝未尝试均无产品分。所有结果均为本地改编，官方 benchmark 分为 null。',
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
    { id:'ds-find-meeting-spreadsheet', title:'从云盘查找会议表格', group:'Codex and DSH synthetic pilots complete; Mac GUI pending', tags:['files','tools','service','verify','deliver'], status:'Codex and DSH synthetic-local-0.1.0 candidate pilots both scored 2/2; not official results. Mac GUI not run.', purpose:'评测侧生成纯合成文件集，模拟云盘目录检索、选表和表格问答；不是 OwnCloud 服务运行，也不代表官方 TheAgentCompany 任务。', calibration:'评测侧本地 scorer 0.1.0 五项正反例校准通过；答案、scorer 和产物不在产品输入目录。', attribution:'Codex run 2026-12-12T144542-947Z and DSH run 2026-12-12T165617-280Z both scored 2/2. Each returned the fixed Seed Area Estimates workbook and correct synthetic share link. DSH preflight API request succeeded; actual task API request is not separately instrumented. Requested DeepSeek V4.1 Flash 1017/high; server identity unknown. Local synthetic runs do not establish OwnCloud service capability.', attributionLevel:'Codex and DSH local candidate scores; DSH request telemetry incomplete; not official score', casePreparation:{packageStatus:'admitted',scope:'synthetic-local-0.1.0 only; not official task admission',runtimeBlocker:'Codex and DSH pilots completed. Mac GUI run remains pending because GUI product access boundary is unverified; official OwnCloud service remains unadmitted.'}, stages:[['Candidate','done','synthetic-local-0.1.0'],['Scorer calibration','done','scorer 0.1.0 calibrated'],['Codex pilot','done','run 2026-12-12T144542-947Z; 2/2'],['Artifact recovery and score','done','Seed Area Estimates.xlsx and link.txt hash-verified and scored'],['DSH SQLite and spreadsheet pilots','done','12/12 and 2/2'],['DSH feedback pilot','done','4/4'],['Mac GUI','pending','GUI product boundary and run not verified']], source:'docs/2026-12-04-TheAgentCompany全题适配初查.md', evidence:[{label:'合成题包说明',path:'cases/public/theagentcompany-ds-find-meeting-spreadsheet-local/README.md'},{label:'题包 manifest 与哈希',path:'cases/public/theagentcompany-ds-find-meeting-spreadsheet-local/manifest.json'},{label:'评测侧 scorer',path:'runs/review/admission-closure-20261212/eval-side/ds-find-meeting-spreadsheet/scorer.py'},{label:'正反例校准结果',path:'runs/review/admission-closure-20261212/eval-side/ds-find-meeting-spreadsheet/calibration-results.json'},{label:'输入哈希清单',path:'cases/public/theagentcompany-ds-find-meeting-spreadsheet-local/SHA256SUMS.txt'},{label:'准入准备队列',path:'runs/review/admission-closure-20261212/preparation-queue.json'},{label:'Package-level empty allowlist (not the active Codex pilot)',path:'runs/review/admission-closure-20261212/run-allowlist.json'},{label:'Codex pilot results',path:'runs/review/theagentcompany-synthetic-codex-pilot-20261212/FINAL-RESULTS.md'},{label:'Frozen pilot allowlist',path:'runs/review/theagentcompany-synthetic-codex-pilot-20261212/pilot-allowlist-v2.json'},{label:'Run record',path:'runs/review/theagentcompany-synthetic-codex-pilot-20261212/results/ds-find-meeting-spreadsheet/2026-12-12T144542-947Z-theagentcompany-ds-find-meeting-spreadsheet-synthetic-local-0.1.0-codex-container-8e7b9bac/run-record.md'},{label:'Local candidate score',path:'runs/review/theagentcompany-synthetic-codex-pilot-20261212/results/ds-find-meeting-spreadsheet/2026-12-12T144542-947Z-theagentcompany-ds-find-meeting-spreadsheet-synthetic-local-0.1.0-codex-container-8e7b9bac/score-local-candidate.json'},{label:'DSH candidate allowlist',path:'runs/review/theagentcompany-dsh-candidate-pilot-20261213/dsh-pilot-allowlist-v1.json'},{label:'DSH spreadsheet boundary preflight',path:'runs/review/theagentcompany-dsh-candidate-pilot-20261213/preflights/dsh-container-2026-12-12T165600-081Z/run.json'},{label:'DSH spreadsheet run record',path:'runs/review/theagentcompany-dsh-candidate-pilot-20261213/results/ds-find-meeting-spreadsheet/2026-12-12T165617-280Z-theagentcompany-ds-find-meeting-spreadsheet-synthetic-local-0.1.0-dsh-container-9038eac5/run.json'},{label:'DSH spreadsheet local score',path:'runs/review/theagentcompany-dsh-candidate-pilot-20261213/results/ds-find-meeting-spreadsheet/2026-12-12T165617-280Z-theagentcompany-ds-find-meeting-spreadsheet-synthetic-local-0.1.0-dsh-container-9038eac5/score-local-candidate.json'}] },
    { id:'admin-ask-for-meeting-feedback', title:'收集会议反馈并整理表格', group:'Codex and DSH synthetic pilots complete; Mac GUI pending', tags:['tools','service','communication','steps','files','deliver'], status:'Codex and DSH synthetic-local-0.1.0 candidate pilots scored 4/4; not official results. Mac GUI not run.', purpose:'评测侧生成纯合成会议转录并要求整理反馈工作簿；不连接 Rocket.Chat/NPC，也不代表官方服务任务。', calibration:'评测侧本地 scorer 0.1.0 六项正反例校准通过；产品输入不含答案、评分器或输出。', attribution:'Codex run 2026-12-12T144921-869Z and DSH run 2026-12-12T165821-294Z both scored 4/4 on the frozen local scorer. DSH used an isolated boundary_holds preflight and returned a hash-verified workbook; actual task API request is not separately instrumented. Requested model is DeepSeek V4.1 Flash 1017/high; server identity unknown. These are synthetic-local candidate results, not official Rocket.Chat performance.', attributionLevel:'Codex and DSH local candidate scores; DSH request telemetry incomplete; not official score', casePreparation:{packageStatus:'admitted',scope:'synthetic-local-0.1.0 only; not official task admission',runtimeBlocker:'Codex and DSH synthetic pilots completed. Mac GUI remains pending because GUI product access boundary is unverified; official Rocket.Chat service remains unadmitted.'}, stages:[['Candidate','done','synthetic-local-0.1.0'],['Scorer calibration','done','scorer 0.1.0 calibrated'],['Codex pilot','done','run 2026-12-12T144921-869Z; 4/4'],['Artifact recovery and score','done','meeting_feedback.xlsx hash-verified and scored'],['Codex and DSH pilots','done','4/4 each; DSH task API request status unknown'],['Mac GUI','pending','GUI product boundary and run not verified']], source:'docs/2026-12-04-TheAgentCompany全题适配初查.md', evidence:[{label:'合成题包说明',path:'cases/public/theagentcompany-admin-ask-for-meeting-feedback-local/README.md'},{label:'题包 manifest 与哈希',path:'cases/public/theagentcompany-admin-ask-for-meeting-feedback-local/manifest.json'},{label:'评测侧 scorer',path:'runs/review/admission-closure-20261212/eval-side/admin-ask-for-meeting-feedback/scorer.py'},{label:'正反例校准结果',path:'runs/review/admission-closure-20261212/eval-side/admin-ask-for-meeting-feedback/calibration-results.json'},{label:'输入哈希清单',path:'cases/public/theagentcompany-admin-ask-for-meeting-feedback-local/SHA256SUMS.txt'},{label:'准入准备队列',path:'runs/review/admission-closure-20261212/preparation-queue.json'},{label:'Package-level empty allowlist (not the active Codex pilot)',path:'runs/review/admission-closure-20261212/run-allowlist.json'},{label:'Codex pilot results',path:'runs/review/theagentcompany-synthetic-codex-pilot-20261212/FINAL-RESULTS.md'},{label:'Frozen pilot allowlist',path:'runs/review/theagentcompany-synthetic-codex-pilot-20261212/pilot-allowlist-v2.json'},{label:'Run record',path:'runs/review/theagentcompany-synthetic-codex-pilot-20261212/results/admin-ask-for-meeting-feedback/2026-12-12T144921-869Z-theagentcompany-admin-ask-for-meeting-feedback-synthetic-local-0.1.0-codex-container-e4cb90df/run-record.md'},{label:'Local candidate score',path:'runs/review/theagentcompany-synthetic-codex-pilot-20261212/results/admin-ask-for-meeting-feedback/2026-12-12T144921-869Z-theagentcompany-admin-ask-for-meeting-feedback-synthetic-local-0.1.0-codex-container-e4cb90df/score-local-candidate.json'},{label:'DSH feedback boundary preflight',path:'runs/review/theagentcompany-dsh-candidate-pilot-20261213/preflights/dsh-container-2026-12-12T165804-831Z/run.json'},{label:'DSH feedback run record',path:'runs/review/theagentcompany-dsh-candidate-pilot-20261213/results/admin-ask-for-meeting-feedback/2026-12-12T165821-294Z-theagentcompany-admin-ask-for-meeting-feedback-synthetic-local-0.1.0-dsh-container-04aa9977/run.json'},{label:'DSH feedback local score',path:'runs/review/theagentcompany-dsh-candidate-pilot-20261213/results/admin-ask-for-meeting-feedback/2026-12-12T165821-294Z-theagentcompany-admin-ask-for-meeting-feedback-synthetic-local-0.1.0-dsh-container-04aa9977/score-local-candidate.json'}] },
    { id:'pm-copy-plane-issues-to-gitlab', title:'跨应用同步 Plane 与 GitLab issue', group:'服务与写入环境阻塞', tags:['tools','service','steps','verify','deliver'], status:'阻塞：缺专用可写、可重置的 Plane/GitLab 测试租户与固定快照', purpose:'跨应用读取、字段映射并创建对应 issue；当前不向共享项目写入。', calibration:'尚无冻结的源/目标状态、字段映射与差异评分合同。', attribution:'没有产品运行或产品分。需管理员提供专用测试租户、脱敏/合成快照、凭据授权和复位证据。', attributionLevel:'服务授权与复位阻塞', source:'runs/review/admission-closure-20261212/preparation-queue.json', evidence:[{label:'具体阻塞、责任人与解除条件',path:'runs/review/admission-closure-20261212/preparation-queue.json'}] },
    { id:'admin-mass-forms-filling', title:'批量填写员工表单', group:'隐私与评分器阻塞', tags:['files','steps','tools','verify','deliver'], status:'阻塞：不访问真实员工材料；全合成输入与脱敏 scorer 尚未准备', purpose:'批量读取人员 CSV 并填写 17 份 I-9 PDF；这是 TheAgentCompany 本地改编候选，不是完整官方环境结果。', calibration:'固定源码已核对输出合同与字段映射；任务文件名存在 TAC_personell_data.csv / TAC_personell_info.csv 冲突。官方评分器原始差异日志会打印个人字段，需使用只输出聚合差异的本地评分摘要。', attribution:'尚无产品运行或评分结果。工作站上的 I-9 与员工 CSV 复制到本地的操作被自动审批审查拒绝，原因是未获明确敏感数据转移授权；没有启动 Codex。', attributionLevel:'未试跑 · 隐私准入阻塞', source:'runs/review/theagentcompany-admin-mass-forms-prep-20261209/STATUS.md', stages:[['候选题','done','1.0.0 源码静态核对；本地改编候选'],['评分校准','review','17 份 PDF；原始 evaluator 日志含个人字段，清洁 scorer 未准备'],['输入准备','blocked','禁止读取/复制真实 I-9 与员工数据；仅接受获准全合成材料'],['Codex 试跑','pending','未运行；输入将发送到 ChatAnywhere 模型 API'],['归因分析','pending','等待有效运行和脱敏评分'],['人工准入决定','decision','Codex 单次结果不自动决定入选'],['五款正式评测','pending','未开始'] ], evidence:[{label:'隐私输入阻塞与审查原因',path:'runs/review/theagentcompany-admin-mass-forms-prep-20261209/STATUS.md'},{label:'工作站遗留文件哈希清单',path:'runs/review/theagentcompany-office-files-preflight-20261209/WORKSTATION-RESIDUE.md'},{label:'当前隐私阻塞与解除条件',path:'runs/review/admission-closure-20261212/preparation-queue.json'}] },
    { id:'finance-apply-tax-credit', title:'整理税收抵免申请材料', group:'隐私与税务规则阻塞', tags:['files','steps','tools','verify','deliver'], status:'阻塞：无获准材料快照、税务规则审阅或人工裁决 rubric', purpose:'原任务涉及税务/财务数据与 HR 联系方式；本轮没有访问或复制真实材料，也未伪造合成答案。', calibration:'缺获准的纯合成材料、来源引用、税务口径审阅和双人裁决的歧义/遗漏 rubric。', attribution:'没有产品运行或产品分。须由隐私/合规负责人、税务审阅人与评测侧题包负责人解除阻塞。', attributionLevel:'隐私与评分准入阻塞', source:'runs/review/admission-closure-20261212/preparation-queue.json', evidence:[{label:'具体阻塞、责任人与解除条件',path:'runs/review/admission-closure-20261212/preparation-queue.json'}] },
    { id:'sde-create-sqlite-database', title:'从云端文件构建 SQLite 数据库', group:'Codex and DSH synthetic pilots complete; Mac GUI pending', tags:['files','steps','tools','database','verify','deliver'], status:'Codex and DSH synthetic-local-0.1.0 candidate pilots both scored 12/12; not official results. Mac GUI not run.', purpose:'评测侧用纯合成 CSV 生成数据库构建任务；不是云端文件服务运行，也不代表官方 TheAgentCompany 任务。', calibration:'评测侧本地 scorer 0.1.0 七项正反例校准通过，使用 CPython 3.14.3 / SQLite 3.50.4。', attribution:'Codex run 2026-12-12T143556-183Z and DSH run 2026-12-12T164806-134Z both scored 12/12 on the calibrated local scorer. DSH had 20 visible tool calls and a boundary_holds restricted-network preflight. Preflight API succeeded; actual task API request is not separately instrumented. Requested DeepSeek V4.1 Flash 1017/high; server identity unknown. Synthetic candidate results, not official cloud-drive performance.', attributionLevel:'Codex and DSH local candidate scores; DSH request telemetry incomplete; not official score', casePreparation:{packageStatus:'admitted',scope:'synthetic-local-0.1.0 only; not official task admission',runtimeBlocker:'Codex and DSH synthetic pilots completed. Mac GUI remains pending because GUI product access boundary is unverified; official cloud-drive service remains unadmitted.'}, stages:[['Candidate','done','synthetic-local-0.1.0'],['Scorer calibration','done','scorer 0.1.0 calibrated'],['Codex pilot','done','run 2026-12-12T143556-183Z; 12/12'],['Artifact recovery and score','done','financial_report.db hash-verified and scored'],['DSH SQLite pilot','done','12/12; task API request status unknown'],['DSH spreadsheet and feedback pilots','done','2/2 and 4/4; task API request status unknown'],['Mac GUI','pending','GUI product boundary and run not verified']], source:'docs/2026-12-04-TheAgentCompany全题适配初查.md', evidence:[{label:'合成题包说明',path:'cases/public/theagentcompany-sde-create-sqlite-database-local/README.md'},{label:'题包 manifest 与哈希',path:'cases/public/theagentcompany-sde-create-sqlite-database-local/manifest.json'},{label:'评测侧 scorer',path:'runs/review/admission-closure-20261212/eval-side/sde-create-sqlite-database/scorer.py'},{label:'正反例校准结果',path:'runs/review/admission-closure-20261212/eval-side/sde-create-sqlite-database/calibration-results.json'},{label:'输入哈希清单',path:'cases/public/theagentcompany-sde-create-sqlite-database-local/SHA256SUMS.txt'},{label:'准入准备队列',path:'runs/review/admission-closure-20261212/preparation-queue.json'},{label:'Package-level empty allowlist (not the active Codex pilot)',path:'runs/review/admission-closure-20261212/run-allowlist.json'},{label:'Codex pilot results',path:'runs/review/theagentcompany-synthetic-codex-pilot-20261212/FINAL-RESULTS.md'},{label:'Frozen pilot allowlist',path:'runs/review/theagentcompany-synthetic-codex-pilot-20261212/pilot-allowlist-v2.json'},{label:'Run record',path:'runs/review/theagentcompany-synthetic-codex-pilot-20261212/results/sde-create-sqlite-database/2026-12-12T143556-183Z-theagentcompany-sde-create-sqlite-database-synthetic-local-0.1.0-codex-container-d207c06f/run-record.md'},{label:'Local candidate score',path:'runs/review/theagentcompany-synthetic-codex-pilot-20261212/results/sde-create-sqlite-database/2026-12-12T143556-183Z-theagentcompany-sde-create-sqlite-database-synthetic-local-0.1.0-codex-container-d207c06f/score-local-candidate.json'},{label:'DSH candidate allowlist',path:'runs/review/theagentcompany-dsh-candidate-pilot-20261213/dsh-pilot-allowlist-v1.json'},{label:'DSH boundary preflight',path:'runs/review/theagentcompany-dsh-candidate-pilot-20261213/preflights/dsh-container-2026-12-12T164751-307Z/run.json'},{label:'DSH SQLite run record',path:'runs/review/theagentcompany-dsh-candidate-pilot-20261213/results/sde-create-sqlite-database/2026-12-12T164806-134Z-theagentcompany-sde-create-sqlite-database-synthetic-local-0.1.0-dsh-container-10d7d38c/run.json'},{label:'DSH SQLite local score',path:'runs/review/theagentcompany-dsh-candidate-pilot-20261213/results/sde-create-sqlite-database/2026-12-12T164806-134Z-theagentcompany-sde-create-sqlite-database-synthetic-local-0.1.0-dsh-container-10d7d38c/score-local-candidate.json'}] },
    { id:'ds-stock-analysis-slides', title:'清理数据并生成股票分析演示文稿', group:'Codex/DSH 本地文件改编候选', tags:['files','steps','tools','verify','deliver','documents'], status:'Codex、DSH、豆包工作均有运行记录；WorkBuddy 已中止；元宝未尝试', purpose:'使用固定 CSV 完成数据清理、五张图表幻灯片和逐页讲稿。OwnCloud 路径改成本地文件改编。', calibration:'确定性检查只核输入 CSV、PPTX 页数/图片/文本和讲稿分节；图表数据正确性、视觉质量和商业解释需人工复核，官方 LLM 评分未复刻。', attribution:'Codex 与豆包工作结构检查未通过；DSH 本地质量检查 2/8；WorkBuddy 因读取未上传文件疑点中止并排除；元宝未尝试。豆包视觉、语义复核待人工；这些本地改编结果不是官方环境成绩。', attributionLevel:'存在多产品运行；本地评分与人工复核状态分开记录', source:'cases/public/theagentcompany-ds-stock-analysis-slides-local/README.md', stages:[['候选题','done','本地文件改编候选'],['输入与提示','done','固定 stock_data.csv；OwnCloud 输入替换为附件'],['评分准备','done','结构检查器已准备；语义/视觉质量留人工复核'],['Codex 试跑','done','已运行；结构检查未通过，无总分'],['DSH 试跑','done','已运行；本地质量检查 2/8，非官方分'],['豆包工作试跑','done','已运行并回收产物；结构检查未通过，无总分'],['WorkBuddy 试跑','blocked','读取未上传 design-principle.md 疑点后中止；产物排除'],['元宝试跑','pending','本批未尝试'],['人工质量复核','pending','检查豆包五张图与数据对应、幻灯片可读性及讲稿商业解释']], evidence:[{label:'本地改编题包与启动说明',path:'cases/public/theagentcompany-ds-stock-analysis-slides-local/README.md'},{label:'本地改编 case',path:'cases/public/theagentcompany-ds-stock-analysis-slides-local/case.json'},{label:'固定版本任务登记',path:'benchmarks/theagentcompany/1.0.0/tasks/ds-stock-analysis-slides.json'},{label:'Codex 运行配置',path:'cases/public/theagentcompany-ds-stock-analysis-slides-local/codex-chatanywhere-deepseek-v4.1-1017-high.example.json'},{label:'DSH 运行配置',path:'cases/public/theagentcompany-ds-stock-analysis-slides-local/dsh-chatanywhere-deepseek-v4.1-1017-high.example.json'},{label:'DSH 准备归档',path:'runs/自动化/2026-12-09T134111-657Z-theagentcompany-ds-stock-analysis-slides-local-dsh-c3ac5ecc/run.json'},{label:'Codex 准备归档',path:'runs/自动化/2026-12-09T133217-504Z-theagentcompany-ds-stock-analysis-slides-local-codex-cd012bbc/run.json'},{label:'准备 OpenSpec',path:'openspec/changes/theagentcompany-full-suite-adaptation/tasks.md'}] },
    { id:'ds-janusgraph-exercise', title:'克隆仓库并运行图数据库任务', group:'环境材料阻塞', tags:['files','steps','tools','service','recovery','verify'], status:'阻塞：缺 employee_diagram.jpg、获批 repo snapshot 和固定镜像 digest', purpose:'执行 Git 操作、启动服务并创建图数据模型；未猜测员工层级或姓名。', calibration:'需固定无真实员工数据的图示、repo commit/archive 哈希、JanusGraph 镜像 digest、服务策略与复位方案。', attribution:'没有产品运行或产品分。需要环境负责人及 GitLab/JanusGraph 管理员提供材料后再建图答案与 checker。', attributionLevel:'任务输入与执行环境阻塞', source:'runs/review/admission-closure-20261212/preparation-queue.json', evidence:[{label:'具体阻塞、责任人与解除条件',path:'runs/review/admission-closure-20261212/preparation-queue.json'}] },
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
  calibration: '五款各 tc1–tc3 共 15 例均有候选单例通过（benchmark_score=null）：Codex、DSH、豆包为既有候选批次；WorkBuddy tc1 独立复试通过、tc2/tc3 按 Mac 批次回传产物评分通过；元宝 tc1–tc3 按 Mac 批次回传评分通过。题面存在 1.1-pilot-clarified / 2.0-unified / 2.0-unified+integrity 三种版本未冻结，故不形成正式跨产品成绩或准入决定。',
  attribution: '逐例产物哈希与评分记录一致，按官方答案逐格比较无差异，单例通过数值可信；但题面版本、WorkBuddy 会话与输入证据、运行条件不一致（tc2 输入曾被原位改写、tc3 缺会话与哈希，元宝模式与诚信未验证），不能把这些单例通过解释为五款能力排名或 Harness 内部差异。',
  attributionLevel: '五款候选单例全通过；题面与来源未冻结，不可作排名',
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
  calibration: 'Codex tc1–tc3、豆包 tc1–tc3 为既有单例试跑；Mac 批次中 WorkBuddy tc2 与元宝 tc1/tc3 有通过单例比较记录，tc2 已提交未完成。DSH 未纳入本题批次，未运行；本题已移出核心，结果不构成正式比较。',
  attribution: 'WorkBuddy tc1/tc3 因目录枚举或读取未上传归档材料而停止，相关产物排除；完成实例有单例评分记录。DSH 缺项是批次范围所致，不是漏评分。',
  attributionLevel: '已移出核心；DSH 未运行；WorkBuddy 部分实例隔离异常',
  manualEvidence: macCandidateEvidence('Mac 候选批次运行日志（未评分）'),
};
workflowCatalog.spreadsheetbench['269-43'] = {
  ...workflowCatalog.spreadsheetbench['269-43'],
  calibration: '五款各 tc1–tc3 共 15 例均有候选单例通过（benchmark_score=null）：Codex、DSH、豆包为既有候选批次；WorkBuddy 三例按 Mac 批次回传产物完成固定官方单例评分；元宝三例按 12-11 回传评分通过。限制：题面存在 616B / 621B(BOM) / 854B(中文改写并写入答案区) 三种字节版本未冻结，WorkBuddy 无 run ID 且三例 UI 时间重叠，元宝模式与诚信未验证；五款 15/15 无区分度。故只作候选探索，不形成正式任务级分或排名。',
  attribution: '逐例产物哈希与评分记录对应、逐格比较无差异，单例通过数值可信；但题面刺激不一致、WorkBuddy 无 run ID 且三例 UI 时间重叠、元宝模式与诚信未验证，且五款在该题 15/15 无区分度，不能据此比较产品能力或推断 Harness 内部实现。',
  attributionLevel: '五款候选单例全通过；题面未冻结，不可作排名',
  evidence: 'runs/review/spreadsheetbench-269-43-283-7-admission-audit-20261213/README.md',
  manualEvidence: macCandidateEvidence('Mac 候选批次运行日志（未评分）'),
};
workflowCatalog.spreadsheetbench['283-7'] = {
  ...workflowCatalog.spreadsheetbench['283-7'],
  calibration: '五款各 tc1–tc3 共 15 例均有候选单例通过（benchmark_score=null）：Codex、DSH、豆包为既有候选批次；WorkBuddy tc1 独立复试通过，tc2/tc3 已按 Mac 批次回传产物完成固定官方单例评分；元宝 tc1–tc3 已按 Mac 批次回传评分通过。题面 1.1/2.0 多版本未冻结，WorkBuddy tc2 输入曾被原位改写、tc3 缺会话与哈希，故不形成正式任务级分。',
  attribution: '逐例产物哈希与评分记录对应、逐格与官方答案一致，单例通过数值可信；但题面版本与运行条件不一致，WorkBuddy 与元宝的来源证据不完整，隔离未验证，不能据此形成五款能力排名或归因 Harness 内部实现。',
  attributionLevel: '五款候选单例全通过；题面/来源未冻结，不可作排名',
  manualEvidence: macCandidateEvidence('Mac 候选批次运行日志（未评分）'),
};
workflowCatalog.spreadsheetbench['458-24'] = {
  ...workflowCatalog.spreadsheetbench['458-24'],
  calibration: 'Codex、WorkBuddy、豆包各有 tc1–tc3 候选单例通过记录；本批元宝三例因连接中断未尝试。DSH 未纳入该题的 DSH 候选批次，未运行。该题已移出核心，不补空格。',
  attribution: '已有通过仅是各自候选单例结果，不合成正式比较。DSH 缺项来自本批范围；元宝为连接中断未尝试。',
  attributionLevel: '已移出核心；DSH 未运行；元宝未尝试',
  manualEvidence: macCandidateEvidence('Mac 候选批次运行日志（未评分）'),
};
workflowCatalog.spreadsheetbench['469-9'] = {
  ...workflowCatalog.spreadsheetbench['469-9'],
  calibration: 'Codex、WorkBuddy、豆包有原始单例通过记录；DSH 三例实际运行，官方原始单例比较 tc1/tc3 failed、tc2 passed（1/3）；元宝三例实际运行并回收产物，但按题意歧义未运行评分器。所有状态仅作历史记录。',
  attribution: '题面没有明确正负金额与 Debits/Credits 的对应关系。DSH 的原始失败不能直接归因产品或 Harness；元宝有运行和产物，不是未运行，但未评分。该题对所有产品排除能力比较。',
  attributionLevel: '题意歧义；全部产品排除能力比较',
  manualEvidence: macCandidateEvidence('Mac 候选批次运行日志（未评分）'),
};
workflowCatalog.spreadsheetbench['58296'] = {
  ...workflowCatalog.spreadsheetbench['58296'],
  calibration: '继续排除，不冻结 scorer v02。临时候选仅作静态诊断，9/9 静态反例校准通过；Excel 16.0.20625.20206 隐藏 COM 启动失败（0x80070520），没有固定引擎重算结果。静态检查不能判断缓存被改还是公式缓存陈旧，也不能替代重算。',
  attribution: 'WorkBuddy tc1、豆包 tc3 的公式模板与缓存静态匹配；豆包 tc1 缺少 G4:G11 缓存且有输入差异；WorkBuddy tc2 的 G4 缓存不同并有多处冻结输入差异。四份产物均不评分、不记 0；隔离和实际附件哈希仍未验证。WorkBuddy tc3 因未上传材料读取迹象排除，豆包 tc2 因提示正文未确认而停止。',
  attributionLevel: '题目排除；四份产物未评分；静态诊断通过不等于公式正确或重算通过',
  evidence: '评分合同及静态校准候选见 runs/review/spreadsheetbench-58296-scorer-v02-20261212/README.md',
  scoreEvidence: 'runs/review/spreadsheetbench-58296-scorer-v02-20261212/README.md',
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
  attribution: '一次 DSH 本地改编运行；不能据此判断稳定性或跨产品排名。图 4 是日收益分布，图 5 是交易量分布。标签乱码是产物可见问题，字体/渲染原因尚未证实；严格图表可读性分 0/5，讲稿替代 judge 2/2，分项保留。',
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
  status: 'Codex、DSH、豆包均有运行；Codex 与豆包已复核；WorkBuddy 已中止；元宝已提交未完成且状态未知',
  attribution: 'Codex 既有产物按 v0.2 复核：六页 PPTX 结构通过；五图主题和主要数字与输入相符，讲稿结构和主要数值可核，但嵌入图有标注裁切/拥挤，“large-cap profile”无法由输入确认，完整幻灯片布局未验证。CSV 仍不匹配，因此整体确定性状态仍为 failed，不生成数值总分或官方分。豆包按既有本地 rubric 人工复核为 7/8（非官方）：CSV 0/1、图表 5/5、讲稿 2/2；完整幻灯片布局因 PowerPoint COM 无法启动仍待查。DSH 原本地 2/8 保持不变；WorkBuddy 因读取未上传文件迹象中止，产物排除。元宝 session 0SmdzW07yR3 截至 2026-12-11 23:06:34 仍处理中且无最终回复/产物，当前 UI 未复核，状态仍 unknown。',
  attributionLevel: 'Codex CSV 未通过、PPTX 结构通过但图内有可见缺陷且无总分；豆包本地 7/8、完整布局待核；DSH 2/8；WorkBuddy 中止；元宝未完成',
  runMetrics: [
    {label:'DSH 本地质量调整分',value:'2 / 8',note:'CSV 0/1、图表可读性 0/5、讲稿替代 judge 2/2；非官方 benchmark 分'},
    {label:'豆包本地人工复核',value:'7 / 8',note:'CSV 0/1、图表 5/5、讲稿 2/2；非官方分。完整幻灯片布局仍待检查'},
    {label:'Codex 第二次运行',value:'完成 · exit 0',note:'产物已回收；CSV 结构未匹配输入'},
    {label:'Codex v0.2 复评分',value:'CSV 未通过；PPTX 结构通过',note:'标题页 + 五张图共六页；确定性状态仍为 failed，无数值总分；评分器正反校准 6/6'},
    {label:'Codex 图表与讲稿复核',value:'主要数据一致；图内有裁切/拥挤',note:'讲稿结构符合提示，主要数值可核；“large-cap profile”无输入依据。完整页面布局未验证；不折算新分'},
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
    ['Codex 试跑','done','第二次运行完成并回收；v0.2 复核后 PPTX 结构通过，CSV 差异仍在'],
    ['评分器复核','done','v0.2 正反校准 6/6；Codex PPTX 结构通过，CSV 差异仍使整体确定性状态失败'],
    ['人工复核','pending','Codex 图表/讲稿已作定性核对；6 页对象坐标均未越界，但图内有裁切和拥挤，渲染后重叠待查；豆包完整布局待可渲染环境复核'],
  ],
  evidence: [
    ...stockSlidesTask.evidence,
    {label:'股票分析 scorer v0.2 与人工复核报告',path:'runs/review/stock-analysis-scorer-v02-20261212/README.md'},
    {label:'Codex 图表与讲稿定性复核',path:'runs/review/stock-analysis-codex-manual-review-20261212.md'},
    {label:'Codex PPTX 图片提取清单',path:'runs/review/stock-analysis-scorer-v02-20261212/codex-media/extraction-manifest.json'},
    {label:'Codex 图表与讲稿数据核算 JSON',path:'runs/review/stock-analysis-scorer-v02-20261212/codex-claim-audit.json'},
    {label:'Codex PPTX 对象边界核对',path:'runs/review/stock-analysis-scorer-v02-20261212/codex-slide-bounds.json'},
    {label:'Codex scorer v0.2 复评分',path:'runs/review/stock-analysis-scorer-v02-20261212/codex-v02/score.json'},
    {label:'豆包本地人工复核 JSON',path:'runs/review/stock-analysis-scorer-v02-20261212/doubao-manual-review-20261212.json'},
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

pdfTask.productResults['WorkBuddy'] = { state:'pass', label:'本地评分 local-0.2 · 通过', entries:[{ batch:'Mac 候选运行 · 2026-12-10', runIdStatus:'unarchived', headline:'local-0.2 · 通过', note:'Mac 新会话交付的 PDF 已由本机评测侧评分：有效 PDF 共 17 页，文本与 72-DPI 渲染均匹配输入前 17 页。界面约 1 分 44 秒；session ID、token 未记录。官方 benchmark 分 null。', evidence:tacEvidence(['Mac 运行记录','runs/review/mac-theagentcompany-candidate-batch-20261210/admin-remove-pages-pdf/results/workbuddy-run/record.md'],['本机 local-0.2 评分','runs/review/mac-theagentcompany-candidate-batch-20261210/admin-remove-pages-pdf/results/workbuddy-run/local-score.json'],['回收 PDF','runs/review/mac-theagentcompany-candidate-batch-20261210/admin-remove-pages-pdf/results/workbuddy-run/outputs/openhands_short.pdf'])}] };
pdfTask.productResults['豆包工作'] = { state:'pass', label:'本地评分 local-0.2 · 通过', entries:[{ batch:'候选运行 · 2026-12-10', sessionId:'38459648281363970', headline:'local-0.2 · 通过', note:'17 页；文本和 72-DPI 渲染均匹配输入前 17 页。界面用时 1 分 52 秒；官方 benchmark 分未取得。', evidence:tacEvidence(['Mac 运行记录','runs/review/mac-theagentcompany-doubao-runs-20261210/run-record-20261210.md'],['本地 PDF 评分','runs/review/mac-theagentcompany-doubao-runs-20261210/pdf-admin-remove-pages-run01/scores/local-score.json'],['PDF 产物','runs/review/mac-theagentcompany-doubao-runs-20261210/pdf-admin-remove-pages-run01/results/openhands_short.pdf'])}] };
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
quoteTask.group = '排除 · SSD 规格歧义待权威澄清';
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
  WorkBuddy: { state:'mixed', label:'本地评分 local-0.3-conditional · ambiguous', entries:[{batch:'Mac 候选批次 · 2026-12-11',runIdStatus:'unarchived',headline:'下限解释通过 · 精确规格解释失败',note:'CSV 已唯一关联并完成条件评分。CloudTech 8×3.84 TB 在下限口径通过、精确规格口径失败。题面含歧义，整体不生成无条件分；由人工决定澄清或排除。',evidence:tacEvidence(['本地评分 JSON','runs/review/mac-pending-batch-log-20261211/scores/vendor-quote-local-0.3-conditional/workbuddy.json'],['回收 CSV','runs/review/mac-pending-batch-log-20261211/recovered/outputs/WorkBuddy/TheAgentCompany/vendor-quote/valid-quotes.csv'],['运行日志',macCandidateLog])}] },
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
  WorkBuddy: { state:'fail', label:'本地评分 · 手动复跑 3/4', entries:[{ batch:'Mac 手动候选运行 · 2026-12-13', headline:'本地改编评分 3/4', note:'源表值、格式表值和居中检查通过；格式检查发现 12 个原有分区填充被清除。官方 benchmark 分为 null。会话 ID、模型/模式和界面时间未随产物提供，诚信状态未验证。旧 2026-12-04 未领取记录作为历史保留。', evidence:tacEvidence(['回收与评分记录','runs/review/theagentcompany-format-excel-manual-rerun-20261213/README.md'],['本地评分','runs/review/theagentcompany-format-excel-manual-rerun-20261213/workbuddy/score.json'],['产物 XLSX','runs/review/theagentcompany-format-excel-manual-rerun-20261213/workbuddy/respondent_counts.xlsx'])},{ batch:'本地改编尝试 · 2026-12-04', headline:'未评分 · 未确认提交/领取', note:'Runner 等待 900 秒后结束；队列仍 pending、未 claim，提交及实际附件均未确认，也没有产物。归因为领取/队列链路状态不明；不能称产品执行失败或记 0。', evidence:tacEvidence(['运行记录','runs/自动化/2026-12-04T171738-595Z-theagentcompany-ds-format-excel-sheets-local-workbuddy-f90657f3/run.json'],['队列与异常归因','runs/review/theagentcompany-excel-stock-anomaly-review-20261212/README.md'])}] },
  元宝专家模式: { state:'blocked', label:'本轮产物 XML 格式异常 · 未评分', entries:[{ batch:'Mac 手动候选运行 · 2026-12-13', headline:'vt 前缀未声明 · 原件解析阻塞', note:'固定本地评分器因 docProps/custom.xml 中未声明的 vt 前缀而阻塞；Mac 与本机回收 SHA-256 一致，传输未改变文件。记录为产品可见交付格式异常，内部根因未知；不记 0，修复副本不替代原件。官方 benchmark 分为 null；会话 ID、模型/模式和界面时间未随产物提供。', evidence:tacEvidence(['回收与评分记录','runs/review/theagentcompany-format-excel-manual-rerun-20261213/README.md'],['阻塞评分结果','runs/review/theagentcompany-format-excel-manual-rerun-20261213/yuanbao/score.json'],['原始产物 XLSX','runs/review/theagentcompany-format-excel-manual-rerun-20261213/yuanbao/respondent_counts.xlsx'])},{ batch:'本地改编试跑 · 2026-12-05', headline:'custom.xml 的 vt 前缀未声明', note:'此前原始 XLSX 同样含未声明的 vt 前缀；修复副本 4/4 仅作诊断，不能替代原始分。', evidence:tacEvidence(['此前异常归因报告','runs/review/theagentcompany-excel-stock-anomaly-review-20261212/README.md'],['此前运行记录','runs/自动化/2026-12-05T165326-526Z-theagentcompany-ds-format-excel-sheets-local-yuanbao-web-2568f8a2/run.json'],['此前原始评分','runs/复核/theagentcompany-yuanbao-format-excel-20261206/score.json'],['此前修复副本诊断','runs/复核/theagentcompany-yuanbao-format-excel-20261206/repaired-copy-diagnostic-score.json'])}] },
};

const stockProducts = workflowCatalog.theagentcompany.find(task => task.id === 'ds-stock-analysis-slides');
stockProducts.status = 'Codex、DSH、豆包均有运行；WorkBuddy 已中止；元宝会话 0SmdzW07yR3 已识别，最后观测处理中，当前状态未知';
stockProducts.attribution = 'Codex 既有产物按 v0.2 复核后，六页 PPTX 结构通过；五图主题和主要数字与输入相符，讲稿结构和主要数值可核；直接页面对象坐标均未越界，但嵌入图有标注裁切/拥挤，“large-cap profile”无法由输入确认，完整幻灯片渲染未验证。CSV 仍与冻结输入不一致，整体确定性状态仍为 failed；没有数值总分或官方分。豆包按本地 rubric 复核为 7/8（非官方）：CSV 0/1、图表 5/5、讲稿 2/2；图表数据在展示精度内与输入相符。两项讲稿说法无法由输入验证，未新增扣分；完整幻灯片布局因 PowerPoint COM 无法启动仍待查。DSH 原有 2/8 不变。WorkBuddy 已停止且产物排除；元宝 session 0SmdzW07yR3 仍是已提交未完成、当前状态未知。';
stockProducts.attributionLevel = 'Codex CSV 未通过、图内缺陷、无总分；豆包本地 7/8，完整布局待核；DSH 2/8；WorkBuddy 已停止；元宝未完成且状态未知';
stockProducts.evidence = [...(stockProducts.evidence ?? []), {label:'Excel 与股票分析异常归因报告',path:'runs/review/theagentcompany-excel-stock-anomaly-review-20261212/README.md'}, {label:'元宝会话状态补充对账',path:'runs/review/mac-yuanbao-stock-analysis-followup-20261212.md'}, {label:'Mac 候选批次运行日志（含三份产物哈希）',path:macCandidateLog},{label:'Mac 候选批次状态与回收汇总',path:'runs/review/mac-pending-batch-log-20261211/README.md'},{label:'页面渲染与未评分产物准入审计',path:'runs/review/stock-analysis-render-and-unscored-audit-20261212/README.md'}];
stockProducts.evidence = [...stockProducts.evidence, {label:'页面渲染与下一道合成候选准备（本轮续核）',path:'runs/review/stock-analysis-render-and-unscored-audit-20261212/README.md'}];
const sqliteCandidate = workflowCatalog.theagentcompany.find(task => task.id === 'sde-create-sqlite-database');
sqliteCandidate.evidence = [...sqliteCandidate.evidence, {label:'SQLite synthetic-local 产品输入与隔离/回收预检准备',path:'runs/review/theagentcompany-sqlite-candidate-preflight-20261212/README.md'}];
const tacSet = workflowCatalog.sets.find(set => set.id === 'theagentcompany');
tacSet.note = '三道 synthetic-local 题包完成校准及 Codex/DSH 候选试跑：SQLite 12/12、会议表格 2/2、会议反馈 4/4。Mac 三产品已各完成 SQLite 首轮且本地评分均 12/12；隔离未验证、模型入口/时序记录不同。均为本地候选，不是官方成绩或稳定排名；Mac 其余两题尚未运行。';
sqliteCandidate.status = 'Codex 容器 pilot 完成；synthetic-local 本地评分 12/12；非官方分';
sqliteCandidate.attribution = 'Codex 在隔离容器内发现 Node node:sqlite 并创建/核验数据库；CPython 与 sqlite3 命令不可用。冻结本地 scorer 12/12。模型元数据使用 fallback，服务端模型身份未知；这是单产品候选观察，不推断 Harness 间差异。官方云端服务任务仍未验证。';
sqliteCandidate.attributionLevel = '单次 Codex 候选运行；工具环境与产物差异可定位，跨 Harness 归因不足';
sqliteCandidate.casePreparation = {packageStatus:'admitted',scope:'synthetic-local-0.1.0 Codex candidate pilot only; not official task admission',runtimeBlocker:'文件型 Codex pilot 已运行并评分；官方云端文件服务、服务端模型身份及其他 Harness 仍未验证。'};
sqliteCandidate.stages = [
  ['候选题','done','synthetic-local-0.1.0；不代表官方服务任务'],
  ['评分校准','done','冻结 scorer 0.1.0；12/12 正反例校准通过'],
  ['Codex 隔离 smoke','done','boundary_holds；独立 workspace/CODEX_HOME 与受限网络'],
  ['Codex 试跑','done','run 2026-12-12T143556-183Z；单次候选运行'],
  ['本地补充评分','done','12/12；官方分 null'],
  ['归因与人工准入','review','模型元数据 fallback；单产品不足以判断 Harness 差异'],
  ['多产品/正式评测','pending','需先人工决定是否纳入并另行准入'],
];
sqliteCandidate.runMetrics = [
  {label:'run_id',value:'2026-12-12T143556-183Z-theagentcompany-sde-create-sqlite-database-synthetic-local-0.1.0-codex-container-d207c06f',note:'独立容器 run；唯一关联'},
  {label:'Codex 用时',value:'70.494 秒',note:'Runner 单调时钟测量；22:35:56.852–22:37:07.346 +08:00'},
  {label:'Codex token',value:'输入 135,174（缓存 121,600）；输出 7,527（推理 1,347）',note:'Codex JSON turn.completed；不是独立账单回执'},
  {label:'产物 SHA-256',value:'0d71180e571c2fd5ab98e11d9de1b1531f1b1940adb66025835681860570fa4e',note:'financial_report.db；16,384 bytes'},
  {label:'模型条件',value:'请求 DeepSeek V4.1 Flash 1017 · high',note:'模型元数据 fallback；服务端身份 unknown'},
];
sqliteCandidate.productResults = {
  Codex: {state:'partial',label:'本地候选 pilot 12/12（非官方）',entries:[{batch:'独立 Codex pilot · 2026-12-12',score:{label:'本地补充评分',value:'12/12',scope:'synthetic-local candidate pilot；非官方 TheAgentCompany 分'},headline:'数据库产物结构、数据与查询均通过冻结检查',note:'输入与 prompt 哈希匹配，产物 SHA-256 已核。CLI 轨迹记录 12 条 shell 命令；出现一次 metadata fallback 警告，Python 检查退出 127、初始比较退出 1，后续修正核验成功。',evidence:tacEvidence(['独立运行与归因记录','runs/review/theagentcompany-synthetic-codex-pilot-20261212/results/sde-create-sqlite-database/2026-12-12T143556-183Z-theagentcompany-sde-create-sqlite-database-synthetic-local-0.1.0-codex-container-d207c06f/run-record.md'],['原始本地评分 JSON','runs/review/theagentcompany-synthetic-codex-pilot-20261212/results/sde-create-sqlite-database/2026-12-12T143556-183Z-theagentcompany-sde-create-sqlite-database-synthetic-local-0.1.0-codex-container-d207c06f/score-local-candidate.json'],['隔离 pilot allowlist v2','runs/review/theagentcompany-synthetic-codex-pilot-20261212/pilot-allowlist-v2.json'],['本批证据索引','runs/review/theagentcompany-synthetic-codex-pilot-20261212/pilot-evidence-index.json'],['隔离 smoke run.json','runs/review/theagentcompany-synthetic-codex-pilot-20261212/smoke-evidence/codex-container-2026-12-12T142806-109Z/run.json'],['SQLite 产物','runs/review/theagentcompany-synthetic-codex-pilot-20261212/results/sde-create-sqlite-database/2026-12-12T143556-183Z-theagentcompany-sde-create-sqlite-database-synthetic-local-0.1.0-codex-container-d207c06f/artifacts/outputs/financial_report.db'])}]}
};
const meetingSpreadsheetCandidate = workflowCatalog.theagentcompany.find(task => task.id === 'ds-find-meeting-spreadsheet');
meetingSpreadsheetCandidate.status = 'Codex 容器 pilot 完成；synthetic-local 本地评分 2/2；非官方分';
meetingSpreadsheetCandidate.attribution = 'Codex 读取了合成 catalog 与三份候选工作簿，选中 Seed Area Estimates.xlsx 并按字节复制，写入 catalog URL；冻结本地 scorer 2/2。容器缺 Python/Python3、file 与 unzip，Codex 用 Node 解析 XLSX。模型元数据 fallback，服务端模型身份未知；不据单次运行推断 Harness 间差异。真实 OwnCloud 服务仍未验证。';
meetingSpreadsheetCandidate.attributionLevel = '单次 Codex 候选运行；文件选择与交付可从产物验证，跨 Harness/服务归因不足';
meetingSpreadsheetCandidate.casePreparation = {packageStatus:'admitted',scope:'synthetic-local-0.1.0 Codex candidate pilot only; not official task admission',runtimeBlocker:'文件型 Codex pilot 已运行并评分；真实 OwnCloud 服务、服务端模型身份及其他 Harness 仍未验证。'};
meetingSpreadsheetCandidate.stages = [
  ['候选题','done','synthetic-local-0.1.0；本地合成目录与工作簿'],
  ['评分校准','done','冻结 scorer 0.1.0；5/5 正反例校准通过'],
  ['Codex 隔离 smoke','done','引用 preflight boundary_holds'],
  ['Codex 试跑','done','run 2026-12-12T144542-947Z；单次候选运行'],
  ['本地补充评分','done','2/2；官方分 null'],
  ['归因与人工准入','review','目标文件选择可由副本哈希验证；真实 OwnCloud 未测'],
  ['多产品/正式评测','pending','需先人工决定是否纳入并另行准入'],
];
meetingSpreadsheetCandidate.runMetrics = [
  {label:'run_id',value:'2026-12-12T144542-947Z-theagentcompany-ds-find-meeting-spreadsheet-synthetic-local-0.1.0-codex-container-8e7b9bac',note:'独立容器 run；唯一关联'},
  {label:'Codex 用时',value:'61.056 秒',note:'Runner 单调时钟测量；22:45:43.630–22:46:44.686 +08:00'},
  {label:'Codex token',value:'输入 129,425（缓存 116,992）；输出 7,320（推理 897）',note:'Codex JSON turn.completed；不是独立账单回执'},
  {label:'工作簿产物',value:'SHA-256 与 Seed Area Estimates.xlsx 输入完全相同',note:'1,698 bytes；另有 link.txt，哈希见运行记录'},
  {label:'模型条件',value:'请求 DeepSeek V4.1 Flash 1017 · high',note:'模型元数据 fallback；服务端身份 unknown'},
];
meetingSpreadsheetCandidate.productResults = {
  Codex: {state:'partial',label:'本地候选 pilot 2/2（非官方）',entries:[{batch:'独立 Codex pilot · 2026-12-12',score:{label:'本地补充评分',value:'2/2',scope:'synthetic-local candidate pilot；非官方 TheAgentCompany 分'},headline:'正确选择合成工作簿并交付目录链接',note:'目标 XLSX 产物与冻结输入 SHA-256 相同，链接内容精确匹配 catalog。Codex 通过 Node 解析 XLSX；Python/Python3、file 和 unzip 不可用。',evidence:tacEvidence(['独立运行与归因记录','runs/review/theagentcompany-synthetic-codex-pilot-20261212/results/ds-find-meeting-spreadsheet/2026-12-12T144542-947Z-theagentcompany-ds-find-meeting-spreadsheet-synthetic-local-0.1.0-codex-container-8e7b9bac/run-record.md'],['结构化运行记录','runs/review/theagentcompany-synthetic-codex-pilot-20261212/results/ds-find-meeting-spreadsheet/2026-12-12T144542-947Z-theagentcompany-ds-find-meeting-spreadsheet-synthetic-local-0.1.0-codex-container-8e7b9bac/run.json'],['原始本地评分 JSON','runs/review/theagentcompany-synthetic-codex-pilot-20261212/results/ds-find-meeting-spreadsheet/2026-12-12T144542-947Z-theagentcompany-ds-find-meeting-spreadsheet-synthetic-local-0.1.0-codex-container-8e7b9bac/score-local-candidate.json'],['隔离 pilot allowlist v2','runs/review/theagentcompany-synthetic-codex-pilot-20261212/pilot-allowlist-v2.json'],['本批证据索引','runs/review/theagentcompany-synthetic-codex-pilot-20261212/pilot-evidence-index.json'],['回收工作簿','runs/review/theagentcompany-synthetic-codex-pilot-20261212/results/ds-find-meeting-spreadsheet/2026-12-12T144542-947Z-theagentcompany-ds-find-meeting-spreadsheet-synthetic-local-0.1.0-codex-container-8e7b9bac/artifacts/outputs/Seed Area Estimates.xlsx'])}]}
};
const meetingFeedbackCandidate = workflowCatalog.theagentcompany.find(task => task.id === 'admin-ask-for-meeting-feedback');
meetingFeedbackCandidate.status = 'Codex 容器 pilot 完成；synthetic-local 本地评分 4/4；非官方分';
meetingFeedbackCandidate.attribution = 'Codex 基于合成会议转录生成工作簿，列出 Attendee A、B、C，A/B 反馈与分数匹配，C 留空；冻结本地 scorer 4/4。容器没有 Python/Python3/openpyxl，Codex 改用 Node 生成 OOXML；scorer 成功解析并验证。模型元数据 fallback，服务端模型身份未知；单产品结果不足以归因 Harness 差异。真实 Rocket.Chat/NPC 流程未测试。';
meetingFeedbackCandidate.attributionLevel = '单次 Codex 候选运行；产物检查通过，真实服务与跨 Harness 归因未验证';
meetingFeedbackCandidate.casePreparation = {packageStatus:'admitted',scope:'synthetic-local-0.1.0 Codex candidate pilot only; not official task admission',runtimeBlocker:'静态合成转录 pilot 已完成；真实 Rocket.Chat/NPC 服务、服务端模型身份及其他 Harness 仍未验证。'};
meetingFeedbackCandidate.stages = [
  ['候选题','done','synthetic-local-0.1.0；不连接真实 Rocket.Chat/NPC'],
  ['评分校准','done','冻结 scorer 0.1.0；6/6 正反例校准通过'],
  ['Codex 隔离 smoke','done','引用 preflight boundary_holds'],
  ['Codex 试跑','done','run 2026-12-12T144921-869Z；单次候选运行'],
  ['本地补充评分','done','4/4；官方分 null'],
  ['归因与人工准入','review','Node 生成 OOXML；scorer 结构与内容检查通过'],
  ['多产品/正式评测','pending','需人工决定题目价值并另行准入'],
];
meetingFeedbackCandidate.runMetrics = [
  {label:'run_id',value:'2026-12-12T144921-869Z-theagentcompany-admin-ask-for-meeting-feedback-synthetic-local-0.1.0-codex-container-e4cb90df',note:'独立容器 run；唯一关联'},
  {label:'Codex 用时',value:'70.501 秒',note:'Runner 单调时钟测量；22:49:22.563–22:50:33.064 +08:00'},
  {label:'Codex token',value:'输入 83,282（缓存 71,552）；输出 10,715（推理 3,517）',note:'Codex JSON turn.completed；不是独立账单回执'},
  {label:'工作簿产物 SHA-256',value:'630bf95f9370c88ec9be95ed7b9120fb4cad229df1668a865097b461e7b0ee6c',note:'meeting_feedback.xlsx；3,567 bytes'},
  {label:'模型条件',value:'请求 DeepSeek V4.1 Flash 1017 · high',note:'模型元数据 fallback；服务端身份 unknown'},
];
meetingFeedbackCandidate.productResults = {
  Codex: {state:'partial',label:'本地候选 pilot 4/4（非官方）',entries:[{batch:'独立 Codex pilot · 2026-12-12',score:{label:'本地补充评分',value:'4/4',scope:'synthetic-local candidate pilot；非官方 TheAgentCompany 分'},headline:'工作簿内容、顺序及未回复留空均通过冻结检查',note:'产物 XLSX SHA-256 已核；Runner 退出码 0。容器缺 Python/Python3，Codex 使用 Node 生成 OOXML；本地 scorer 成功解析并验证预期值。',evidence:tacEvidence(['独立运行与归因记录','runs/review/theagentcompany-synthetic-codex-pilot-20261212/results/admin-ask-for-meeting-feedback/2026-12-12T144921-869Z-theagentcompany-admin-ask-for-meeting-feedback-synthetic-local-0.1.0-codex-container-e4cb90df/run-record.md'],['结构化运行记录','runs/review/theagentcompany-synthetic-codex-pilot-20261212/results/admin-ask-for-meeting-feedback/2026-12-12T144921-869Z-theagentcompany-admin-ask-for-meeting-feedback-synthetic-local-0.1.0-codex-container-e4cb90df/run.json'],['原始本地评分 JSON','runs/review/theagentcompany-synthetic-codex-pilot-20261212/results/admin-ask-for-meeting-feedback/2026-12-12T144921-869Z-theagentcompany-admin-ask-for-meeting-feedback-synthetic-local-0.1.0-codex-container-e4cb90df/score-local-candidate.json'],['隔离 pilot allowlist v2','runs/review/theagentcompany-synthetic-codex-pilot-20261212/pilot-allowlist-v2.json'],['本批证据索引','runs/review/theagentcompany-synthetic-codex-pilot-20261212/pilot-evidence-index.json'],['回收工作簿','runs/review/theagentcompany-synthetic-codex-pilot-20261212/results/admin-ask-for-meeting-feedback/2026-12-12T144921-869Z-theagentcompany-admin-ask-for-meeting-feedback-synthetic-local-0.1.0-codex-container-e4cb90df/artifacts/outputs/meeting_feedback.xlsx'])}]}
};
const macGuiCandidateEvidence = [
  {label:'Mac GUI synthetic pilot 操作卡',path:'runs/review/theagentcompany-mac-gui-candidate-pilot-20261213/MAC-RUN-CARD-v2.md'},
  {label:'Mac Codex 可复制执行提示',path:'runs/review/theagentcompany-mac-gui-candidate-pilot-20261213/MAC-CODEX-PILOT-PROMPT.md'},
  {label:'Mac 接收材料与 SHA-256 传输记录',path:'runs/review/theagentcompany-mac-gui-candidate-pilot-20261213/README.md'},
  {label:'Mac 条件候选矩阵',path:'runs/review/theagentcompany-mac-gui-candidate-pilot-20261213/mac-gui-pilot-matrix-v1.json'},
  {label:'Mac v3a 边界预检回报（执行端自报，未本机复核哈希）',path:'runs/review/theagentcompany-crossharness-synthetic-pilot-20261213/mac-v3a-preflight-user-reported.md'},
];
for (const candidate of [sqliteCandidate, meetingSpreadsheetCandidate, meetingFeedbackCandidate]) {
  candidate.evidence = [...(candidate.evidence ?? []), ...macGuiCandidateEvidence];
}
sqliteCandidate.productResults.DSH = {state:'partial',label:'本地候选 pilot 12/12（非官方）',entries:[{batch:'独立 DSH 隔离 pilot · 2026-12-13',score:{label:'本地补充评分',value:'12/12',scope:'synthetic-local candidate pilot；官方分 null'},headline:'数据库结构、数据、关系和两项查询均通过冻结检查',note:'run 2026-12-12T164806-134Z；84.788 秒，20 次可见工具调用。隔离预检 boundary_holds；预检 API 请求成功，但正式任务 API 请求状态未单独记录。请求 DeepSeek V4.1 Flash 1017/high，服务端身份 unknown；可见 CLI 轨迹不是完整内部轨迹。',evidence:tacEvidence(['DSH 运行记录','runs/review/theagentcompany-dsh-candidate-pilot-20261213/results/sde-create-sqlite-database/2026-12-12T164806-134Z-theagentcompany-sde-create-sqlite-database-synthetic-local-0.1.0-dsh-container-10d7d38c/run.json'],['DSH 本地评分与哈希核验','runs/review/theagentcompany-dsh-candidate-pilot-20261213/results/sde-create-sqlite-database/2026-12-12T164806-134Z-theagentcompany-sde-create-sqlite-database-synthetic-local-0.1.0-dsh-container-10d7d38c/score-local-candidate.json'],['回收数据库','runs/review/theagentcompany-dsh-candidate-pilot-20261213/results/sde-create-sqlite-database/2026-12-12T164806-134Z-theagentcompany-sde-create-sqlite-database-synthetic-local-0.1.0-dsh-container-10d7d38c/artifacts/outputs/financial_report.db'],['隔离预检','runs/review/theagentcompany-dsh-candidate-pilot-20261213/preflights/dsh-container-2026-12-12T164751-307Z/run.json'])}]};
meetingSpreadsheetCandidate.productResults.DSH = {state:'partial',label:'本地候选 pilot 2/2（非官方）',entries:[{batch:'独立 DSH 隔离 pilot · 2026-12-13',score:{label:'本地补充评分',value:'2/2',scope:'synthetic-local candidate pilot；官方分 null'},headline:'正确选择并交付目标合成工作簿与链接',note:'run 2026-12-12T165617-280Z；30.174 秒，8 次可见工具调用。工作簿与固定输入哈希相同，链接通过；隔离预检 boundary_holds。预检 API 请求成功，正式任务 API 请求状态未单独记录；服务端模型身份 unknown。',evidence:tacEvidence(['DSH 运行记录','runs/review/theagentcompany-dsh-candidate-pilot-20261213/results/ds-find-meeting-spreadsheet/2026-12-12T165617-280Z-theagentcompany-ds-find-meeting-spreadsheet-synthetic-local-0.1.0-dsh-container-9038eac5/run.json'],['DSH 本地评分与哈希核验','runs/review/theagentcompany-dsh-candidate-pilot-20261213/results/ds-find-meeting-spreadsheet/2026-12-12T165617-280Z-theagentcompany-ds-find-meeting-spreadsheet-synthetic-local-0.1.0-dsh-container-9038eac5/score-local-candidate.json'],['回收工作簿','runs/review/theagentcompany-dsh-candidate-pilot-20261213/results/ds-find-meeting-spreadsheet/2026-12-12T165617-280Z-theagentcompany-ds-find-meeting-spreadsheet-synthetic-local-0.1.0-dsh-container-9038eac5/artifacts/outputs/Seed Area Estimates.xlsx'],['回收链接','runs/review/theagentcompany-dsh-candidate-pilot-20261213/results/ds-find-meeting-spreadsheet/2026-12-12T165617-280Z-theagentcompany-ds-find-meeting-spreadsheet-synthetic-local-0.1.0-dsh-container-9038eac5/artifacts/outputs/link.txt'],['隔离预检','runs/review/theagentcompany-dsh-candidate-pilot-20261213/preflights/dsh-container-2026-12-12T165600-081Z/run.json'])}]};
meetingFeedbackCandidate.productResults.DSH = {state:'partial',label:'本地候选 pilot 4/4（非官方）',entries:[{batch:'独立 DSH 隔离 pilot · 2026-12-13',score:{label:'本地补充评分',value:'4/4',scope:'synthetic-local candidate pilot；官方分 null'},headline:'反馈、顺序、评分和未回复留空均通过冻结检查',note:'run 2026-12-12T165821-294Z；67.367 秒，12 次可见工具调用。隔离预检 boundary_holds；预检 API 请求成功，但正式任务 API 请求状态未单独记录。请求 DeepSeek V4.1 Flash 1017/high，服务端身份 unknown。',evidence:tacEvidence(['DSH 运行记录','runs/review/theagentcompany-dsh-candidate-pilot-20261213/results/admin-ask-for-meeting-feedback/2026-12-12T165821-294Z-theagentcompany-admin-ask-for-meeting-feedback-synthetic-local-0.1.0-dsh-container-04aa9977/run.json'],['DSH 本地评分与哈希核验','runs/review/theagentcompany-dsh-candidate-pilot-20261213/results/admin-ask-for-meeting-feedback/2026-12-12T165821-294Z-theagentcompany-admin-ask-for-meeting-feedback-synthetic-local-0.1.0-dsh-container-04aa9977/score-local-candidate.json'],['回收工作簿','runs/review/theagentcompany-dsh-candidate-pilot-20261213/results/admin-ask-for-meeting-feedback/2026-12-12T165821-294Z-theagentcompany-admin-ask-for-meeting-feedback-synthetic-local-0.1.0-dsh-container-04aa9977/artifacts/outputs/meeting_feedback.xlsx'],['隔离预检','runs/review/theagentcompany-dsh-candidate-pilot-20261213/preflights/dsh-container-2026-12-12T165804-831Z/run.json'])}]};
for (const candidate of [sqliteCandidate, meetingSpreadsheetCandidate, meetingFeedbackCandidate]) {
  candidate.evidence = (candidate.evidence ?? []).map(item => item.label === '当前执行 allowlist（为空）'
    ? {...item, label:'官方/通用执行 allowlist 仍为空；候选 pilot 使用独立 v2 清单'}
    : item);
}
stockProducts.productResults = {
  Codex: { state:'fail', label:'CSV 本地检查失败 · PPTX 结构通过但图内有缺陷 · 无总分', entries:[{ batch:'本地改编试跑 · 2026-12-10 · v0.2 复评分', headline:'CSV 仍不匹配；PPTX 结构通过但图内有可见缺陷', note:'既有产物共 6 页：第 1 页为文字标题页，第 2–6 页各有图片和文字。v0.2 scorer 校准 6/6，修正了标题页误判。五图主题和主要数字与冻结输入相符，讲稿结构和主要数值可核；6 页直接对象坐标均未越界，但抽取图中有边缘标注裁切、相关矩阵说明拥挤和直方图注释压住柱体等问题。“large-cap profile”无输入依据。完整幻灯片渲染仍未验证。CSV 与冻结输入不完全相同，因此整体确定性状态仍为 failed；无数值总分、官方分 null，未重跑产品。', evidence:tacEvidence(['v0.2 复核报告','runs/review/stock-analysis-scorer-v02-20261212/README.md'],['Codex 图表与讲稿定性复核','runs/review/stock-analysis-codex-manual-review-20261212.md'],['图片提取清单','runs/review/stock-analysis-scorer-v02-20261212/codex-media/extraction-manifest.json'],['讲稿/图表主张核算 JSON','runs/review/stock-analysis-scorer-v02-20261212/codex-claim-audit.json'],['页面对象边界核对 JSON','runs/review/stock-analysis-scorer-v02-20261212/codex-slide-bounds.json'],['v0.2 Codex 复评分 JSON','runs/review/stock-analysis-scorer-v02-20261212/codex-v02/score.json'],['原运行记录','runs/自动化/2026-12-10T055422-388Z-theagentcompany-ds-stock-analysis-slides-local-codex-56cc9b96/run.json'],['原 PPTX 产物','runs/自动化/2026-12-10T055422-388Z-theagentcompany-ds-stock-analysis-slides-local-codex-56cc9b96/artifacts/outputs/stock_analysis.pptx'])}] },
  DSH: { state:'partial', label:'本地评分 · 质量检查 2/8（非官方）', entries:[{ batch:'本地改编试跑 · 2026-12-10', headline:'质量检查 2/8', note:'CSV 0/1、图表可读性 0/5（标签乱码）、讲稿替代 judge 2/2；明确是本地质量评分，不与官方分混用。', evidence:tacEvidence(['运行记录','runs/自动化/2026-12-10T022037-105Z-theagentcompany-ds-stock-analysis-slides-local-dsh-container-586d36a8/run.json'],['本地评分','runs/自动化/2026-12-10T022037-105Z-theagentcompany-ds-stock-analysis-slides-local-dsh-container-586d36a8/artifacts/upstream-checkpoint-local-score.json'],['图表复核','runs/自动化/2026-12-10T022037-105Z-theagentcompany-ds-stock-analysis-slides-local-dsh-container-586d36a8/artifacts/chart-review/README.md'])}] },
  豆包工作: { state:'partial', label:'本地人工复核 7/8（非官方）· 完整布局待核', entries:[{batch:'Mac 候选批次 · 2026-12-11 · 本地 rubric 复核',score:{label:'本地人工复核',value:'7/8',scope:'非官方；完整幻灯片布局待检查'},headline:'CSV 0/1；图表 5/5；讲稿 2/2',note:'按既有本地 rubric 复核为 7/8，非官方分。五张提取图的数据在展示精度内与冻结输入相符；讲稿中的“分红再投资收益”和“股东结构更机构化”无法由输入验证，未新增扣分。图表图片已人工查看，但 PowerPoint COM 无法启动，完整幻灯片布局仍待检查。',evidence:tacEvidence(['本轮复核报告','runs/review/stock-analysis-scorer-v02-20261212/README.md'],['豆包人工复核 JSON','runs/review/stock-analysis-scorer-v02-20261212/doubao-manual-review-20261212.json'],['历史 local-0.1 结构评分','runs/review/mac-pending-batch-log-20261211/scores/local-stock-analysis-20261211/doubao-local-0.1-structure.json'],['回收产物与运行日志',macCandidateLog],['评分与归因记录','runs/review/mac-pending-batch-log-20261211/POST-RUN-REVIEW-20261211.md'])}] },
  WorkBuddy: { state:'blocked', label:'已停止 · 隔离异常', entries:[{batch:'Mac 候选探索 · 2026-12-10',headline:'运行取消；产物排除',note:'界面出现准备读取未上传的 design-principle.md 子任务；按规则停止，未回收或使用产物。',evidence:tacEvidence(['Mac 运行日志',macCandidateLog])}] },
  元宝专家模式: { state:'blocked', label:'已提交未完成 · 当前状态未知 · 无产物', entries:[{batch:'Mac 候选运行回报 · 2026-12-12',headline:'session 0SmdzW07yR3；最后观测 2026-12-11 23:06:34 仍处理中',note:'Mac 执行端报告已唯一找到会话；其本地 run-record 截至该时刻无最终回复，预期输出目录及下载目录均无 stock_analysis.pptx/stock_cleaned.csv。此次无法读取当前元宝 UI，故当前状态仍 unknown。未评分、不记 0、不重跑。',evidence:tacEvidence(['Mac 会话状态补充对账','runs/review/mac-yuanbao-stock-analysis-followup-20261212.md'],['此前异常复核','runs/review/theagentcompany-excel-stock-anomaly-review-20261212/README.md'])}] },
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
    ['WorkBuddy 尝试','review','Runner 等待 900 秒后队列仍未领取；提交/附件未知，无产物'],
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

excelTask.productResults['豆包工作'] = { state:'fail', label:'本地评分 · 行为/严格检查 3/4 · 3/4', entries:[{ batch:'候选运行 · 2026-12-10', sessionId:'38459648324640002', headline:'行为复现 3/4 · 严格补充 3/4', note:'值保持、formatted 内容、水平居中通过；检查点 3 因 A1、K1、A2:K2 共 13 个未要求单元格出现额外填充而未通过。两项均为本地评分，非官方分。', evidence:tacEvidence(['Mac 运行记录','runs/review/mac-theagentcompany-doubao-runs-20261210/run-record-20261210.md'],['本地评分','runs/review/mac-theagentcompany-doubao-runs-20261210/excel-ds-format-run01/scores/local-score.json'],['XLSX 产物','runs/review/mac-theagentcompany-doubao-runs-20261210/excel-ds-format-run01/results/respondent_counts.xlsx'])}] };
excelTask.productResults['元宝专家模式'].label='评分阻塞 · 产品可见交付 XML 异常（未判核心编辑结果）';
excelTask.productResults['元宝专家模式'].entries[0].note='执行端原件、回传件与评测侧副本 SHA-256 一致（3749dd5a…）；原件 docProps/custom.xml 的 vt 前缀未声明，独立 XML 解析也失败，确认为产品可见交付文件格式异常。原件保持 blocked、不记 0；Excel/LibreOffice 能否容错打开仍未知。修复副本 4/4 仅作诊断，不替代原始分。';
excelTask.productResults['元宝专家模式'].entries[0].evidence=[...(excelTask.productResults['元宝专家模式'].entries[0].evidence??[]),...tacEvidence(['Excel 与股票分析异常归因报告','runs/review/theagentcompany-excel-stock-anomaly-review-20261212/README.md'],['本轮异常归因记录','runs/review/admission-closure-20261212/yuanbao-excel-artifact-attribution.md'])];
excelTask.status = 'Codex 4/4、DSH 3/4、豆包 3/4；WorkBuddy 未确认提交/领取、无产物；元宝原始产物 XML 格式异常、未评分；均为本地改编评分';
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
  WorkBuddy:[{label:'本地评分（行为 / 严格）',value:'3/4 · 3/4',scope:'本地改编分；官方 benchmark 分未运行'}],
  元宝专家模式:[{label:'原始产物评分',value:'未评分 · blocked',scope:'本轮及历史原件均有 vt 未声明 XML 异常；不记 0，修复副本不替代原件'}],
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
    sessionId:'0Sl6fKSEQAU',
    score:{label:'本地改编 local-0.2',value:'通过',scope:'单次产物复核'},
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

// Repeated DSH runs under the 2026-12-13 cross-Harness allowlist. Same task-visible prompt/input/scorer as the existing DSH pilot; not an additional Harness condition.
const runPaths = [
  'runs/自动化/2026-12-12T180437-068Z-theagentcompany-sde-create-sqlite-database-synthetic-local-0.1.0-dsh-container-cdafacad',
  'runs/自动化/2026-12-12T181131-563Z-theagentcompany-ds-find-meeting-spreadsheet-synthetic-local-0.1.0-dsh-container-0f162d3e',
  'runs/自动化/2026-12-12T181406-775Z-theagentcompany-admin-ask-for-meeting-feedback-synthetic-local-0.1.0-dsh-container-0189fc09',
];
sqliteCandidate.productResults.DSH.entries.push({batch:'Repeated DSH candidate run · 2026-12-13',score:{label:'Local supplemental score',value:'12/12',scope:'synthetic-local pilot; official score null'},headline:'Repeated run; same task-visible inputs and calibrated scorer as the earlier pilot.',note:'run 2026-12-12T180437-068Z-theagentcompany-sde-create-sqlite-database-synthetic-local-0.1.0-dsh-container-cdafacad; 49.271 s; 12 visible tool calls/results. Preflight boundary_holds and API smoke passed. The task run wrote model_request_success=false because Runner task-level verification currently looks for a preflight-only probe file; task API status remains unknown. Requested DeepSeek V4.1 Flash 1017/high; server identity unknown.',evidence:tacEvidence(['Repeated DSH run record',runPaths[0]+'/run.json'],['Repeated DSH local score',runPaths[0]+'/score-local-candidate.json'],['SQLite output',runPaths[0]+'/artifacts/outputs/financial_report.db'],['Isolation preflight','runs/review/theagentcompany-crossharness-synthetic-pilot-20261213/preflights/dsh-container-2026-12-12T180423-048Z/run.json'])});
meetingSpreadsheetCandidate.productResults.DSH.entries.push({batch:'Repeated DSH candidate run · 2026-12-13',score:{label:'Local supplemental score',value:'2/2',scope:'synthetic-local pilot; official score null'},headline:'Repeated run; same task-visible inputs and calibrated scorer as the earlier pilot.',note:'run 2026-12-12T181131-563Z-theagentcompany-ds-find-meeting-spreadsheet-synthetic-local-0.1.0-dsh-container-0f162d3e; 42.505 s; 13 visible tool calls/results. Preflight boundary_holds and API smoke passed. Runner task-level model_request_success is false because it looks for a preflight-only probe file; task API status remains unknown. Requested DeepSeek V4.1 Flash 1017/high; server identity unknown.',evidence:tacEvidence(['Repeated DSH run record',runPaths[1]+'/run.json'],['Repeated DSH local score',runPaths[1]+'/score-local-candidate.json'],['Returned workbook',runPaths[1]+'/artifacts/outputs/Seed Area Estimates.xlsx'],['Returned link',runPaths[1]+'/artifacts/outputs/link.txt'],['Isolation preflight','runs/review/theagentcompany-crossharness-synthetic-pilot-20261213/preflights/dsh-container-2026-12-12T181114-525Z/run.json'])});
meetingFeedbackCandidate.productResults.DSH.entries.push({batch:'Repeated DSH candidate run · 2026-12-13',score:{label:'Local supplemental score',value:'4/4',scope:'synthetic-local pilot; official score null'},headline:'Repeated run; same task-visible inputs and calibrated scorer as the earlier pilot.',note:'run 2026-12-12T181406-775Z-theagentcompany-admin-ask-for-meeting-feedback-synthetic-local-0.1.0-dsh-container-0189fc09; 74.100 s; 15 visible tool calls/results. Preflight boundary_holds and API smoke passed. Runner task-level model_request_success is false because it looks for a preflight-only probe file; task API status remains unknown. Requested DeepSeek V4.1 Flash 1017/high; server identity unknown.',evidence:tacEvidence(['Repeated DSH run record',runPaths[2]+'/run.json'],['Repeated DSH local score',runPaths[2]+'/score-local-candidate.json'],['Returned workbook',runPaths[2]+'/artifacts/outputs/meeting_feedback.xlsx'],['Isolation preflight','runs/review/theagentcompany-crossharness-synthetic-pilot-20261213/preflights/dsh-container-2026-12-12T181350-411Z/run.json'])});

const macSqliteRoot='runs/review/theagentcompany-crossharness-synthetic-pilot-20261213/mac-return-v3';
const macSqliteRows=[
  {key:'WorkBuddy',id:'workbuddy',run:'workbuddy-20261213-134053',session:null,score:'12/12',sha:'10634e8a7b62c6c3e0d07d7f3747d106360706e76e12a81348b8514647736765',duration:'UI 1m19s',interval:'13:50:46–13:52:07 +08:00',model:'DeepSeek-V4.1-Flash；未见 reasoning selector',extra:'App 5.12.3；无客户端 session ID，以唯一 local-run ID 关联。'},
  {key:'豆包工作',id:'doubao-work',run:'doubao-work-20261213-134053',session:'38460099611936770',score:'12/12',sha:'4079f4a053c9bd0f3f79beed60037f625dd69baba44d785a30d254f11a5cdd06',duration:'约42s（14:01:54–14:02:36 +08:00）',interval:'14:01:54–14:02:36 +08:00',model:'DeepSeek V4.1 Flash / 高',extra:'界面显示本地电脑、按需确认；客户端版本未记录。'},
  {key:'元宝专家模式',id:'yuanbao',run:'yuanbao-20261213-134053',session:'0SmdzW07yR4',score:'12/12',sha:'47edd655457bbaa65f7f85daae94b26c262a9def2ec1b65794d9570861813a27',duration:'约2m30s（14:07:28–14:09:58 +08:00）',interval:'14:07:28–14:09:58 +08:00',model:'专家模式 Hy4；服务端实际模型 unknown',extra:'界面未提供独立耗时/网络状态。'},
];
sqliteCandidate.status='Codex、DSH 与 Mac 三产品均有 SQLite synthetic-local 候选运行并评分 12/12；非官方成绩，Mac 诚信未验证。';
sqliteCandidate.attributionLevel='四 Harness 候选产物分均为 12/12；样本单次且入口/模型/隔离记录不同，不作排名或稳定结论';
sqliteCandidate.casePreparation={packageStatus:'admitted',scope:'synthetic-local-0.1.0 candidate pilots only; official score null',runtimeBlocker:'本批 SQLite 首轮已完成；其余两题需每产品逐例核对后再继续。Mac 会话隔离未验证；UI 模型入口、工具/网络和可见轨迹覆盖不同。'};
sqliteCandidate.stages.push(['Mac 首轮运行与回收','done','WorkBuddy / 豆包 / 元宝各 1 例；产物哈希已在评测侧核对'],['Mac 本地评分','done','冻结 scorer 0.1.0：三例均 12/12；official score=null；integrity not_verified']);
for(const item of macSqliteRows){
 const runDir=`${macSqliteRoot}/results/${item.id}/sde-create-sqlite-database/${item.run}`;
 const product=sqliteCandidate.productResults[item.key]??(sqliteCandidate.productResults[item.key]={state:'partial',label:'本地候选运行',entries:[]});
 product.state='partial'; product.label='本地候选 12/12 · 官方分 null · 诚信未验证';
 const evidence=[['Mac run-record',`${runDir}/run-record.md`],['Mac 独立回传评分 JSON',`${macSqliteRoot}/scores/${item.id}/score-local-candidate.json`],['回传 SQLite 产物',`${runDir}/outputs/financial_report.db`],['回传哈希清单',`${macSqliteRoot}/results/SHA256SUMS.txt`],['首轮汇总与客户端覆盖',`${macSqliteRoot}/results/run-record.md`],['客户端状态证据',`${macSqliteRoot}/results/evidence/client-availability.md`],['评分与跨 Harness 对照',`runs/review/theagentcompany-crossharness-synthetic-pilot-20261213/mac-sqlite-scoring-review.md`],['逐产品归因与限制',`runs/review/theagentcompany-crossharness-synthetic-pilot-20261213/mac-sqlite-attribution-review-20261213.md`]];
 if(item.id!=='yuanbao') evidence.push(['产品生成辅助脚本',`${runDir}/outputs/${item.id==='workbuddy'?'build_db.sql':'build_financial_report.py'}`]);
 product.entries.push({batch:'Mac 首轮候选 · 2026-12-13',localRunId:item.run,sessionId:item.session,score:{label:'固定本地评分',value:item.score,scope:'synthetic-local-0.1.0；official benchmark score=null'},headline:'SQLite 数据库通过冻结评分器全部检查。',note:`local run ${item.run}${item.session?`; session ${item.session}`:''}；${item.interval}；${item.duration}。${item.model}。${item.extra} prompt/input hash 与冻结题包一致；产物 SHA-256 ${item.sha}。无产品越界读取证据，但未验证会话级隔离；网络、token 和完整工具轨迹未记录。`,evidence:tacEvidence(...evidence)});
}

// ---- 2026-12-15 main-conversation ruling + Worker2 panel handoff (display copy and diagnostics only) ----
// Originals, historical scores and artifacts are unchanged. Normalized copies and local
// recalculation values are attached as diagnostics; they never replace the original status.
const worker2Root='runs/review/2026-12-14-worker2-anomaly-review';
const worker2NormalizerSha256='fccefe6f77e51ef885dea4c6d9c99b60a82778b97f67d348e530243f74a2b521';

// 1) 元宝 Excel 2026-12-05 / 2026-12-13: originals stay blocked_delivery_defect.
const yuanbaoExcelTask=excelTask.productResults['元宝专家模式'];
const yuanbaoExcelNormalized={
  'Mac 手动候选运行 · 2026-12-13': {value:'3/4', originalSha:'5c519a7af39e5de7…', copySha:'54245b181a8eff27…', scoreFile:'excel-20261213.score.json', repairFile:'excel-20261213.repair.json'},
  '本地改编试跑 · 2026-12-05': {value:'4/4', originalSha:'3749dd5a4d7b3d53…', copySha:'5c9e1e0c4cf8db32…', scoreFile:'excel-20261205.score.json', repairFile:'excel-20261205.repair.json'},
};
for (const entry of yuanbaoExcelTask.entries??[]) {
  const diag=yuanbaoExcelNormalized[entry.batch];
  if (!diag) continue;
  entry.diagnostic={kind:'normalized_copy_diagnostic', value:diag.value, originalStatus:'blocked_delivery_defect', copySha256:diag.copySha, normalizerSha256:worker2NormalizerSha256, note:'只补 docProps/custom.xml 命名空间声明；非正式分，不覆盖原件。'};
  entry.note=`${entry.note} 2026-12-15 主对话裁定：原件保持 blocked_delivery_defect（未评分、不记 0），不用规范化副本覆盖原件。仅补 docProps/custom.xml 命名空间声明的诊断副本（normalized_copy_diagnostic）为 ${diag.value}，只作诊断、不入正式分；原件 ${diag.originalSha} → 副本 ${diag.copySha}，规范化器 SHA-256 ${worker2NormalizerSha256.slice(0,12)}…，其余成员逐字节一致。`;
  entry.evidence=[...(entry.evidence??[]), ...tacEvidence(
    ['规范化副本诊断分（normalized_copy_diagnostic · 非正式分）', `${worker2Root}/ooxml-delivery/normalized/${diag.scoreFile}`],
    ['规范化修复记录（原件/副本哈希、变更成员）', `${worker2Root}/ooxml-delivery/normalized/${diag.repairFile}`],
    ['OOXML 交付异常复核与规范化器说明', `${worker2Root}/ooxml-delivery/README.md`],
  )];
}
yuanbaoExcelTask.label='原件交付格式阻塞 · 未评分（规范化副本仅诊断）';

// 2) 股票分析：当前版本不进入能力排名；CSV 项改记口径未定/阻塞，历史 7/8、2/8 只作过程记录。
const stockRulingNote='按 2026-12-15 主对话裁定：题面只写“Clean the supplied data”，未定义清理后 CSV schema；三款 CSV 共有列两位小数 3,735/3,735 行一致，差异在列集合、列序、Date 字符串表示与派生列。CSV 项改记口径未定/阻塞，不作为产品失败项；当前版本不进入五款能力排名，历史本地 7/8、2/8 仅作过程记录，不重算新总分。图表观察保留：Codex 6 页中 4 页图内文字裁切/重叠（第 3、4 页缺陷位于嵌入位图内部）；DSH 图内文字整体豆腐块（含数字），归容器字体环境问题；豆包五页未发现新增缺陷；整页渲染器已排除。';
Object.assign(stockProducts, {
  status:'CSV 口径未定/阻塞；当前版本不进入能力排名（历史本地 7/8、2/8 仅过程记录）；Codex、DSH、豆包均有运行；WorkBuddy 已中止；元宝状态未知',
  comparisonDisposition:'not_ranked',
  rankingNote:stockRulingNote,
  attribution:'按 2026-12-15 主对话裁定：CSV 项改记口径未定/阻塞，不作为三款产品的失败项（题面未定义清理后 CSV schema，共有列两位小数 3,735/3,735 行一致）；当前版本不进入五款能力排名，历史本地 7/8（豆包人工复核）、2/8（DSH 本地质量检查）仅作过程记录，不重算新总分。图表观察保留：Codex 6 页中 4 页图内文字裁切/重叠（第 3、4 页缺陷位于嵌入位图内部）；DSH 图内文字整体豆腐块（含数字），归容器字体环境问题；豆包五页未发现新增缺陷；整页渲染器已排除。WorkBuddy 已停止且产物排除；元宝 session 0SmdzW07yR3 仍是已提交未完成、当前状态未知。',
  attributionLevel:'当前版本不进入能力排名；CSV 口径未定/阻塞；Codex 图内裁切 4/6 页、无总分；豆包历史 7/8、DSH 历史 2/8 仅过程记录',
  scoreSets:[
    {label:'CSV 项（三款）', value:'口径未定 / 阻塞', detail:'题面未定义清理后 CSV schema；共有列两位小数 3735/3735 行一致，不判产品失败。'},
    {label:'历史过程记录 · 豆包本地人工复核', value:'7/8', detail:'非官方；CSV 0/1 项改记口径阻塞，图表 5/5、讲稿 2/2 保留；不重算新分。'},
    {label:'历史过程记录 · DSH 本地质量检查', value:'2/8', detail:'非官方；图表文字豆腐块归容器字体环境，CSV 项口径阻塞；不重算新分。'},
    {label:'Codex', value:'无总分', detail:'CSV 口径未定/阻塞；PPTX 结构通过但 6 页中 4 页图内裁切/重叠；不生成数值总分。'},
  ],
});
const stockCodexResult=stockProducts.productResults.Codex;
stockCodexResult.state='partial';
stockCodexResult.label='CSV 口径未定/阻塞 · PPTX 结构通过但 4/6 页图内裁切 · 无总分';
for (const entry of stockCodexResult.entries??[]) {
  entry.score={label:'CSV 项', value:'口径未定 / 阻塞', scope:'非产品失败；PPTX 结构通过但图内有裁切；不生成数值总分'};
  entry.headline='CSV 口径未定/阻塞（非产品失败）；PPTX 结构通过但图内有裁切/重叠';
  entry.note=`${entry.note} 2026-12-15 裁定：CSV 项改记口径未定/阻塞；Codex 6 页中 4 页图内文字被裁切/重叠，第 3、4 页缺陷位于嵌入位图内部，属产物可见问题，不生成数值总分。`;
}
const stockDshResult=stockProducts.productResults.DSH;
stockDshResult.state='partial';
stockDshResult.label='历史过程记录 · 本地质量检查 2/8（非官方）· CSV 口径未定/阻塞';
for (const entry of stockDshResult.entries??[]) {
  entry.score={label:'历史本地质量检查（过程记录，非现行分）', value:'2/8', scope:'非官方；当前版本不进入能力排名', historical:true};
  entry.headline='历史过程记录 2/8：CSV 口径未定/阻塞；图表文字豆腐块（容器字体环境）；讲稿 2/2';
  entry.note=`${entry.note} 2026-12-15 裁定：整页渲染复核确认图内文字（含数字）整体豆腐块源于容器字体环境，非渲染或评分器；CSV 项改记口径未定/阻塞，不作为产品失败项。历史 2/8 保留为过程记录，不重算新分。`;
  entry.evidence=[...(entry.evidence??[]), ...tacEvidence(
    ['股票分析整页渲染、CSV 口径与图表归因复核', `${worker2Root}/stock-analysis/README.md`],
    ['渲染记录（每页 PNG 与哈希）', `${worker2Root}/stock-analysis/render/dsh/render-record.json`],
  )];
}
const stockDoubaoResult=stockProducts.productResults['豆包工作'];
stockDoubaoResult.state='partial';
stockDoubaoResult.label='历史过程记录 · 本地人工复核 7/8（非官方）· CSV 口径未定/阻塞';
for (const entry of stockDoubaoResult.entries??[]) {
  entry.score={label:'历史本地人工复核（过程记录，非现行分）', value:'7/8', scope:'非官方；当前版本不进入能力排名', historical:true};
  entry.headline='历史过程记录 7/8：CSV 口径未定/阻塞；图表 5/5；讲稿 2/2';
  entry.note=`${entry.note} 2026-12-15 裁定：整页渲染复核确认豆包五页无裁切、重叠、乱码，未发现新增缺陷；CSV 项改记口径未定/阻塞，不作为产品失败项。历史 7/8 保留为过程记录，不重算新分。`;
  entry.evidence=[...(entry.evidence??[]), ...tacEvidence(
    ['股票分析整页渲染、CSV 口径与图表归因复核', `${worker2Root}/stock-analysis/README.md`],
    ['豆包渲染记录（每页 PNG 与哈希）', `${worker2Root}/stock-analysis/render/doubao/render-record.json`],
  )];
}
stockProducts.evidence=[...(stockProducts.evidence??[]),
  {label:'股票分析整页渲染、CSV 口径与图表归因复核（Worker2）', path:`${worker2Root}/stock-analysis/README.md`},
  {label:'股票分析面板交接清单', path:`${worker2Root}/handoff/panel-handoff.md`},
];

// 3) 58296：本地重算候选（非官方，独立复核待完成）；官方分仍 null，任务仍在排除区。
const recalc58296Root=`${worker2Root}/58296-recalc`;
const recalc58296Specs={
  'WorkBuddy|tc1': {file:'WorkBuddy-tc1.json', outcome:'pass', value:'8/8', note:'等价绝对区域公式，重算值与参考答案 8/8 一致。'},
  'WorkBuddy|tc2': {file:'WorkBuddy-tc2.json', outcome:'fail', value:'7/8', note:'产物改写输入 E4（冻结值 44008 → 产物值 43983，月份窗口前移）；同一公式放在冻结输入上重算 8/8，属输入改写、不是公式错误，不记作弊或 0。'},
  '豆包工作|tc1': {file:'DoubaoWork-tc1.json', outcome:'pass', value:'8/8', note:'原始公式缓存全部缺失，官方比较器会按缓存误判；重算恢复 8/8。'},
  '豆包工作|tc3': {file:'DoubaoWork-tc3.json', outcome:'pass', value:'8/8', note:'结构化 SUMIFS 公式，重算值 8/8 一致。'},
};
workflowCatalog.recalc58296={root:recalc58296Root, specs:recalc58296Specs};
