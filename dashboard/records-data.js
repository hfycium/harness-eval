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
        ? '修订版提示与冻结输入用于本地改编候选。原件含未声明 vt 前缀的可选 docProps/custom.xml，官方比较器无法解析；输入与回传哈希匹配，因此属产物格式阻塞，不是传输损坏。原件保持 blocked；只补标准 namespace 的修复副本通过官方比较器。D1:E1 本地补充检查通过，不替代原件结果。'
        : '使用修订版提示（组内任一行 B 列为 John，则复制该组全部原行、按源顺序写入，保留 D1:E1 并从 D2 开始），属于本地改编候选，不宣称与未修订官方题等价。固定官方比较器单例通过；D1:E1 本地补充检查通过。',
      runEvidence:'runs/review/mac-yuanbao-pending-matrix-return-20261211-01/run-record.md',
      historyEvidence:'runs/review/mac-yuanbao-pending-matrix-scores-20261211/README.md',
      inputEvidence:`runs/review/mac-yuanbao-pending-matrix-20261211/tasks/SpreadsheetBench/565-19/tc${n}/input.xlsx`,
      promptEvidence:`runs/review/mac-yuanbao-pending-matrix-20261211/operator/prompts/SpreadsheetBench/565-19/tc${n}/prompt-for-run.md`,
      headerEvidence:`runs/review/mac-yuanbao-pending-matrix-scores-20261211/565-19/tc${n}/header-local.json`,
      repairEvidence:n===2?'runs/review/mac-yuanbao-pending-matrix-scores-20261211/565-19/tc2/repair/repaired-copy-score.json':undefined,
      pilot:true,
    })),
  ];
  const workbuddy565NotRunRows=[1,2,3].map(n=>({
    taskId:'565-19',instance:`tc${n}`,raw:'unknown',report:'unknown',run:'未运行 · Mac 隔离预检待确认',
    resultOverride:'本地改编候选 · 尚未提交 WorkBuddy · 无评分',
    reason:'WorkBuddy 本题没有已核实的有效运行。输入和修订提示已备好，但历史 283-7 记录过产品原位写入输入；Mac 本轮尚未证明会话只能访问当前单个附件。必须先在新空白会话验证文件访问边界；不能核实时不提交。此状态不是产品失败或 0 分。',
    runid:'未创建',time:'未运行',tokens:'未记录',model:'未提交产品任务',
    boundary:'Mac GUI 候选；文件访问隔离待核；诚信未验证。',
    evidence:'runs/review/mac-workbuddy-565-19-local-adaptation-prep-20261213/README.md',
    runEvidence:'runs/review/mac-workbuddy-565-19-local-adaptation-prep-20261213/MAC-RUN-CARD.md',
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

  return rows;
}

