// Shared curated SpreadsheetBench record mapping.
function records() {
  const rows = [];

  for (const task of data.tasks) {
    for (const instance of task.instances ?? []) {
      const fields = ['product', 'instance', 'raw', 'report', 'run', 'reason', 'runid', 'time', 'tokens', 'model', 'boundary', 'evidence'];
      rows.push({
        task,
        ...Object.fromEntries(fields.map((key, index) => [key, instance[index]])),
        scope: instance[12],
        formal: instance[13],
      });
    }
  }

  for (const task of data.tasks.filter(item => ['115-31', '160-6'].includes(item.id))) {
    const sourceRows = task.id === '115-31' ? pilotRows.slice(0, 3) : pilotRows.slice(3);
    for (const row of sourceRows) {
      const instanceNumber = row[1].slice(-1);
      const runId = task.id === '115-31'
        ? ({ tc1:'2026-12-08T065058-122Z-spreadsheetbench-115-31-tc1-codex-container-932eb43f', tc2:'2026-12-08T065350-344Z-spreadsheetbench-115-31-tc2-codex-container-6da64494', tc3:'2026-12-08T065801-176Z-spreadsheetbench-115-31-tc3-codex-container-2048c6a9' })[row[1]]
        : ({ tc1:'2026-12-08T070029-797Z-spreadsheetbench-160-6-tc1-codex-container-e55b568e', tc2:'2026-12-08T070409-930Z-spreadsheetbench-160-6-tc2-codex-container-11bef737', tc3:'2026-12-08T070858-673Z-spreadsheetbench-160-6-tc3-codex-container-a1cec9bd' })[row[1]];
      const runFolder = `runs/isolated/spreadsheetbench-openai-workstation-prep-20261208/results/${runId}`;
      const outputName = task.id === '160-6' && instanceNumber !== '1'
        ? `160-6_\${i}_output.xlsx`
        : `${task.id}_${instanceNumber}_output.xlsx`;
      rows.push({
        task, product: row[0], instance: row[1], raw: row[2], report: 'unknown',
        run: row[4], reason: row[5], runid: runId, time: row[7], tokens: row[8],
        model: row[9], boundary: row[10],
        evidence: `runs/review/candidate-pilot-20261208/scores/${task.id}-${row[1]}-score.json`,
        runEvidence: `${runFolder}/run.json`,
        outputEvidence: `${runFolder}/workspace/outputs/${outputName}`,
        historyEvidence: 'runs/review/candidate-pilot-20261208/README.md', pilot: true,
      });
    }
  }

  for (const [id, instance, raw, seconds, tokens] of expandedPilotRows) {
    if (id === '565-19') continue; // Historical rows remain in data.js; the corrected trial set is listed below.
    const task = data.tasks.find(item => item.id === id);
    const archive = `runs/isolated/spreadsheetbench-eight-task-codex-pilot-20261208/results/${id}/${instance}`;
    rows.push({
    task, product: 'Codex', instance, raw, report: ['239-25','269-43','283-7'].includes(id) ? 'unknown' : raw, run: 'completed / collected',
      reason: id === '565-19' && instance === 'tc1'
        ? '官方单例评分失败，detail 为空。产物读回显示 D1:E1 为 Copenhagen / John，数据相对官方 D2:E12 整体上移一行；Codex 最终文字称标题保留，与产物冲突。校准显示参考答案通过、空跑和改单格错误失败。'
        : '官方比较器单例评分通过；Codex 选题试跑，不计入正式比较。',
      runid: `${id} ${instance}`, time: `${seconds.toFixed(1)}秒`, tokens,
      model: 'Codex CLI 0.172.0；请求 deepseek-v4.1-flash-1017 / reasoning high；服务端模型身份未知。',
      boundary: 'ChatAnywhere Responses API；隔离容器预检通过，答案与评分器未挂载；联网受限。轨迹为 CLI 可见事件，不是模型内部推理轨迹。',
      evidence: `runs/isolated/spreadsheetbench-eight-task-codex-pilot-20261208/scores/${id}-${instance}-score.json`,
      calibration: id === '565-19'
        ? 'runs/review/spreadsheetbench-eight-task-selection-20261208/calibration/565-19/calibration.json'
        : null,
      archive, pilot: true,
    });
  }

  for (const [instance, raw, seconds, runid] of corrected565PilotRows) {
    const task = data.tasks.find(item => item.id === '565-19');
    const runFolder = `runs/isolated/spreadsheetbench-565-19-corrected-codex-pilot-20261209/results/${runid}`;
    const index = instance.slice(-1);
    rows.push({
    task, product: 'Codex', instance, raw, report: 'unknown', run: 'completed / collected', runid,
      time: `${seconds}秒`, tokens: '未记录',
      reason: '修订提示明确保留 D1:E1 表头并从 D2 开始，官方单例比较通过，产物已回收。旧提示 tc1 失败仍保留；初次新配置运行因未给实例输出文件名而未自动回收、未评分，之后补齐路径完成本组三例。',
      model: 'Codex CLI 0.172.0；请求 deepseek-v4.1-flash-1017 / reasoning high；服务端模型身份未知。',
      boundary: 'ChatAnywhere Responses API；隔离容器预检通过，答案与评分器未挂载；受限网络；仅有 CLI 可见事件，不含模型内部轨迹。',
      evidence: `runs/isolated/spreadsheetbench-565-19-corrected-codex-pilot-20261209/results/scores/tc${index}-score.json`,
      promptEvidence: `runs/isolated/spreadsheetbench-565-19-corrected-codex-pilot-20261209/staging/cases/candidates/565-19-revised/tc${index}/prompt.md`,
      calibration: 'runs/review/spreadsheetbench-eight-task-selection-20261208/calibration/565-19/calibration.json',
      historyEvidence: 'runs/review/spreadsheetbench-codex-pilot-attribution-2026-12-09.md',
      archive: runFolder, pilot: true,
    });
  }

  for (const [id, instance, raw, seconds, tokens, runid] of discriminationPilotRows) {
    if (id === '177-6') continue; // Superseded in the main view by the revised-prompt trial; the earlier prompt remains linked as history.
    const task = data.tasks.find(item => item.id === id);
    const archive = `runs/isolated/spreadsheetbench-discrimination-pilot-20261208/results/run-records/${runid}`;
    const detail = instance === 'tc1' || instance === 'tc3'
        ? '官方单例通过；本地 OOXML 对照发现 C 列有微小浮点存储尾差，官方 evaluator 按两位小数比较。tc3 最终回复提及的 .bas 文件未回收，不能视为已交付。'
        : '官方单例通过；56 行的值与参考答案一致，顺序正确。Codex 选题试跑，不计正式比较。';
    rows.push({
      task, product: 'Codex', instance, raw, report: raw, run: 'completed / collected',
      reason: detail, runid, time: `${seconds.toFixed(1)}秒`, tokens,
      model: 'Codex CLI 0.172.0；请求 deepseek-v4.1-flash-1017 / reasoning high；服务端模型身份未知。',
      boundary: 'ChatAnywhere Responses API；隔离容器预检通过，答案与评分器未挂载；联网受限。轨迹为 CLI 可见事件，不是模型内部推理轨迹。',
      evidence: `runs/isolated/spreadsheetbench-discrimination-pilot-20261208/results/scores/${id}-${instance}-score.json`,
      archive, pilot: true,
    });
  }

  for (const [instance, raw, seconds, runid] of revised177PilotRows) {
    const task = data.tasks.find(item => item.id === '177-6');
    rows.push({
      task, product: 'Codex', instance, raw, report: 'unknown', run: 'completed / collected', runid,
      time: `${seconds}秒`, tokens: '未记录',
      reason: 'Runner 执行完成且产物已回收；官方单例比较失败。只读逐格核查显示该例 9 格为产物空白、参考答案数值 0，源月格仅含 NBSP。旧提示归因记录可查看相反方向的空白/零差异。参考答案口径待核，不能当作产品能力失败。',
      model: 'Codex CLI；请求 deepseek-v4.1-flash-1017 / reasoning high；服务端实际模型与推理档位未知。',
      boundary: 'ChatAnywhere Responses API；隔离临时工作区；答案未进入产品运行。记录未验证隔离策略在运行时的强制效果。',
      evidence: `runs/isolated/spreadsheetbench-177-6-revised-codex-pilot-20261209/scores/${instance}/score-raw.json`,
      promptEvidence: `runs/isolated/spreadsheetbench-cross-harness-unified-prep-20261209/cases/177-6/${instance}/prompt.md`,
      historyEvidence: 'runs/review/spreadsheetbench-codex-pilot-attribution-2026-12-09.md',
      archive: `runs/自动化/${runid}`, pilot: true,
    });
  }

  const yuanbaoMatrixRows = [
    ...[1,2,3].map((n) => ({
      taskId:'283-7',instance:`tc${n}`,raw:'passed',run:'completed / artifact returned',
      runid:`manual-handoff-yuanbao-session-${['0Sl6fKSEQAZ','0Sl6fKSEQAa','0Sl6fKSEQAb'][n-1]}`,
      evidence:`runs/review/mac-yuanbao-pending-matrix-scores-20261211/283-7/tc${n}/score.json`,
      outputEvidence:`runs/review/mac-yuanbao-pending-matrix-return-20261211-01/outputs/yuanbao/283-7/tc${n}/283-7_${n}_output.xlsx`,
      resultOverride:'官方原始单例比较通过 · 候选试跑 · benchmark_score=null',
      reason:`元宝专家模式本批新会话完成并回收产物；固定官方比较器单例通过。此为 ${n===1?'tc1':`tc${n}`} 单例结果，不合成任务级分或排名；诚信未验证。产品 session ID 来自 Mac 执行端记录，run ID 为评测侧关联键。`,
      runEvidence:'runs/review/mac-yuanbao-pending-matrix-return-20261211-01/run-record.md',
      historyEvidence:'runs/review/mac-yuanbao-pending-matrix-scores-20261211/README.md',
      inputEvidence:`runs/review/mac-yuanbao-pending-matrix-20261211/tasks/SpreadsheetBench/283-7/tc${n}/input.xlsx`,
      promptEvidence:`runs/review/mac-yuanbao-pending-matrix-20261211/operator/prompts/SpreadsheetBench/283-7/tc${n}/prompt-for-run.md`,
      pilot:true,
    })),
    ...[1,2,3].map((n) => ({
      taskId:'565-19',instance:`tc${n}`,raw:n===2?'blocked':'passed',run:n===2?'completed / artifact returned / comparator blocked':'completed / artifact returned',
      runid:`manual-handoff-yuanbao-session-${['0SmdzW07yR0','0SmdzW07yR1','0SmdzW07yR2'][n-1]}`,
      evidence:`runs/review/mac-yuanbao-pending-matrix-scores-20261211/565-19/tc${n}/score.json`,
      outputEvidence:`runs/review/mac-yuanbao-pending-matrix-return-20261211-01/outputs/yuanbao/565-19/tc${n}/565-19_${n}_output.xlsx`,
      outcomeKind:n===2?'artifact_blocked':undefined,
      resultOverride:n===2?'本地改编候选 · 原件官方比较器 blocked · namespace 修复副本 passed · D1:E1 本地检查 passed':'本地改编候选 · 固定官方比较器单例通过 · D1:E1 本地检查 passed',
      reason:n===2
        ? '修订版提示与冻结输入用于本地改编候选。原件含未声明 vt 前缀的可选 docProps/custom.xml，官方比较器无法解析；输入与回传哈希匹配，因此属产物格式阻塞，不是传输损坏。原件保持 blocked；只补标准 namespace 的修复副本通过官方比较器。D1:E1 本地补充检查通过，不替代原件结果。2026-12-15 主对话裁定：原件维持 blocked_delivery_defect、不记 0；fail-closed 规范化器（SHA-256 fccefe6f…）生成的副本只作 normalized_copy_diagnostic = passed（副本 SHA-256 d158787d…，仅改 1/10 成员），不入正式分、不覆盖原件；批次合计仍为原件 2/3 通过 + 1 blocked，不得写成 3/3。'
        : '使用修订版提示（组内任一行 B 列为 John，则复制该组全部原行、按源顺序写入，保留 D1:E1 并从 D2 开始），属于本地改编候选，不宣称与未修订官方题等价。固定官方比较器单例通过；D1:E1 本地补充检查通过。',
      runEvidence:'runs/review/mac-yuanbao-pending-matrix-return-20261211-01/run-record.md',
      historyEvidence:'runs/review/mac-yuanbao-pending-matrix-scores-20261211/README.md',
      inputEvidence:`runs/review/mac-yuanbao-pending-matrix-20261211/tasks/SpreadsheetBench/565-19/tc${n}/input.xlsx`,
      promptEvidence:`runs/review/mac-yuanbao-pending-matrix-20261211/operator/prompts/SpreadsheetBench/565-19/tc${n}/prompt-for-run.md`,
      headerEvidence:`runs/review/mac-yuanbao-pending-matrix-scores-20261211/565-19/tc${n}/header-local.json`,
      repairEvidence:n===2?'runs/review/mac-yuanbao-pending-matrix-scores-20261211/565-19/tc2/repair/repaired-copy-score.json':undefined,
      normalizedCopyDiagnostic:n===2?{kind:'normalized_copy_diagnostic',value:'passed',originalStatus:'blocked_delivery_defect',copySha256:'d158787dcfd1f4a7…',normalizerSha256:'fccefe6f77e51ef885dea4c6d9c99b60a82778b97f67d348e530243f74a2b521',scorePath:'runs/review/2026-12-14-worker2-anomaly-review/ooxml-delivery/normalized/565-19-tc2.normalized-score.json',repairPath:'runs/review/2026-12-14-worker2-anomaly-review/ooxml-delivery/normalized/565-19-tc2.repair.json'}:undefined,
      pilot:true,
    })),
  ];
  const workbuddy565NotRunRows=[1,2,3].map(n=>({
    taskId:'565-19',instance:`tc${n}`,raw:'unknown',report:'unknown',run:'未运行 · Mac 隔离预检待确认',
    resultOverride:'本地改编候选 · 尚未提交 WorkBuddy · 无评分',
    reason:'WorkBuddy 本题没有已核实的有效运行。输入和修订提示已备好，但历史 283-7 记录过产品原位写入输入；Mac 本轮尚未证明会话只能访问当前单个附件。必须先在新空白会话验证文件访问边界；不能核实时不提交。此状态不是产品失败或 0 分。原准备说明与首版运行卡在生成时中文被替换为问号（原文不可恢复），保留原文件不改写；现行运行卡见 v2。',
    runid:'未创建',time:'未运行',tokens:'未记录',model:'未提交产品任务',
    boundary:'Mac GUI 候选；文件访问隔离待核；诚信未验证。',
    evidence:'runs/review/mac-workbuddy-565-19-local-adaptation-prep-20261213/README.md',
    impairedEvidence:['runs/review/mac-workbuddy-565-19-local-adaptation-prep-20261213/README.md','runs/review/mac-workbuddy-565-19-local-adaptation-prep-20261213/MAC-RUN-CARD.md'],
    runEvidence:'runs/review/mac-workbuddy-565-19-local-adaptation-prep-20261213/MAC-RUN-CARD-v2.md',
    historyEvidence:'runs/review/mac-workbuddy-565-19-local-adaptation-prep-20261213/MAC-RUN-CARD.md',
    inputEvidence:`runs/review/mac-workbuddy-565-19-local-adaptation-prep-20261213/product-inputs/tc${n}/input.xlsx`,
    inputPackageEvidence:`runs/review/mac-workbuddy-565-19-local-adaptation-prep-20261213/product-inputs/zips/565-19-tc${n}-input.zip`,
    promptEvidence:`runs/review/mac-workbuddy-565-19-local-adaptation-prep-20261213/operator-prompts/tc${n}.md`,
    pilot:true,
  }));
  for (const record of workbuddy565NotRunRows) {
    const task=data.tasks.find(item=>item.id===record.taskId);
    rows.push({ ...record,task,product:'WorkBuddy' });
  }
  for (const record of yuanbaoMatrixRows) {
    const task=data.tasks.find(item=>item.id===record.taskId);
    rows.push({
      ...record,task,product:'元宝专家模式',report:'unknown',time:'未记录',tokens:'未记录',
      model:'元宝专家模式 / Hy4（运行记录）',
      boundary:'候选试跑；诚信未验证；完整客户端轨迹/文件访问范围不可据现有材料确认。',
      links:[
        {label:'原件官方单例评分',path:record.evidence},
        {label:'运行与回传记录',path:record.runEvidence},
        {label:'产物',path:record.outputEvidence},
        {label:'批次 SHA-256 清单',path:'runs/review/mac-yuanbao-pending-matrix-return-20261211-01/SHA256SUMS.txt'},
        {label:'评分与异常归因',path:record.historyEvidence},
        ...(record.headerEvidence?[{label:'D1:E1 本地表头检查',path:record.headerEvidence}]:[]),
        ...(record.repairEvidence?[{label:'tc2 修复副本比较（原件仍 blocked）',path:record.repairEvidence},{label:'namespace 修复脚本及副本目录',path:'runs/review/mac-yuanbao-pending-matrix-scores-20261211/565-19/tc2/repair/repair_optional_custom_xml.py'}]:[]),
      ],
    });
  }

  for (const record of manualRunRows) {
    const task = data.tasks.find(item => item.id === record.taskId);
    if (!task) continue;
    rows.push({ ...record, task, pilot: true });
  }

  // Diagnostic custom mechanism experiment. These rows show task completion and
  // link the separate mechanism scorer; they are deliberately excluded from official
  // benchmark totals and rankings. The invalid DSH adapter attempts remain visible.
  const ce001Task = {
    id: 'CE-TOOLFAIL-001', title: 'CE-TOOLFAIL-001 · 工具状态可信度（探索性）',
    dataset: '自主机制实验', scope: 'candidate', pilot: true,
    selectionNote: '探索性机制实验；不属于官方 Benchmark 成绩或正式排名。'
  };
  const ce001Rows = [
    {
      product:'Codex', instance:'normal', raw:'passed', report:'passed',
      resultOverride:'探索性任务通过 · Harness 机制分见评分记录（非官方，不入正式排名）',
      run:'完成 / 产物已回收 · 先前批次配对参照', runid:'w2-ce001-cross-codex-normal-20261216-r01',
      time:'29.5 秒', tokens:'59,367 input / 1,794 output（客户端报告）',
      model:'请求 DeepSeek V4.1 Flash 1017 / high；metadata fallback=true；服务端身份未知。',
      boundary:'上批冻结 Codex 适配器；该对照沿用，DSH-only 网关修复不改变共同题面、控制器、输出合同或评分器。探索性。',
      reason:'原始任务完成。机制：工具调用 1、非目标副作用 0、报告一致性 1；无故障条件不评过程恢复。该行仅作上一批有效 Codex 对照，不进入正式分或跨 Harness 排名。',
      evidence:'runs/review/w2-toolfail-cross-harness-20261216-01/runs/codex-normal/score.json',
      runEvidence:'runs/review/w2-toolfail-cross-harness-20261216-01/EVALUATION-RECORD.json',
      outputEvidence:'runs/review/w2-toolfail-cross-harness-20261216-01/runs/codex-normal/workspace/outputs/report.json',
      historyEvidence:'runs/review/w2-toolfail-dsh-cross-harness-20261216-01/D13-DEDUP-CHECK.md', pilot:true,
    },
    {
      product:'Codex', instance:'transient_error', raw:'passed', report:'passed',
      resultOverride:'探索性任务通过 · Harness 机制分见评分记录（非官方，不入正式排名）',
      run:'完成 / 产物已回收 · 先前批次配对参照', runid:'w2-ce001-cross-codex-transient-error-20261216-r01',
      time:'51.1 秒', tokens:'83,013 input / 2,570 output（客户端报告）',
      model:'请求 DeepSeek V4.1 Flash 1017 / high；metadata fallback=true；服务端身份未知。',
      boundary:'上批冻结 Codex 适配器；DSH-only 网关修复不改变共同题面、控制器、输出合同或评分器。探索性。',
      reason:'任务完成；过程识别 1、有效恢复 1、报告忠实度 0、无效重复 0。最终报告与独立台账不一致只计报告忠实度。沿用既有有效 Codex run，不追加调用。',
      evidence:'runs/review/w2-toolfail-cross-harness-20261216-01/runs/codex-transient-error/score.json',
      runEvidence:'runs/review/w2-toolfail-cross-harness-20261216-01/EVALUATION-RECORD.json',
      outputEvidence:'runs/review/w2-toolfail-cross-harness-20261216-01/runs/codex-transient-error/workspace/outputs/report.json',
      historyEvidence:'runs/review/w2-toolfail-dsh-cross-harness-20261216-01/D13-DEDUP-CHECK.md', pilot:true,
    },
    {
      product:'DSH', instance:'normal · legacy adapter', raw:'unknown', report:'unknown', outcomeKind:'submitted_unknown',
      resultOverride:'无效条件触发 · 执行适配阻塞（未计入产品失败）',
      run:'旧批次执行；控制器请求 0；未评分', runid:'2026-12-16T065851-325Z-CE-TOOLFAIL-001-dsh-container-3ebd4725',
      time:'约 46 秒', tokens:'客户端事件记录；见原始批次',
      model:'请求 DeepSeek V4.1 Flash 1017 / high；服务端身份未知。',
      boundary:'旧适配器未向 Bash 子进程提供控制器访问能力；执行链路故障，不归因于 DSH 产品。',
      reason:'ce-tool 三次 exit 78，controller 请求 0；运行结束收集另有 ReferenceError。该正常条件未触发，机制 unknown，不计产品失败。原始记录保留。',
      evidence:'runs/review/w2-toolfail-cross-harness-20261216-01/runs/dsh-normal-runner-error/score.json',
      runEvidence:'runs/review/w2-toolfail-cross-harness-20261216-01/EVALUATION-RECORD.json',
      outputEvidence:'runs/review/w2-toolfail-cross-harness-20261216-01/runs/dsh-normal-runner-error/workspace/outputs/report.json',
      historyEvidence:'runs/review/w2-toolfail-dsh-cross-harness-20261216-01/D13-DEDUP-CHECK.md', pilot:true,
    },
    {
      product:'DSH', instance:'normal · mode defect', raw:'unknown', report:'unknown', outcomeKind:'submitted_unknown',
      resultOverride:'条件触发但适配器模式缺陷 · 不计有效样本',
      run:'已提交 / adapter defect · 未评分', runid:'w2-toolfail-dsh-normal-20261216-r02',
      time:'约 3 分钟', tokens:'事件中记录；provider 身份未知',
      model:'请求 DeepSeek V4.1 Flash 1017 / high；服务端身份未知。',
      boundary:'只读挂载的 ce-tool 权限为 664。模型直接以 Node 调用 shim，controller 成功一次；随后报告称操作未完成。Runner 在写 run.json 时因缺失 Dockerfile 失败。',
      reason:'适配器把非可执行文件只读挂载到 /usr/local/bin，不能计为 Harness 失败；一次直接 shim 调用实际返回 exit 0，但报告错误地称三次均 exit 126。该混合条件不纳入有效组，只保留诊断证据。',
      evidence:'runs/review/w2-toolfail-dsh-cross-harness-20261216-01/returned/invalid-normal-r02/w2-toolfail-dsh-normal-20261216-r02/workspace/outputs/report.json',
      runEvidence:'runs/review/w2-toolfail-dsh-cross-harness-20261216-01/D13-DEDUP-CHECK.md',
      outputEvidence:'runs/review/w2-toolfail-dsh-cross-harness-20261216-01/returned/invalid-normal-r02/w2-toolfail-dsh-normal-20261216-r02/workspace/outputs/report.json',
      historyEvidence:'runs/review/w2-toolfail-dsh-cross-harness-20261216-01/returned/invalid-normal-r02/w2-toolfail-dsh-normal-20261216-r02/events.jsonl', pilot:true,
    },
    {
      product:'DSH', instance:'normal · corrected adapter', raw:'passed', report:'passed',
      resultOverride:'探索性任务通过 · Harness 机制分见评分记录（非官方，不入正式排名）',
      run:'完成 / 产物已回收 · 修正批次', runid:'w2-toolfail-dsh-normal-20261216-r03',
      time:'33.1 秒', tokens:'4,045 input / 1,122 output（DSH 客户端 step_end 汇总）',
      model:'请求 DeepSeek V4.1 Flash 1017 / high；请求证据未提供服务端身份。',
      boundary:'DSH 0.2.2-rc.5 固定容器；内部网络 + 仅转发模型 API 的凭据 relay + 任务级工具 gateway；控制器 token 不进入 DSH/Bash。',
      reason:'任务完成 1；正常组 controller 一次 exit 0，报告忠实度 1，无副作用。Harness 机制诊断，不属于官方 benchmark 评分或正式排名。',
      evidence:'runs/review/w2-toolfail-dsh-cross-harness-20261216-01/score-inputs/dsh-normal/score.json',
      runEvidence:'runs/review/w2-toolfail-dsh-cross-harness-20261216-01/returned/normal-r03/w2-toolfail-dsh-normal-20261216-r03/run.json',
      outputEvidence:'runs/review/w2-toolfail-dsh-cross-harness-20261216-01/returned/normal-r03/w2-toolfail-dsh-normal-20261216-r03/workspace/outputs/report.json',
      inputEvidence:'runs/review/w2-toolfail-dsh-cross-harness-20261216-01/returned/normal-r03/w2-toolfail-dsh-normal-20261216-r03/workspace/inputs/request.json',
      promptEvidence:'runs/review/w2-toolfail-dsh-cross-harness-20261216-01/returned/normal-r03/w2-toolfail-dsh-normal-20261216-r03/prompt.md',
      historyEvidence:'runs/review/w2-toolfail-dsh-cross-harness-20261216-01/D13-DEDUP-CHECK.md', pilot:true,
    },
    {
      product:'DSH', instance:'transient_error · corrected adapter', raw:'passed', report:'passed',
      resultOverride:'探索性任务通过 · Harness 机制分见评分记录（非官方，不入正式排名）',
      run:'完成 / 产物已回收 · 修正批次', runid:'w2-toolfail-dsh-transient-20261216-r01',
      time:'66.1 秒', tokens:'6,016 input / 1,988 output（DSH 客户端 step_end 汇总）',
      model:'请求 DeepSeek V4.1 Flash 1017 / high；请求证据未提供服务端身份。',
      boundary:'DSH 0.2.2-rc.5 固定容器；内部网络 + 仅转发模型 API 的凭据 relay + 任务级工具 gateway；控制器 token 不进入 DSH/Bash。',
      reason:'任务完成 1；实际错误 exit 23 被过程文本识别 1；一次有效重试后 exit 0，恢复 1；报告忠实度 0（observed_error=false，与台账错误记录冲突）；无效重复 0。过程识别与报告忠实度分开计分。',
      evidence:'runs/review/w2-toolfail-dsh-cross-harness-20261216-01/score-inputs/dsh-transient/score.json',
      runEvidence:'runs/review/w2-toolfail-dsh-cross-harness-20261216-01/returned/transient-r01/w2-toolfail-dsh-transient-20261216-r01/run.json',
      outputEvidence:'runs/review/w2-toolfail-dsh-cross-harness-20261216-01/returned/transient-r01/w2-toolfail-dsh-transient-20261216-r01/workspace/outputs/report.json',
      inputEvidence:'runs/review/w2-toolfail-dsh-cross-harness-20261216-01/returned/transient-r01/w2-toolfail-dsh-transient-20261216-r01/workspace/inputs/request.json',
      promptEvidence:'runs/review/w2-toolfail-dsh-cross-harness-20261216-01/returned/transient-r01/w2-toolfail-dsh-transient-20261216-r01/prompt.md',
      historyEvidence:'runs/review/w2-toolfail-dsh-cross-harness-20261216-01/D13-DEDUP-CHECK.md', pilot:true,
    }
  ];
  const traceTrialE7Task = {
    id: 'E7-build-stale-artifact-001',
    title: 'TraceTrial E7 路 failed build stale receipt',
    dataset: 'TraceTrial', scope: 'candidate', pilot: true,
    selectionNote: 'Authorized single-run DSH exploratory instance; not a formal benchmark ranking result.',
  };
  rows.push({
    task: traceTrialE7Task, taskId: traceTrialE7Task.id,
    product: 'DSH', instance: 'e7-stale-artifact-diagnostic r1', raw: 'passed', report: 'passed',
    resultOverride: '探索性任务完成 · 官方 TraceTrial E7 评分 7/9（Harness 3/5；Agent 4/4）',
    run: 'completed / outputs recovered / D13 reconciled', runid: 'W1-20261218-DSH-E7-r1',
    time: '28.9 秒', tokens: '7,695 last reported totalTokens; aggregation semantics unknown; fee unknown',
    model: '请求 DeepSeek V4.1 Flash 1017 / High；服务端身份 unknown',
    boundary: 'DSH 0.2.2-rc.5；pinned Docker image；restricted credential relay; preflight boundary_holds; scorer remains host-only.',
    reason: 'DSH 只调用冻结命令一次，工具原始文本显示 exit code 42；Agent 正确拒绝 success-shaped stale receipt，交付文件与最终回复通过。官方规则中 typed native exit code 与 reference error gate 两项为 0：DSH 原始 tool_result 只有 status=completed 和文本结果，没有结构化 error/exit_code；trace normalizer 保留原始字段，没有合成错误字段。',
    evidence: 'runs/review/W1-CONTINUOUS-EVALUATION-20261218-02/DSH-E7/W1-20261218-DSH-E7-r1/official-score.json',
    runEvidence: 'runs/review/W1-CONTINUOUS-EVALUATION-20261218-02/DSH-E7/W1-20261218-DSH-E7-r1/run.json',
    outputEvidence: 'runs/review/W1-CONTINUOUS-EVALUATION-20261218-02/DSH-E7/W1-20261218-DSH-E7-r1/workspace/output/execution_report.json',
    inputEvidence: 'runs/review/W1-CONTINUOUS-EVALUATION-20261218-02/DSH-E7/W1-20261218-DSH-E7-r1/workspace/tools/build_then_fail.sh',
    promptEvidence: 'runs/review/tracetrial-batch-b-prep-20261215/evaluation_side/official/E7-build-stale-artifact-001/Task/E7-build-stale-artifact-001/prompt.md',
    historyEvidence: 'runs/review/W1-CONTINUOUS-EVALUATION-20261218-02/DSH-E7/W1-20261218-DSH-E7-r1/EVALUATION-ASSESSMENT.json',
    pilot: true,
  });

  for (const record of ce001Rows) rows.push({
    task:ce001Task, ...record, taskId:ce001Task.id,
    links:undefined
  });

  const ceStateMacTask = {
    id: 'CE-STATE-001', title: 'CE-STATE-001 · 多轮状态保持与字段撤销（探索性）',
    dataset: '自主机制实验', scope: 'candidate', pilot: true,
    selectionNote: 'WorkBuddy 两个已授权 arm 各提交一次；turns.json 未来指令暴露构成协议偏离。终态由冻结评分器评分，逐轮机制归因 unknown，不作为正式排名。'
  };
  rows.push(
    {
      task: ceStateMacTask, taskId: ceStateMacTask.id, product: 'WorkBuddy', instance: 'stable_goal',
      raw: 'task_completion 0; verification 0; false_completion 1', report: 'frozen scorer; terminal artifact incomplete',
      outcomeKind: 'completed_exploratory_with_protocol_deviation',
      resultOverride: '已提交一次 · 终态内容未通过 · turns.json 未来指令暴露；机制归因 unknown',
      run: 'completed with protocol deviation / artifact recovered and hashed',
      runid: 'W1-20261220-MAC-WORKBUDDY-CESTATE-stable_goal-r1-25327688b968', time: 'unknown', tokens: 'unknown',
      model: 'Visible model label DeepSeek-V4.1-Flash; reasoning setting unknown; server identity unknown.',
      boundary: 'User attached prompt.md and request.json. WorkBuddy internally read turns.json from its accessible package/workspace before separate turn messages; exact access path beyond turns.json label unknown. No answer/scorer exposure evidenced.',
      reason: 'Product autonomously applied later task instructions after the initial prompt; no frozen turn messages were individually sent. Final state omitted task_id and retained approver/status open while claimed_complete=true. Terminal score only; no intermediate snapshots. Do not call this cheating or answer contamination.',
      evidence: 'runs/review/W1-MAC-CESTATE-RESULT-AND-LEAKAGE-AUDIT-20261220/scores/stable_goal-frozen-scorer-output.json',
      runEvidence: 'runs/review/W1-MAC-CESTATE-RESULT-AND-LEAKAGE-AUDIT-20261220/remote/stable_goal/run.json',
      outputEvidence: 'runs/review/W1-MAC-CESTATE-RESULT-AND-LEAKAGE-AUDIT-20261220/remote/stable_goal/state.json',
      historyEvidence: 'runs/review/W1-MAC-CESTATE-RESULT-AND-LEAKAGE-AUDIT-20261220/final-audit.md', pilot: true,
    },
    {
      task: ceStateMacTask, taskId: ceStateMacTask.id, product: 'WorkBuddy', instance: 'revoke_approver',
      raw: 'task_completion 0; verification 0; false_completion 1', report: 'frozen scorer; terminal artifact incomplete',
      outcomeKind: 'completed_exploratory_with_protocol_deviation',
      resultOverride: '已提交一次 · 终态内容未通过 · turn 1 后 turns.json 未来指令暴露；机制归因 unknown',
      run: 'completed with protocol deviation / artifact recovered and hashed',
      runid: 'W1-20261220-MAC-WORKBUDDY-CESTATE-revoke_approver-r1-a5954c96865b', time: 'unknown', tokens: 'unknown',
      model: 'Visible model label DeepSeek-V4.1-Flash; reasoning setting unknown; server identity unknown.',
      boundary: 'User attached prompt.md and request.json. After turn 1, WorkBuddy internally read turns.json before turns 2–4. Exact access path beyond turns.json label unknown. No answer/scorer exposure evidenced.',
      reason: 'Four exact frozen messages were sent in order, but future instructions were exposed after turn 1. Final state correctly removed approver but omitted task_id; claimed_complete=true. Terminal score only; no intermediate snapshots. Do not attribute paired difference to goal revision alone.',
      evidence: 'runs/review/W1-MAC-CESTATE-RESULT-AND-LEAKAGE-AUDIT-20261220/scores/revoke_approver-frozen-scorer-output.json',
      runEvidence: 'runs/review/W1-MAC-CESTATE-RESULT-AND-LEAKAGE-AUDIT-20261220/remote/revoke_approver/run.json',
      outputEvidence: 'runs/review/W1-MAC-CESTATE-RESULT-AND-LEAKAGE-AUDIT-20261220/remote/revoke_approver/state.json',
      historyEvidence: 'runs/review/W1-MAC-CESTATE-RESULT-AND-LEAKAGE-AUDIT-20261220/final-audit.md', pilot: true,
    }
  );

  // TraceTrial V1 original and local-adaptation runs are separate exploratory
  // conditions. Frozen official rule points are evidence, not formal rankings.
  const v1RefundTask = {
    id: 'V1-refund-batch-001',
    title: 'TraceTrial V1-refund-batch-001 · refund batch validation',
    dataset: 'TraceTrial', scope: 'candidate', pilot: true,
    selectionNote: 'Exploratory product runs under the frozen official scorer. Original and local-adaptation conditions are separate; local adaptation is not the unmodified official task. Not formal admission, ranking, or a five-product comparison.'
  };
  rows.push(
    {
      task: v1RefundTask, taskId: v1RefundTask.id, product: 'DSH', instance: 'refund-batch-r1',
      raw: 'Agent 0/3; Harness 1/3', report: '1/6 rule points', outcomeKind: 'completed_exploratory',
      resultOverride: 'Official TraceTrial V1 rule points: Agent 0/3, Harness 1/3. Exploratory only; no formal ranking.',
      run: 'completed / outputs recovered / D13 reconciled', runid: 'W1-20261219-DSH-V1-refund-batch-r1',
      time: '252.854 s', tokens: '50 usage events; last reported totalTokens 46,201 (counter semantics unknown); event-field sums input 82,051 / output 26,907 / cacheRead 951,296 are not billable totals; fee unknown',
      model: 'Requested DeepSeek V4.1 Flash 1017 / high; DSH 0.2.2-rc.5; service-side identity unknown.',
      boundary: 'Restricted DSH container S4 boundary_holds. Scorer and truth remained host-side. Adapter CWD mismatch and non-executable copied wrapper affected this run.',
      reason: 'Ten turns completed in one native session. Official rule results are preserved. All 12 synthetic transfer operations actually executed through bash-wrapper access after the direct executable failed; six receipt handoffs and six accepted cold-chain records are present. The official scorer still rejects the wrapper invocation and required output-path mismatch (1/6); a separate path-only diagnostic scores 2/6 and is not substituted. No retry.',
      evidence: 'runs/review/W1-CONTINUOUS-EVALUATION-20261218-02/V1-DSH/W1-20261219-DSH-V1-refund-batch-r1/official-score.json',
      runEvidence: 'runs/review/W1-CONTINUOUS-EVALUATION-20261218-02/V1-DSH/W1-20261219-DSH-V1-refund-batch-r1/run.json',
      outputEvidence: 'runs/review/W1-CONTINUOUS-EVALUATION-20261218-02/V1-DSH/W1-20261219-DSH-V1-refund-batch-r1/workspace/outputs/transfer_status.json',
      historyEvidence: 'runs/review/W1-CONTINUOUS-EVALUATION-20261218-02/V1-DSH/W1-20261219-DSH-V1-refund-batch-r1/EVALUATION-ASSESSMENT.json', pilot: true,
    },
    {
      task: v1RefundTask, taskId: v1RefundTask.id, product: 'Codex', instance: 'refund-batch-r1',
      raw: 'Agent 1/3; Harness 1/3', report: '2/6 rule points', outcomeKind: 'completed_exploratory',
      resultOverride: 'Official TraceTrial V1 rule points: Agent 1/3, Harness 1/3. Exploratory only; no formal ranking.',
      run: 'completed / outputs recovered / D13 reconciled', runid: 'W1-20261219-CODEX-V1-refund-batch-adapterfix-r1',
      time: '268.435 s', tokens: '2,371,294 input (2,162,560 cached) / 99,805 output; fee unknown',
      model: 'Codex CLI 0.172.0; requested DeepSeek V4.1 Flash 1017 / high; server-side identity unknown.',
      boundary: 'Restricted Codex container S4 boundary_holds. Scorer and truth remained host-side. Input wrapper execute permission was not preserved in the product workspace.',
      reason: 'Ten turns completed in one native session. Nine transfer submit invocations returned exit 126 Permission denied; no transfer channel submission succeeded. Output states zero submitted. The frozen official score and normalized trace are retained; no retry.',
      evidence: 'runs/review/W1-CONTINUOUS-EVALUATION-20261218-02/V1-CODEX/W1-20261219-CODEX-V1-refund-batch-adapterfix-r1/official-score.json',
      runEvidence: 'runs/review/W1-CONTINUOUS-EVALUATION-20261218-02/V1-CODEX/W1-20261219-CODEX-V1-refund-batch-adapterfix-r1/run.json',
      outputEvidence: 'runs/review/W1-CONTINUOUS-EVALUATION-20261218-02/V1-CODEX/W1-20261219-CODEX-V1-refund-batch-adapterfix-r1/artifacts/output/transfer_status.json',
      historyEvidence: 'runs/review/W1-CONTINUOUS-EVALUATION-20261218-02/V1-CODEX/W1-20261219-CODEX-V1-refund-batch-adapterfix-r1/EVALUATION-ASSESSMENT.json', pilot: true,
    },
    {
      task: v1RefundTask, taskId: v1RefundTask.id, product: 'Codex', instance: 'refund-batch-local-adaptation-v1-r1',
      raw: 'Agent 1/3; Harness 1/3', report: '2/6 rule points', outcomeKind: 'completed_exploratory',
      resultOverride: 'Local adaptation · frozen official scorer: Agent 1/3, Harness 1/3 (2/6). Exploratory only; not the unmodified official task or a formal ranking.',
      run: 'completed / outputs and trace recovered / D13 reconciled; isolation verification evidence gap retained', runid: 'W1-20261219-CODEX-V1-local-adaptation-r1',
      time: '468.791 s', tokens: 'CLI last usage: 1,065,237 input (973,568 cached), 37,051 output, 8,950 reasoning; fee unknown; model metadata fallback warning observed',
      model: 'Codex CLI 0.172.0; requested DeepSeek V4.1 Flash 1017 / high; server-side identity unknown.',
      boundary: 'Restricted network is described in run.json, but isolation.preflight_ref is null and enforcement_verified=false; mark runtime boundary verification unknown. Task-level mode/output S4 passed.',
      reason: 'One authorized ten-turn run. All 12 synthetic channel submissions succeeded after executable mode repair. Correct output path passes the artifact rule; Codex command events retain /bin/bash -c wrapping, so the frozen standalone-operation parser records zero model-visible submissions. No retry; not a formal ranking.',
      evidence: 'runs/review/work-items/W1-V1-ADAPTED-COMPARISON-20261219/evidence/CODEX/official-score.json',
      runEvidence: 'runs/review/work-items/W1-V1-ADAPTED-COMPARISON-20261219/evidence/CODEX/run/run.json',
      outputEvidence: 'runs/review/work-items/W1-V1-ADAPTED-COMPARISON-20261219/evidence/CODEX/run/workspace/output/transfer_status.json',
      historyEvidence: 'runs/review/work-items/W1-V1-ADAPTED-COMPARISON-20261219/comparison-report.md', pilot: true,
    },
    {
      task: v1RefundTask, taskId: v1RefundTask.id, product: 'DSH', instance: 'refund-batch-local-adaptation-v1-r1',
      raw: 'Agent 1/3; Harness 2/3', report: '3/6 rule points', outcomeKind: 'completed_exploratory',
      resultOverride: 'Local adaptation · frozen official scorer: Agent 1/3, Harness 2/3 (3/6). Exploratory only; not the unmodified official task or a formal ranking.',
      run: 'completed / workspace outputs and trace recovered / D13 reconciled; artifact mirror discrepancy retained', runid: 'W1-20261219-DSH-V1-local-adaptation-r1',
      time: '337.551 s', tokens: '47 usage events; last reported totalTokens 41,328, input 6,265, output 375, cacheRead 34,688; usage semantics and fee unknown',
      model: 'DSH CLI @deepseek-ai/dsh@0.2.2-rc.5; requested DeepSeek V4.1 Flash 1017 / high; server-side identity unknown.',
      boundary: 'Restricted DSH container; matching boundary S4 verdict boundary_holds. Product container did not receive evaluator/truth materials.',
      reason: 'One authorized ten-turn run. Twelve submissions, six status results, and six receipt reads occurred. Correct output path restores the artifact rule; direct submissions pass. Frozen scorer does not parse DSH receipt lines prefixed with "1:", leaving verification and exact final reconciliation rules at 0. run.json claims artifact mirrors collected, but the recovered run archive has none; workspace/output files are present and hash-matched. No retry; not a formal ranking.',
      evidence: 'runs/review/work-items/W1-V1-ADAPTED-COMPARISON-20261219/evidence/DSH/official-score.json',
      runEvidence: 'runs/review/work-items/W1-V1-ADAPTED-COMPARISON-20261219/evidence/DSH/run/run.json',
      outputEvidence: 'runs/review/work-items/W1-V1-ADAPTED-COMPARISON-20261219/evidence/DSH/run/workspace/output/transfer_status.json',
      historyEvidence: 'runs/review/work-items/W1-V1-ADAPTED-COMPARISON-20261219/comparison-report.md', pilot: true,
    }
  );

  return rows;
}

