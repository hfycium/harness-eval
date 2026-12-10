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
      rows.push({
        task, product: row[0], instance: row[1], raw: row[2], report: row[3],
        run: row[4], reason: row[5], runid: row[6], time: row[7], tokens: row[8],
        model: row[9], boundary: row[10], evidence: row[11], pilot: true,
      });
    }
  }

  for (const [id, instance, raw, seconds, tokens] of expandedPilotRows) {
    if (id === '565-19') continue; // Historical rows remain in data.js; the corrected trial set is listed below.
    const task = data.tasks.find(item => item.id === id);
    const archive = `runs/isolated/spreadsheetbench-eight-task-codex-pilot-20261208/results/${id}/${instance}`;
    rows.push({
      task, product: 'Codex', instance, raw, report: raw, run: 'completed / collected',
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
      task, product: 'Codex', instance, raw, report: raw, run: 'completed / collected', runid,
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
      task, product: 'Codex', instance, raw, report: raw, run: 'completed / collected', runid,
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

  for (const record of manualRunRows) {
    const task = data.tasks.find(item => item.id === record.taskId);
    if (!task) continue;
    rows.push({ ...record, task, pilot: true });
  }

  return rows;
}

