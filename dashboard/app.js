const taskSelect = document.querySelector('#task');
const productSelect = document.querySelector('#product');
const taskNav = document.querySelector('#task-list');
const comparison = document.querySelector('#comparison');
const productView = document.querySelector('#product-view');
const detail = document.querySelector('#detail');
const issueList = document.querySelector('#issues');
const indexView = document.querySelector('#index-view');
const indexButton = document.querySelector('#show-index');
const datasetTabs = document.querySelector('#dataset-tabs');
const datasetOverview = document.querySelector('#dataset-overview');
const datasetProgress = document.querySelector('#dataset-progress');
const workflowDetail = document.querySelector('#workflow-detail');

const returnStateKey = 'harnessDashboardReturnState';
function getReturnState() {
  try { return JSON.parse(sessionStorage.getItem(returnStateKey) ?? 'null'); }
  catch { return null; }
}
function clearReturnState() {
  try { sessionStorage.removeItem(returnStateKey); }
  catch { /* sessionStorage may be unavailable for file:// pages. */ }
}
const pendingReturnState = getReturnState();
let viewMode = ['task', 'product', 'index'].includes(pendingReturnState?.viewMode) ? pendingReturnState.viewMode : 'task';
let selectedDataset = ['spreadsheetbench', 'theagentcompany'].includes(pendingReturnState?.dataset)
  ? pendingReturnState.dataset : 'spreadsheetbench';
let selectedRunId = null;
let evidenceIndex = null;

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, char => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[char]);
}

function routeMarkdownLinks(root = document) {
  const repoRoot = new URL('../', location.href);
  root.querySelectorAll('a[href]').forEach(link => {
    if (link.dataset.utf8Routed) return;
    const target = new URL(link.getAttribute('href'), location.href);
    if (target.origin !== location.origin || !target.pathname.toLowerCase().endsWith('.md')
      || !target.pathname.startsWith(repoRoot.pathname)) return;
    let repoPath;
    try { repoPath = decodeURIComponent(target.pathname.slice(repoRoot.pathname.length)); }
    catch { return; }
    link.href = new URL(`./evidence.html?path=${encodeURIComponent(repoPath)}`, location.href).href;
    link.dataset.utf8Routed = 'true';
  });
}

function statusLabel(status) {
  return ({ passed: '通过', failed: '失败', unknown: '未知', uncollected: '未回收' })[status] ?? status ?? '未知';
}

const allRecords = records();

function isNonFormalTask(task) {
  return Boolean(task && (
    task.pilot || task.unknown || task.formal === false || task.nonFormal || task.excluded
    || ['pilot', 'excluded', 'candidate', 'nonformal'].includes(task.scope)
  ));
}

function isNonFormalRecord(record) {
  if (record.formal === true) return false;
  return Boolean(record.pilot || record.unknown || record.formal === false || record.nonFormal || record.excluded
    || ['pilot', 'excluded', 'candidate', 'nonformal'].includes(record.scope)
    || isNonFormalTask(record.task));
}

function taskAppearsInScope(task) {
  return Boolean(task);
}

function visibleRecords() {
  return allRecords;
}

function selectionLabel(task) {
  if (task?.excluded || task?.selectionTag === '移出核心' || task?.selectionTag?.startsWith('排除')) return ['排除', 'fail'];
  if (isNonFormalTask(task) && (task?.core || task?.selectionTag === '基础保留' || task?.selectionTag === '暂留基础对照')) return ['候选保留', 'warn'];
  if (task?.core || task?.selectionTag === '基础保留' || task?.selectionTag === '暂留基础对照') return ['入选', 'pass'];
  if (task?.selectionTag?.startsWith('待试跑')) return ['待试跑', 'warn'];
  if (task?.selectionTag === '基础候补') return ['候补', 'warn'];
  if (task?.selectionTag === '修订提示') return ['待定 · 修订提示', 'warn'];
  if (task?.selectionTag) return [task.selectionTag, 'warn'];
  return ['待定', 'na'];
}

function shortPromptStatus(task) {
  const label = String(task?.promptStatus?.label ?? '');
  if (!label) return '';
  if (/题包复核通过/.test(label)) return '题包已核';
  if (/冲突|歧义|阻塞|未提交/.test(label)) return '需处理';
  if (/准入待定|待审|待定/.test(label)) return '待准入';
  if (/通过/.test(label)) return '试跑通过';
  return '状态待核';
}

function shortTitle(task) {
  return ({
    '493-18': '493-18 · 表格筛选', '115-31': '115-31 · 提取代码',
    '160-6': '160-6 · 删除空行', '239-25': '239-25 · 阈值删行',
    '269-43': '269-43 · 双条件删行', '458-24': '458-24 · 文本清理',
    '469-9': '469-9 · 拆分金额', '565-19': '565-19 · 分组提取',
    '177-6': '177-6 · 组合键汇总', '283-7': '283-7 · 矩阵展开',
    '58296': '58296 · 月度汇总',
  })[task.id] ?? task.title;
}

function exceptionLabel(record) {
  if (record.staged || record.unrun) return '';
  if (record.attributionIssue) return '口径待核';
  const reason = String(record.reason ?? '');
  if (reason.includes('旧结果')) return '读旧结果';
  if (reason.includes('not auto-collected') || String(record.run ?? '').includes('not auto-collected')) return '未回收';
  if (record.task.id === '565-19' && record.instance === 'tc1' && record.raw === 'failed') return '旧提示错位';
  if (record.raw === 'failed') return '内容差异';
  if (record.unknown) return '未试跑';
  return '';
}

function timeLabel(value) {
  if (!value || /未记录|未提供/.test(String(value))) return '耗时未记录';
  const text = String(value);
  const runnerTotal = text.match(/Runner(?: 总时长)?\s*([\d.]+\s*秒)/);
  if (runnerTotal) return `总耗时 ${runnerTotal[1]}`;
  return /等待领取|领取至提交|Runner/.test(text) ? text : `耗时 ${text}`;
}

function cardStatus(record) {
  if (record.staged) return { label: '待运行', className: 'na' };
  if (record.unrun) return { label: '未正式运行', className: 'na' };
  if (record.unknown) return { label: '未试跑', className: 'na' };
  if (record.attributionIssue) return { label: '口径待核', className: 'warn' };
  if (String(record.run).includes('not auto-collected')) return { label: '评分通过', className: 'warn' };
  if (record.raw === 'failed') return { label: '评分失败', className: 'fail' };
  if (record.raw === 'passed') return { label: '评分通过', className: 'pass' };
  return { label: '无评分', className: 'na' };
}

function issueDefinitions(task, taskRows) {
  if (task?.id === '493-18') return [
    { label: '题面歧义', info: 'ambiguity' },
    { label: '豆包 tc3 · 读旧结果', info: 'doubao' },
  ];
  if (task?.id === '58296') return [
    { label: '评分器限制', info: 'formula' },
    { label: '非计分探索', info: 'formula' },
  ];
  if (task?.id === '115-31') {
    const latestByInstance = new Map();
    for (const record of taskRows.filter(item => item.attributionIssue)) latestByInstance.set(record.instance, record);
    return [...latestByInstance.values()].map(record => ({
      label: `豆包 ${record.instance} · 题目/评分口径冲突`, runid: record.runid,
    }));
  }
  if (task?.id === '160-6') return [{ label: 'tc2/tc3 · 未自动回收', info: 'collection' }];
  return taskRows.filter(record => exceptionLabel(record)).slice(0, 4).map(record => ({
    label: `${record.product} ${record.instance} · ${exceptionLabel(record)}`,
    runid: record.runid,
  }));
}

function drawNavigation() {
  const selectedTaskId = taskSelect.value;
  const candidates = selectedDataset === 'theagentcompany' ? workflowCatalog.theagentcompany : [];
  const sourceTasks = selectedDataset === 'spreadsheetbench' ? data.tasks : candidates.map(item => ({ id: `tac:${item.id}`, title: item.title }));
  const available = sourceTasks.filter(task => selectedDataset === 'theagentcompany' || taskAppearsInScope(task));
  taskSelect.innerHTML = sourceTasks.map(task => `<option value="${escapeHtml(task.id)}"${selectedDataset === 'theagentcompany' || taskAppearsInScope(task) ? '' : ' hidden'}>${escapeHtml(task.id.startsWith('tac:') ? task.title : shortTitle(task))}</option>`).join('');
  const groups = [
    { id: 'completed', title: '完成测评' },
    { id: 'assessment', title: '待测评' },
    { id: 'pending', title: '待试跑' },
    { id: 'excluded', title: '排除' },
  ];
  const groupFor = task => {
    if (task.id.startsWith('tac:')) {
      const id = task.id.slice(4);
      if (id === 'admin-get-best-vendor-quote') return 'excluded';
      if (['ds-format-excel-sheets', 'admin-remove-pages-pdf', 'ds-sql-exercise'].includes(id)) return 'assessment';
      return 'pending';
    }
    if (task.selectionTag === '移出核心' || task.excluded || task.selectionTag?.startsWith('排除')) return 'excluded';
    if (String(task.selectionTag ?? '').startsWith('暂缓')) return 'assessment';
    const rows = allRecords.filter(record => record.task.id === task.id);
    const hasResult = rows.some(record => !record.unknown && !record.staged && !record.unrun && record.raw !== 'unknown');
    if (hasResult && rows.some(record => !isNonFormalRecord(record))) return 'completed';
    if (hasResult && rows.some(record => isNonFormalRecord(record))) return 'assessment';
    if (rows.some(record => record.staged || record.unrun) || task.unknown) return 'pending';
    return 'pending';
  };
  const renderTask = task => {
      if (task.id.startsWith('tac:')) {
        const candidate = candidates.find(item => `tac:${item.id}` === task.id);
        const decision = candidate.id === 'admin-remove-pages-pdf' ? ['入选 · 基础对照', 'pass']
          : candidate.id === 'admin-get-best-vendor-quote' ? ['排除 · 题面规格待澄清', 'na'] : ['待定', 'na'];
        const runState = candidate.id === 'admin-remove-pages-pdf' ? '5 款 local-0.2 通过 · 元宝模式待核 · 官方分 null'
          : candidate.id === 'admin-get-best-vendor-quote' ? 'Codex 条件分 ambiguous · 其余阻塞/未评分'
          : ['ds-find-meeting-spreadsheet','admin-ask-for-meeting-feedback','sde-create-sqlite-database'].includes(candidate.id) ? '合成包已校准 · 待隔离/回收预检'
          : candidate.id === 'admin-mass-forms-filling' ? '未试跑 · 仅全合成材料准入'
            : candidate.id === 'ds-stock-analysis-slides' ? 'Codex/DSH 试跑包已准备'
              : candidate.id === 'ds-sql-exercise' ? '5 款本地改编预实验'
              : candidate.id === 'ds-format-excel-sheets' ? '元宝试跑 · XLSX 解析阻塞待归因'
                : '未试跑';
        return `<button type="button" class="task-nav-item" data-task-id="${escapeHtml(task.id)}"><span class="task-nav-name">${escapeHtml(candidate.title)}</span><span class="task-nav-badges"><span class="pill ${decision[1]}">${decision[0]}</span><span class="pill na">${runState}</span></span></button>`;
      }
      const badges = [];
      if (task.id === '493-18') badges.push(['歧义', 'warn'], ['旧结果', 'warn']);
      if (task.id === '160-6') badges.push(['未回收', 'warn']);
      if (allRecords.some(record => record.task.id === task.id && isNonFormalRecord(record)
        && !record.staged && !record.unrun && !record.unknown && record.raw !== 'unknown')) badges.push(['试跑', 'pilot']);
      const decision = selectionLabel(task);
      badges.push(decision);
      if (task.promptStatus) badges.push([shortPromptStatus(task), task.promptStatus.kind ?? 'na']);
      if (task.unknown && !task.staged) badges.push(['未试跑', 'na']);
      return `<button type="button" class="task-nav-item" data-task-id="${escapeHtml(task.id)}">
        <span class="task-nav-name">${escapeHtml(shortTitle(task))}</span>
        <span class="task-nav-badges">${badges.map(([label, style]) => `<span class="pill ${style}">${escapeHtml(label)}</span>`).join('')}</span>
      </button>`;
  };
  taskNav.innerHTML = groups.map(group => {
    const tasks = sourceTasks.filter(task => groupFor(task) === group.id);
    if (!tasks.length) return '';
    return `<section class="task-nav-group" data-nav-group="${group.id}"><div class="task-nav-section"><span>${group.title}</span><span class="task-nav-count">${tasks.length}</span></div>${tasks.map(renderTask).join('')}</section>`;
  }).join('');
  taskSelect.value = available.some(task => task.id === selectedTaskId) ? selectedTaskId : (available[0]?.id ?? '');
  taskNav.querySelectorAll('[data-task-id]').forEach(button => {
    button.addEventListener('click', () => {
      taskSelect.value = button.dataset.taskId;
      draw();
      setNavigationOpen(false);
    });
  });
}

function cardSummary(rows) {
  if (rows.some(record => record.staged)) return `${rows.filter(record => record.staged).length} 例已准备 · 待运行`;
  if (rows.some(record => record.unrun)) return '正式运行尚未开始';
  const scored = rows.filter(record => !record.unknown && !record.staged && !record.unrun);
  if (!scored.length) {
    const task = data.tasks.find(item => item.id === taskSelect.value);
    return task?.unknown ? '未试跑' : '尚无结果';
  }
  const formal = scored.filter(record => !isNonFormalRecord(record));
  const pilot = scored.filter(isNonFormalRecord);
  const summary = [];
  if (formal.length) summary.push(`正式 报告 ${formal.filter(record => record.report === 'passed').length}/${formal.length} · 原始 ${formal.filter(record => record.raw === 'passed').length}/${formal.length}`);
  if (pilot.length) summary.push(`试跑 ${pilot.filter(record => record.raw === 'passed').length}/${pilot.length} 通过`);
  return summary.join('　|　');
}

function renderComparison(taskRows) {
  const selectedTask = data.tasks.find(task => task.id === taskSelect.value);
  const productHeaders = products.map(product => {
    const productRows = taskRows.filter(record => record.product === product);
    return `<th scope="col"><span class="comparison-product">${escapeHtml(product)}</span>
      <span class="comparison-model">${escapeHtml(modelConditionByProduct[product]?.label ?? '模型条件未记录')}</span>
      <span class="comparison-total">${escapeHtml(cardSummary(productRows))}</span></th>`;
  }).join('');
  const instanceRows = ['tc1', 'tc2', 'tc3'].map(instance => {
    const cells = products.map(product => {
      const productRows = taskRows.filter(record => record.product === product);
      const instanceRecords = productRows.filter(row => row.instance === instance);
      if (!instanceRecords.length) {
        const label = selectedTask?.excluded || selectedTask?.selectionTag?.startsWith('排除')
          ? '排除 · 不计分'
          : selectedTask?.unknown ? '未试跑'
            : isNonFormalTask(selectedTask) ? '候选未运行'
              : selectedTask?.core ? '正式未运行' : '无记录';
        return `<td><span class="comparison-empty">${label}</span></td>`;
      }
      return `<td>${instanceRecords.map(record => {
        const exception = exceptionLabel(record);
        const rawClass = record.raw === 'passed' ? 'pass' : record.raw === 'failed' ? 'fail' : 'na';
        const reportClass = record.report === 'passed' ? 'pass' : record.report === 'failed' ? 'fail' : 'na';
        const active = selectedRunId === String(record.runid) ? ' selected' : '';
        return `<button type="button" class="comparison-record${active}" data-run="${escapeHtml(record.runid)}"
          aria-label="${escapeHtml(product)} ${instance}，${isNonFormalRecord(record) ? '候选试跑' : '正式记录'}，原始${statusLabel(record.raw)}，报告${statusLabel(record.report)}，${timeLabel(record.time)}">
          <span class="comparison-scores"><span class="pill ${rawClass}">原始 ${statusLabel(record.raw)}</span><span class="pill ${reportClass}">报告 ${statusLabel(record.report)}</span></span>
          <span class="comparison-record-kind">${isNonFormalRecord(record) ? '候选试跑' : '正式记录'} · ${escapeHtml(timeLabel(record.time))}</span>
          ${exception ? `<span class="comparison-exception">${escapeHtml(exception)}</span>` : ''}
          <span class="comparison-open">查看运行详情 →</span>
        </button>`;
      }).join('')}</td>`;
    }).join('');
    return `<tr><th scope="row">${instance}</th>${cells}</tr>`;
  }).join('');
  comparison.innerHTML = `<div class="comparison-table-wrap"><table class="comparison-table"><thead><tr><th scope="col">实例</th>${productHeaders}</tr></thead><tbody>${instanceRows}</tbody></table></div>`;

  comparison.querySelectorAll('[data-run]').forEach(element => {
    const activate = () => {
      selectedRunId = element.dataset.run;
      const record = taskRows.find(row => String(row.runid) === selectedRunId);
      if (record) show(record);
    };
    element.addEventListener('click', activate);
  });
}

function renderProductView(rows) {
  productSelect.innerHTML = products.map(product => `<option value="${escapeHtml(product)}">${escapeHtml(product)}</option>`).join('');
  if (!products.includes(productSelect.value)) productSelect.value = products[0];
  const selectedRows = rows.filter(record => record.product === productSelect.value);
  productView.innerHTML = data.tasks.filter(task => taskAppearsInScope(task)).map(task => {
    const taskRows = selectedRows.filter(record => record.task.id === task.id);
    if (!taskRows.length) return '';
    return `<article class="product-task" data-task="${escapeHtml(task.id)}">
      <b>${escapeHtml(shortTitle(task))}</b>
      <span class="pill ${isNonFormalTask(task) ? 'pilot' : 'na'}">${isNonFormalTask(task) ? '含试跑记录' : task.core ? '核心题' : '候选题'}</span>
      <div class="instance-list">${taskRows.map(record => {
        const status = cardStatus(record);
        return `<div class="instance" tabindex="0" role="button" data-run="${escapeHtml(record.runid)}">
          <b>${escapeHtml(record.instance)}</b> · <span class="pill ${status.className}">${status.label}</span>
          <div class="inst-meta">${escapeHtml(exceptionLabel(record) || timeLabel(record.time))}</div>
        </div>`;
      }).join('')}</div>
    </article>`;
  }).join('') || '<p class="empty">当前范围没有该产品的记录。</p>';
  productView.querySelectorAll('[data-run]').forEach(element => {
    const activate = () => {
      selectedRunId = element.dataset.run;
      const record = rows.find(row => row.product === productSelect.value && String(row.runid) === selectedRunId);
      if (record) show(record);
    };
    element.addEventListener('click', activate);
    element.addEventListener('keydown', event => {
      if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); activate(); }
    });
  });
}

function timingDetails(record) {
  const runnerTotal = String(record.time ?? '').match(/Runner(?: 总时长)?\s*([\d.]+\s*秒)/);
  const rawTotal = String(record.time ?? '');
  const total = escapeHtml(runnerTotal ? `Runner 总时长 ${runnerTotal[1]}`
    : !rawTotal || /未记录|未提供/.test(rawTotal) ? '未记录' : rawTotal);
  const endpoints = record.staged || record.unrun
    ? '尚未运行；开始和结束时间未记录。'
    : record.startedAt || record.endedAt
      ? `${record.timingSource ?? '来源未记录'}：${record.startedAt ?? '开始时间未记录'} → ${record.endedAt ?? '结束时间未记录'}`
    : ['DSH', 'Codex'].includes(record.product)
      ? '查看结构化运行记录的 timing.started_at / timing.ended_at。'
      : '现有来源未提供可核验的开始和结束时间字段。';
  let queue = '该入口未提供可拆分的队列阶段时间；不从总耗时推算。';
  if (record.manual) queue = '手动界面运行；领取、提交与结束阶段没有独立计时记录。';
  else if (record.product === '豆包工作') {
    if (record.instance === 'tc1') queue = '等待领取 50.4 秒；领取至提交 71.4 秒；Runner 总时长 122.6 秒。';
    else if (record.instance === 'tc2') queue = '等待领取 49.6 秒；领取至提交 156.3 秒；Runner 总时长 206.8 秒。';
    else queue = '排队、领取至提交和 Runner 总时长均未记录。';
  }
  return { total, endpoints, queue };
}

function show(record) {
  const origin = `../${record.task.source}`;
  const runBase = record.archive
    ? `../${record.archive}/`
    : String(record.runid).startsWith('2026-') ? `../runs/自动化/${record.runid}/` : null;
  const modelNote = modelConditionByProduct[record.product] ?? { label: '未记录', source: '没有产品级模型条件记录。' };
  const timing = timingDetails(record);
  const detailStatus = record.staged ? '试跑准备'
    : record.unrun ? '尚未运行'
      : isNonFormalRecord(record) ? '试跑记录'
        : record.unknown ? '未试跑' : '正式记录';
  let scores = '尚无官方评分';
  if (record.attributionIssue) scores = `官方单例原始结果：${statusLabel(record.raw)}（题面/答案口径冲突；不作为产品失败）`;
  else if (isNonFormalRecord(record)) scores = `官方单例：${statusLabel(record.raw)}；不生成任务级 benchmark_score`;
  else if (!record.staged && !record.unrun && !record.unknown) scores = `官方原始：${statusLabel(record.raw)} · 报告计分：${statusLabel(record.report)}`;
  const links = [];
  if (origin) links.push(`<li><a href="${escapeHtml(origin)}">题目说明 / 来源</a></li>`);
  if (record.evidence) links.push(`<li><a href="../${escapeHtml(record.evidence)}">${record.staged ? '实例配置' : '评分 / 运行证据'}</a></li>`);
  if (record.rawEvidence) links.push(`<li><a href="../${escapeHtml(record.rawEvidence)}">官方评分器原始输出</a></li>`);
  if (record.runEvidence) links.push(`<li><a href="../${escapeHtml(record.runEvidence)}">运行与评分归档说明</a></li>`);
  if (record.outputEvidence) links.push(`<li><a href="../${escapeHtml(record.outputEvidence)}">回收产物</a></li>`);
  if (record.task.id === '493-18' && record.product === '豆包工作' && record.instance === 'tc3') {
    links.push('<li><a href="../runs/review/doubao-work-spreadsheetbench-2026-12-06/493-18-tc3-official-score/score-raw.json">官方原始评分 JSON</a></li>');
    links.push('<li><a href="../runs/review/doubao-work-493-18-report-score.json">报告计分调整 JSON</a></li>');
  }
  if (record.promptEvidence) links.push(`<li><a href="../${escapeHtml(record.promptEvidence)}">试跑提示</a></li>`);
  if (record.historyEvidence) links.push(`<li><a href="../${escapeHtml(record.historyEvidence)}">旧提示试跑与历史归因</a></li>`);
  if (record.inputEvidence) links.push(`<li><a href="../${escapeHtml(record.inputEvidence)}">试跑输入</a></li>`);
  if (record.audit) links.push(`<li><a href="../${escapeHtml(record.audit)}">区分度校准审查</a></li>`);
  const hashes = record.hashes ? `<details><summary>输入、提示与产物 SHA-256</summary><p>输入：${escapeHtml(record.hashes.input)}<br>提示：${escapeHtml(record.hashes.prompt)}<br>产物：${escapeHtml(record.hashes.output)}</p></details>` : '';
  if (record.task.promptDraft) links.push(`<li><a href="../${escapeHtml(record.task.promptDraft)}">统一提示草案</a></li>`);
  if (runBase) {
    links.push(`<li><a href="${escapeHtml(runBase)}run.json">结构化运行记录</a> · <a href="${escapeHtml(runBase)}events.jsonl">事件记录</a></li>`);
    if (record.archive) links.push(`<li><a href="${escapeHtml(runBase)}artifacts/outputs/${escapeHtml(record.task.id)}_${escapeHtml(record.instance.replace('tc', ''))}_output.xlsx">输出工作簿</a></li>`);
    if (record.calibration) links.push(`<li><a href="../${escapeHtml(record.calibration)}">校准证据</a></li>`);
  }

  detail.hidden = false;
  detail.innerHTML = `<button class="detail-close" type="button">收起详情</button>
    <h2>${escapeHtml(record.task.id)} · ${escapeHtml(record.product)} · ${escapeHtml(record.instance)}</h2>
    <p><span class="pill ${record.staged || record.unrun || record.unknown ? 'na' : isNonFormalRecord(record) ? 'pilot' : 'pass'}">${detailStatus}</span>　${escapeHtml(scores)}</p>
    ${record.reason ? `<h3>异常与判断</h3><p>${escapeHtml(record.reason)}</p>` : ''}
    <h3>时间</h3><p>总耗时：${timing.total}<br>开始 / 结束：${escapeHtml(timing.endpoints)}<br>队列阶段：${escapeHtml(timing.queue)}</p>
    <details><summary>题目要求${record.task.selectionNote ? '与选题说明' : ''}</summary><p>${escapeHtml(record.task.req)}${record.task.selectionNote ? `<br>${escapeHtml(record.task.selectionNote)}` : ''}</p></details>
    <details><summary>模型与运行条件</summary><p>补充模型条件：${escapeHtml(modelNote.label)}<br>${escapeHtml(modelNote.source)}<br>本例模型记录：${escapeHtml(record.model || '未记录')}<br>${escapeHtml(record.boundary || '运行边界未记录')}</p></details>
    <h3>证据入口</h3><ul>${links.length ? links.join('') : '<li>没有关联的证据链接。</li>'}</ul>${hashes}
    <p class="small">token、积分与倍率不展示；它们的来源和计费口径无法在五款产品间直接对齐。未知成绩和时间仍按原始记录标记，不推算为 0。</p>`;
  detail.querySelector('.detail-close').addEventListener('click', () => {
    detail.hidden = true;
    selectedRunId = null;
    draw();
  });
  detail.scrollIntoView({ block: 'start', behavior: 'smooth' });
}

function showIssue(info, taskRows, task) {
  let record;
  if (info === 'doubao') record = taskRows.find(row => row.product === '豆包工作' && row.instance === 'tc3');
  if (info === 'collection') record = taskRows.find(row => String(row.run).includes('not auto-collected'))
    ?? taskRows.find(row => row.product === 'WorkBuddy' && ['tc2', 'tc3'].includes(row.instance));
  if (!record) {
    record = {
      task, product: '—', instance: '题目说明', raw: 'unknown', report: 'unknown',
      run: '题目级背景', runid: '—', time: '未记录', model: '详见来源记录',
      boundary: '—', evidence: task?.source,
      reason: info === 'ambiguity' ? task?.req : '评分器读取公式缓存，不核验公式文本或触发重算。',
      unrun: info === 'formula',
    };
  }
  show(record);
}

function renderDatasetProgress() {
  let title, note, metrics;
  if (selectedDataset === 'spreadsheetbench') {
    const tasks = data.tasks.filter(task => !task.excluded);
    const scored = allRecords.filter(record => ['passed', 'failed'].includes(record.raw) && !record.staged && !record.unrun);
    const formalTasks = new Set(scored.filter(record => !isNonFormalRecord(record)).map(record => record.task.id));
    const pilotTasks = new Set(scored.filter(isNonFormalRecord).map(record => record.task.id));
    const issueTasks = new Set(allRecords.filter(record => exceptionLabel(record)).map(record => record.task.id));
    title = 'SpreadsheetBench 进展';
    note = '按已有记录统计。候选试跑不计入正式成绩；异常与题面/评分口径问题需看单题依据。';
    metrics = [
      { label: '正式评分题', value: `${formalTasks.size} / ${tasks.filter(task => task.core).length}`, note: '有正式评分记录 / 核心题数' },
      { label: '有记录的候选题', value: `${pilotTasks.size}`, note: '至少有一条试跑评分记录' },
      { label: '需看归因', value: `${issueTasks.size}`, note: '存在差异、口径问题或交付异常' },
    ];
  } else {
    const tasks = workflowCatalog.theagentcompany;
    const withRuns = tasks.filter(task => Object.values(task.productResults ?? {}).some(result => (result.entries ?? []).length));
    const withScores = tasks.filter(task => Object.values(task.productResults ?? {}).some(result => (result.entries ?? []).some(entry => entry.score)));
    title = 'TheAgentCompany 进展';
    note = '本地改编试跑、评分状态与官方环境成绩分开；本页不把本地分称为官方基准分。';
    metrics = [
      { label: '候选条目', value: `${tasks.length}`, note: '当前面板登记' },
      { label: '有运行记录', value: `${withRuns.length}`, note: '至少一个 Harness 有记录' },
      { label: '有评分记录', value: `${withScores.length}`, note: '本地或题目指定口径' },
    ];
  }
  datasetProgress.innerHTML = `<div class="progress-heading"><div><span class="eyebrow">总览</span><h2>${title}</h2></div><p>${note}</p></div><div class="progress-metrics">${metrics.map(metric => `<div class="progress-item"><span>${metric.label}</span><strong>${metric.value}</strong><small>${metric.note}</small></div>`).join('')}</div>`;
}

function draw() {
  drawNavigation();
  const tacTask = taskSelect.value.startsWith('tac:')
    ? workflowCatalog.theagentcompany.find(item => `tac:${item.id}` === taskSelect.value) : null;
  const task = tacTask ? { id: tacTask.id, title: tacTask.title, source: tacTask.source, req: tacTask.purpose } : data.tasks.find(item => item.id === taskSelect.value);
  const rows = visibleRecords();
  const taskRows = rows.filter(record => record.task.id === task?.id);
  const title = document.querySelector('#view-title');
  const note = document.querySelector('#task-note');
  document.querySelectorAll('.task-nav-item').forEach(button => button.classList.toggle('active', button.dataset.taskId === taskSelect.value));
  document.querySelectorAll('#task option').forEach(option => {
    option.hidden = selectedDataset === 'spreadsheetbench'
      ? !taskAppearsInScope(data.tasks.find(item => item.id === option.value)) : false;
  });
  document.querySelector('#mode-product').hidden = selectedDataset !== 'spreadsheetbench';
  productSelect.hidden = viewMode !== 'product';
  document.querySelector('#mode-product').textContent = viewMode === 'product' ? '按题目' : '按产品';

  const indexMode = viewMode === 'index';
  comparison.hidden = viewMode !== 'task' || Boolean(tacTask);
  productView.hidden = viewMode !== 'product';
  indexView.hidden = !indexMode;
  workflowDetail.hidden = indexMode || viewMode !== 'task';
  issueList.hidden = indexMode;
  detail.hidden = indexMode || detail.hidden;
  title.textContent = indexMode ? '自动化运行证据索引' : tacTask ? tacTask.title : viewMode === 'task' ? '五产品对比' : `${productSelect.value} · 各题结果`;
  note.textContent = indexMode ? '按 run_id 汇总；不自动纳入比较分' : tacTask
    ? '单题流程与已整理的运行证据' : task?.unknown && !task.instances ? '尚无产品运行结果' : '正式记录与试跑分开标注；不合并为排名';

  datasetTabs.innerHTML = workflowCatalog.sets.map(set => `<button type="button" class="dataset-tab${selectedDataset === set.id ? ' active' : ''}" data-dataset="${set.id}">${escapeHtml(set.name)}<span>${set.id === 'spreadsheetbench' ? `${data.tasks.length} 题` : `${workflowCatalog.theagentcompany.length} 项`}</span></button>`).join('');
  datasetTabs.querySelectorAll('[data-dataset]').forEach(button => button.addEventListener('click', () => {
    selectedDataset = button.dataset.dataset;
    const first = selectedDataset === 'spreadsheetbench' ? '493-18' : `tac:${workflowCatalog.theagentcompany[0].id}`;
    taskSelect.value = first;
    viewMode = 'task'; detail.hidden = true; selectedRunId = null; draw();
  }));
  const setInfo = workflowCatalog.sets.find(set => set.id === selectedDataset);
  renderDatasetProgress();
  datasetOverview.innerHTML = selectedDataset === 'theagentcompany'
    ? `<div class="dataset-summary"><span class="eyebrow">评测范围</span><p>本地改编试跑、评分状态与静态候选分开查看；本地结果不等于官方环境成绩。</p><div class="scope-chips"><span>文件处理</span><span>SQL</span><span>Excel</span><span>演示文稿</span><span>候选题</span></div><details class="dataset-note"><summary>数据集说明与覆盖范围</summary><p>${escapeHtml(setInfo.purpose)}</p><small>${escapeHtml(setInfo.note)}</small></details></div><div class="dataset-source"><span>来源</span><a href="../${escapeHtml(setInfo.source)}">测试集说明</a><a href="../runs/review/2026-12-10-已运行题目结论与归因.md">已运行题目归因</a><a href="../docs/题目记录/tracetrial-e8-exit-code.md">E8 诊断</a></div>`
    : `<div class="dataset-summary"><span class="eyebrow">评测目的</span><p>${escapeHtml(setInfo.purpose)}</p><small>${escapeHtml(setInfo.note)}</small></div><div class="dataset-source"><span>来源</span><a href="../${escapeHtml(setInfo.source)}">测试集说明</a><a href="../runs/review/2026-12-10-已运行题目结论与归因.md">已运行题目归因</a><a href="../docs/题目记录/tracetrial-e8-exit-code.md">E8 诊断</a></div>`;
  if (indexMode) return;
  const issues = issueDefinitions(task, taskRows);
  issueList.innerHTML = issues.map(issue => `<button type="button" class="issue" data-info="${escapeHtml(issue.info ?? '')}"${issue.runid ? ` data-run="${escapeHtml(issue.runid)}"` : ''}>${escapeHtml(issue.label)}</button>`).join('');
  issueList.querySelectorAll('[data-info]').forEach(button => button.addEventListener('click', () => {
    const info = button.dataset.info;
    if (button.dataset.run) {
      const record = taskRows.find(row => String(row.runid) === button.dataset.run);
      if (record) return show(record);
    }
    showIssue(info, taskRows, task);
  }));

  if (viewMode === 'task') {
    if (tacTask) {
      issueList.innerHTML = '';
      workflowDetail.innerHTML = renderTheAgentCompanyWorkflow(tacTask);
    } else {
      renderComparison(taskRows);
      workflowDetail.innerHTML = renderSpreadsheetWorkflow(task, taskRows);
    }
  }
  else renderProductView(rows);
}

function renderStages(states) {
  return `<ol class="workflow-stages">${states.map(([label, state, note]) => `<li class="stage-${state}"><b>${escapeHtml(label)}</b><span>${escapeHtml(note)}</span></li>`).join('')}</ol>`;
}

function tagChips(keys) {
  return keys.map(key => `<span class="tag-chip">${escapeHtml(workflowCatalog.tags[key] ?? key)}</span>`).join('');
}

function indexedEvidence(taskId, manualOnly = false) {
  if (manualOnly) return '<p class="muted">自动索引目前只覆盖 SpreadsheetBench；TheAgentCompany 的运行和评分证据请查看上方人工整理的链接。</p>';
  if (!evidenceIndex) return '<p class="muted">自动索引尚未加载；刷新 evidence-index 后，此处会自动关联新运行。索引记录只作为证据，不自动变成试跑或正式结果。</p>';
  const matches = evidenceIndex.records.filter(item => String(item.task_id ?? item.case_id ?? '').toLowerCase().includes(String(taskId).toLowerCase()));
  if (!matches.length) return '<p class="muted">索引中没有匹配到该题的运行；人工补充记录仍保留在本题说明中。</p>';
  return `<ul>${matches.slice(0, 12).map(item => {
    const source = item.sources?.find(entry => entry.path === 'run.json') ?? item.sources?.find(entry => entry.path === 'events.jsonl') ?? item.sources?.find(entry => entry.path === 'case.json');
    const href = source && item.source_run_path ? `../${item.source_run_path}/${source.path}` : null;
    const score = item.scores?.length ? item.scores.map(s => statusText(s.status)).join('、') : '未关联评分';
    return `<li>${href ? `<a href="${escapeHtml(href)}">${escapeHtml(item.run_id ?? 'run_id 未知')}</a>` : escapeHtml(item.run_id ?? 'run_id 未知')} · ${escapeHtml(item.product_id ?? '产品未知')} · ${escapeHtml(statusText(item.execution_status))} · ${escapeHtml(score)}</li>`;
  }).join('')}</ul>`;
}

const attributionDraft = {
  '493-18':'豆包 tc3 官方原始通过、报告计 0：运行读取了旧结果摘要。题面是否要求保留行上移存在歧义。',
  '283-7':'WorkBuddy 首次被停止且无产物；元宝首次下载为 NoSuchKey XML。各自独立复试 tc1 已回收有效工作簿并通过官方单例；元宝会话关联待核，WorkBuddy session ID 未知。',
  '115-31':'豆包产物遵循统一提示复制表头，但官方答案使用不同表头；该评分冲突不能直接解释为能力失败。',
  '160-6':'Codex tc2/tc3 内容评分通过，但旧提示中的输出文件名合同导致自动回收失败。',
  '177-6':'旧提示与参考答案、修订后 NBSP 月格的空白与零口径均有冲突；评分不宜直接作为能力分。',
  '565-19':'旧 tc1 数据从 D1 开始，评分区从 D2 开始；修订提示后三例通过，旧记录仍保留。',
  'ds-sql-exercise':'当前补测 Codex 0/6、DSH 6/6；题面“写查询”与评分要求写结果值容易混淆，不能直接断定 Harness 根因。',
  'ds-format-excel-sheets':'DSH 清除了原有填充；元宝原件解析阻塞，修复副本的诊断分不能替代原始分。',
  'admin-remove-pages-pdf':'Codex、DSH、WorkBuddy、豆包和元宝产物均通过 local-0.2；元宝实际模式待核；官方参考文件与输入存在差异，官方分为 null。',
  'admin-get-best-vendor-quote':'DataCore 仅 4 块 SSD，不符合至少六块；CloudTech 是否合格取决于 1.92 TB 是下限还是精确规格。Codex 同一 CSV 条件评分为通过/失败，整体 ambiguous；官方分 null。',
  'ds-stock-analysis-slides':'DSH 运行完成且回收产物，图表标签乱码；环境缺字体和图像自检不可用是相关条件，唯一根因仍待复核。Codex CSV 结构检查失败；两者评分口径不同。',
};
function renderAttributionDraft(id) {
  const summary = attributionDraft[id];
  if (!summary) return '';
  return `<section class="prompt-status"><div class="prompt-status-head"><h4>结论与归因</h4><span class="pill warn">工作稿 · 待独立复核</span></div><p>${escapeHtml(summary)}</p><a href="../runs/review/2026-12-10-已运行题目结论与归因.md">查看完整工作稿与证据</a>${id === '283-7' ? ' · <a href="../runs/review/mac-spreadsheetbench-283-7-retry-tc1-02-20261210/assessment.md">查看 tc1 复试评分与关联</a>' : ''}</section>`;
}

function renderSpreadsheetWorkflow(task, rows) {
  if (!task) return '';
  rows = allRecords.filter(record => record.task.id === task.id);
  const meta = workflowCatalog.spreadsheetbench[task.id] ?? {};
  const hasPilot = rows.some(record => isNonFormalRecord(record));
  const hasFormal = rows.some(record => !isNonFormalRecord(record));
  const calibration = meta.calibration ?? (task.selectionNote ?? '尚无独立校准记录；不能由 Codex 试跑通过或失败自动决定题目去留。');
  const attribution = meta.attribution ?? (rows.length ? '目前只展示可核验的评分和产物差异；没有足够过程证据时标记为证据不足。' : '尚无可比较的运行证据。');
  const excludedByDecision = Boolean(task.excluded || task.selectionTag === '移出核心' || task.selectionTag?.startsWith('排除'));
  const candidateOnly = isNonFormalTask(task);
  const stages = [
    ['候选题', task.selectionTag || task.core ? 'done' : 'pending', task.selectionTag ?? (task.core ? '已列入当前题单' : '候选待审')],
    ['评分校准', meta.calibration || task.calibration ? 'review' : 'pending', calibration],
    ['Codex 试跑', hasPilot ? 'done' : 'pending', hasPilot ? `${rows.filter(isNonFormalRecord).length} 条试跑/准备记录` : '未发现 Codex 试跑记录'],
    ['归因分析', meta.attribution ? 'review' : 'pending', meta.attributionLevel ?? (rows.length ? '按证据逐条分析' : '证据不足')],
    ['题目收录状态', excludedByDecision ? 'review' : candidateOnly ? 'decision' : task.core ? 'done' : 'decision', excludedByDecision ? (task.selectionNote ?? '当前版本排除，不计入正式分') : candidateOnly && task.core ? '候选保留不等于正式准入；正式评测仍待人工决定' : task.selectionNote ?? (task.core ? '入选正式比较范围' : '待定；需结合校准与证据决定')],
    ['五款正式评测', hasFormal ? 'done' : 'pending', hasFormal ? '有正式范围记录；见上方五产品对比' : '尚无正式结果'],
    ['跨产品归因', hasFormal ? 'review' : 'pending', '模型、工具和环境条件不一致时，只描述观察差异，不断言 Harness 内部原因'],
  ];
  const source = meta.evidence ? `<p>${escapeHtml(meta.evidence)}</p>` : '';
  const scoreEvidence = meta.scoreEvidence
    ? `<p><a href="../${escapeHtml(meta.scoreEvidence)}">查看官方评分与归档记录</a></p>` : '';
  const manualEvidence = (meta.manualEvidence ?? []).map(item => `<li><a href="../${escapeHtml(item.path)}">${escapeHtml(item.label)}</a></li>`).join('');
  const promptStatus = task.promptStatus ? `<section class="prompt-status"><div class="prompt-status-head"><h4>提示修订</h4><span class="pill ${escapeHtml(task.promptStatus.kind ?? 'na')}">${escapeHtml(task.promptStatus.label)}</span></div><p>${escapeHtml(task.promptStatus.detail)}</p><p><b>下一步</b>：${escapeHtml(task.promptStatus.next)}</p><a href="../${escapeHtml(task.promptStatus.evidence)}">查看提示/状态依据</a></section>` : '';
  const recLinks = rows.slice(0, 10).map(record => {
    let href = record.evidence;
    if (href?.endsWith('/')) href = ['115-31','160-6'].includes(task.id)
      ? `runs/review/candidate-pilot-20261208/scores/${task.id}-${record.instance}-score.json`
      : `runs/isolated/spreadsheetbench-eight-task-codex-pilot-20261208/scores/${task.id}-${record.instance}-score.json`;
    return href ? `<li><a href="../${escapeHtml(href)}">${escapeHtml(record.product)} ${escapeHtml(record.instance)} · ${escapeHtml(isNonFormalRecord(record) ? '试跑/校准证据' : '正式结果证据')}</a></li>` : '';
  }).filter(Boolean).join('');
  return `<article class="workflow-card"><div class="workflow-card-head"><div><span class="eyebrow">${escapeHtml(task.id)} · 题目流程</span><h3>${escapeHtml(task.title)}</h3></div><div class="tag-list">${tagChips(meta.tags ?? ['spreadsheet','files','steps','verify','deliver'])}</div></div>
    ${renderAttributionDraft(task.id)}${renderStages(stages)}
    ${promptStatus}
    <div class="workflow-panels"><section><h4>评分校准</h4><p>${escapeHtml(calibration)}</p><small>评分分层：官方原始分、本地补充检查、报告计分、试跑与正式结果分别保留；Codex 结果只作证据，不自动决定准入。</small></section><section><h4>试跑后归因</h4><p>${escapeHtml(attribution)}</p><span class="attribution-label">${escapeHtml(meta.attributionLevel ?? '证据不足')}</span></section></div>
    <details class="evidence-disclosure"><summary>题目来源与人工整理的证据</summary><ul><li><a href="../${escapeHtml(task.source)}">题目与选题来源</a></li>${recLinks || '<li>暂无关联试跑证据链接。</li>'}${manualEvidence}</ul>${source}${scoreEvidence}</details>
    <details class="evidence-disclosure"><summary>自动关联运行索引</summary>${indexedEvidence(task.id)}</details>
  </article>`;
}

function tacStateClass(state) {
  return ({ pass:'pass', fail:'fail', timeout:'fail', blocked:'warn', mixed:'warn', partial:'warn' })[state] ?? 'na';
}

function renderTACComparison(task) {
  return `<section class="tac-compare" aria-label="五 Harness 对比">
    <div class="tac-compare-head"><h4>五 Harness 对比</h4><span>${escapeHtml(task.comparisonNote ?? '本地改编结果与未试跑状态并列；不同批次分开，不生成排名。')}</span></div>
    <div class="comparison tac-comparison">${products.map(product => {
      const result = task.productResults?.[product] ?? {
        state:'na', label:'未试跑', entries:[{ batch:'当前题目状态', headline:'无产品运行记录', note:task.id === 'admin-mass-forms-filling'
          ? '输入转移审批未通过；没有向任何产品提交任务。'
          : '当前目录和关联证据中未见该 Harness 的题目运行记录。', evidence:[] }],
      };
      const entries = result.entries ?? [];
      return `<article class="product-col tac-product-col">
        <div class="tac-product-head"><h5>${escapeHtml(product)}</h5><span class="pill ${tacStateClass(result.state)}">${escapeHtml(result.label ?? '状态未记录')}</span></div>
        ${entries.map(entry => {
          const evidence = [...new Map((entry.evidence ?? []).map(item => [item.path, item])).values()];
          const score = entry.score ?? { label:'评分状态', value:result.state === 'na' ? '未运行' : '未取得', scope:'没有数字评分记录' };
          return `<section class="tac-run-entry"><small>${escapeHtml(entry.batch ?? '运行批次未记录')}</small>
            <div class="tac-score-box ${tacStateClass(result.state)}"><span>${escapeHtml(score.label)}</span><strong>${escapeHtml(score.value)}</strong><small>${escapeHtml(score.scope ?? '评分口径未记录')}</small></div>
            <div class="tac-analysis"><span>结果分析</span><b>${escapeHtml(entry.headline ?? '结果未记录')}</b><p>${escapeHtml(entry.note ?? '')}</p></div>
            ${evidence.length ? `<details><summary>运行与评分证据（${evidence.length}）</summary><ul>${evidence.map(item => `<li><a href="../${escapeHtml(item.path)}">${escapeHtml(item.label)}</a></li>`).join('')}</ul></details>` : ''}</section>`;
        }).join('')}
      </article>`;
    }).join('')}</div>
  </section>`;
}

function renderTheAgentCompanyWorkflow(task) {
  const packagePrepared = task.casePreparation?.packageStatus === 'admitted';
  const executionBlocked = packagePrepared || /阻塞|排除/.test(String(task.group ?? ''));
  const preflightStatus = executionBlocked ? 'blocked' : 'pending';
  const preflightNote = packagePrepared ? task.casePreparation.runtimeBlocker
    : executionBlocked ? (task.calibration ?? task.attribution ?? '当前准入阻塞；解除前不启动产品预检')
      : '题包准备完成后再核对产品运行环境、输入隔离与产物回收';
  const stages = task.stages ?? [
    ['候选题', 'done', task.group],
    ['评分校准', packagePrepared ? 'done' : task.id === 'ds-sql-exercise' ? 'review' : task.id === 'ds-format-excel-sheets' ? 'review' : 'pending', task.calibration],
    ['产品侧非计分预检', preflightStatus, preflightNote],
    ['Codex 试跑', task.id === 'ds-sql-exercise' ? 'done' : 'pending', task.id === 'ds-sql-exercise' ? '历史本地改编预实验；不作官方 benchmark 分' : '当前候选记录未见产品任务运行'],
    ['归因分析', task.id === 'ds-sql-exercise' ? 'review' : 'pending', task.attributionLevel],
    ['人工决定是否纳入', 'decision', '待人工查看环境适配、评分和证据；不会按 Codex 结果自动纳入'],
    ['五款正式评测', 'pending', '尚无本面板登记的五款官方环境正式结果'],
    ['跨产品归因', 'pending', '正式运行后再按行为、产物和证据比较'],
  ];
  const metrics = task.runMetrics ?? [];
  const renderMetrics = items => `<section class="run-metrics" aria-label="评分、运行时间和 token">${items.map(metric => `<div class="run-metric"><span>${escapeHtml(metric.label)}</span><strong>${escapeHtml(metric.value)}</strong><small>${escapeHtml(metric.note)}</small></div>`).join('')}</section>`;
  const metricDetails = metrics.length
    ? `<details class="evidence-disclosure metric-disclosure"><summary>运行条件、耗时与 token（${metrics.length} 项）</summary><p class="muted">DSH 逐步骤用量的累计语义尚未确认，逐步求和仅为记录值，不能视为已确认的总用量。</p>${renderMetrics(metrics)}</details>` : '';
  const evidenceByPath = new Map();
  if (task.source) evidenceByPath.set(task.source, { path: task.source, label: '候选/题目记录' });
  for (const item of task.evidence ?? []) if (!evidenceByPath.has(item.path)) evidenceByPath.set(item.path, item);
  const evidenceLinks = [...evidenceByPath.values()].map(item => `<li><a href="../${escapeHtml(item.path)}">${escapeHtml(item.label)}</a></li>`).join('');
  const purpose = task.purpose ? `<details class="evidence-disclosure task-scope"><summary>题目范围与限制</summary><p>${escapeHtml(task.purpose)}</p></details>` : '';
  const decisionClass = task.id === 'admin-remove-pages-pdf' ? ' selected-status' : task.id === 'admin-get-best-vendor-quote' ? ' excluded-status' : '';
  return `<article class="workflow-card"><div class="workflow-card-head"><div><span class="eyebrow">TheAgentCompany · ${escapeHtml(task.id)}</span><h3>${escapeHtml(task.title)}</h3></div><div class="tag-list">${tagChips(task.tags ?? [])}</div></div>
    <div class="tac-status-line"><span class="candidate-status${decisionClass}">${escapeHtml(task.id === 'admin-remove-pages-pdf' ? '入选 · 基础对照' : task.id === 'admin-get-best-vendor-quote' ? '排除 · 题面规格待澄清' : task.group ?? '待定')}</span><span class="tac-run-status">${escapeHtml(task.status ?? '状态未记录')}</span></div>
    ${renderTACComparison(task)}${renderAttributionDraft(task.id)}${renderStages(stages)}
    <div class="workflow-panels"><section><h4>评分与运行状态</h4><p>${escapeHtml(task.calibration ?? '尚无评分说明。')}</p></section><section><h4>结果归因</h4><p>${escapeHtml(task.attribution ?? '尚无归因说明。')}</p><span class="attribution-label">${escapeHtml(task.attributionLevel ?? '证据不足')}</span></section></div>
    ${metricDetails}${purpose}
    <details class="evidence-disclosure"><summary>题目、运行与评分证据（${evidenceByPath.size}）</summary><ul>${evidenceLinks || '<li>暂无关联证据。</li>'}</ul></details>
  </article>`;
}

function statusText(value) {
  return ({
    passed: '通过', failed: '失败', unknown: '未知', not_checked: '未核验',
    not_scored: '未评分', captured: '已记录', partial: '部分记录',
    not_available: '不可用', incomplete_record: '记录不完整',
    actual_hash_verified: '产物哈希匹配', declared_hash_only: '仅声明哈希',
    unmatched_or_missing: '未匹配产物', line_ending_only_mismatch: '仅换行差异',
    hash_mismatch: '哈希不匹配', not_archived: '未归档',
  })[value] ?? value ?? '未知';
}

function renderEvidenceIndex(query = '') {
  if (!evidenceIndex) return;
  const normalized = query.trim().toLowerCase();
  const records = evidenceIndex.records.filter(record => [record.run_id, record.task_id, record.case_id, record.product_id]
    .some(value => String(value ?? '').toLowerCase().includes(normalized)));
  document.querySelector('#index-note').textContent = `${evidenceIndex.record_count} 条索引记录（仅 SpreadsheetBench）· ${evidenceIndex.run_id_duplicates.length} 个重复 run_id。TheAgentCompany 运行见各题手工证据入口。索引不替代人工正式 / 试跑归类或报告判断。`;
  document.querySelector('#index-rows').innerHTML = records.map(record => {
    const score = record.scores.length
      ? record.scores.map(item => `${statusText(item.status)} · ${statusText(item.artifact_match)}`).join('<br>')
      : '未关联评分';
    const artifactState = record.artifacts.map(item => statusText(item.status)).join('、') || '未记录';
    const evidenceSource = record.sources.find(source => source.path === 'run.json')
      ?? record.sources.find(source => source.path === 'events.jsonl')
      ?? record.sources.find(source => source.path === 'case.json');
    const runHref = evidenceSource && record.source_run_path
      ? `../${record.source_run_path}/${evidenceSource.path}` : null;
    const scoreHref = record.scores.find(item => item.record_path)?.record_path;
    return `<tr>
      <td>${escapeHtml(record.run_id ?? 'run_id 未知')}<br><span class="muted">${escapeHtml(record.task_id ?? record.case_id ?? '题目未知')}</span></td>
      <td>${escapeHtml(record.product_id ?? '未知')}</td>
      <td>${escapeHtml(statusText(record.execution_status))}</td>
      <td>${scoreHref ? `<a href="../${escapeHtml(scoreHref)}">${score}</a>` : escapeHtml(score)}</td>
      <td>${escapeHtml(artifactState)}</td>
      <td>${runHref ? `<a href="${escapeHtml(runHref)}">${escapeHtml(evidenceSource.path)}</a>` : '来源缺失'}</td>
    </tr>`;
  }).join('') || '<tr><td colspan="6" class="index-empty">没有匹配记录。</td></tr>';
}

async function loadEvidenceIndex() {
  try {
    const response = await fetch('./evidence-index.json', { cache: 'no-store' });
    if (!response.ok) return;
    const index = await response.json();
    if (!Array.isArray(index.records)) return;
    evidenceIndex = {
      record_count: index.record_count ?? index.records.length,
      run_id_duplicates: index.run_id_duplicates ?? [],
      records: index.records,
    };
    indexButton.hidden = false;
    indexButton.textContent = `自动证据索引 · ${evidenceIndex.record_count}`;
    renderEvidenceIndex();
    draw();
  } catch {
    // The curated comparison remains usable when the generated index has not been built.
  }
}

for (const task of data.tasks) taskSelect.add(new Option(shortTitle(task), task.id));
for (const task of workflowCatalog.theagentcompany) taskSelect.add(new Option(task.title, `tac:${task.id}`));
taskSelect.value = pendingReturnState?.taskId ?? (selectedDataset === 'theagentcompany'
  ? `tac:${workflowCatalog.theagentcompany[0].id}` : '493-18');
if (products.includes(pendingReturnState?.product)) productSelect.value = pendingReturnState.product;
if (typeof pendingReturnState?.indexSearch === 'string') document.querySelector('#index-search').value = pendingReturnState.indexSearch;
productSelect.addEventListener('change', draw);
taskSelect.addEventListener('change', draw);
const navToggle = document.querySelector('#nav-toggle');
const navScrim = document.querySelector('#nav-scrim');
function rememberReturnState() {
  try {
    sessionStorage.setItem(returnStateKey, JSON.stringify({
      dataset: selectedDataset,
      taskId: taskSelect.value,
      viewMode,
      product: productSelect.value,
      indexSearch: document.querySelector('#index-search').value,
      selectedRunId,
      detailVisible: !detail.hidden,
      navOpen: true,
    }));
  } catch { /* sessionStorage may be unavailable for file:// pages. */ }
}

function setNavigationOpen(open) {
  document.body.classList.toggle('nav-open', open);
  navToggle.setAttribute('aria-expanded', String(open));
  navScrim.hidden = !open;
  if (open) {
    requestAnimationFrame(() => {
      taskNav.querySelector('.task-nav-item.active')?.scrollIntoView({ block: 'nearest' });
      taskNav.querySelector('.task-nav-item.active')?.focus({ preventScroll: true });
    });
  } else if (window.matchMedia('(max-width: 1100px)').matches) {
    navToggle.focus({ preventScroll: true });
  }
}

function restoreReturnState(state) {
  if (!state || !['spreadsheetbench', 'theagentcompany'].includes(state.dataset)) return;
  selectedDataset = state.dataset;
  viewMode = ['task', 'product', 'index'].includes(state.viewMode) ? state.viewMode : 'task';
  if (products.includes(state.product)) productSelect.value = state.product;
  if (typeof state.indexSearch === 'string') document.querySelector('#index-search').value = state.indexSearch;
  if (typeof state.taskId === 'string') taskSelect.value = state.taskId;
  selectedRunId = state.selectedRunId ?? null;
  detail.hidden = true;
  draw();
  if (state.detailVisible && selectedRunId) {
    const record = allRecords.find(item => item.task.id === taskSelect.value && String(item.runid) === String(selectedRunId));
    if (record) show(record);
  }
  if (state.navOpen && window.matchMedia('(max-width: 1100px)').matches) setNavigationOpen(true);
  clearReturnState();
}

navToggle.addEventListener('click', () => setNavigationOpen(!document.body.classList.contains('nav-open')));
navScrim.addEventListener('click', () => setNavigationOpen(false));
document.addEventListener('keydown', event => { if (event.key === 'Escape') setNavigationOpen(false); });
window.matchMedia('(max-width: 1100px)').addEventListener('change', event => {
  if (!event.matches) setNavigationOpen(false);
});
document.addEventListener('click', event => {
  const clickTarget = event.target instanceof Element ? event.target : event.target.parentElement;
  const link = clickTarget?.closest('a[href]');
  if (!link || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  const target = new URL(link.href, location.href);
  if (target.origin !== location.origin) return;
  const repoRoot = new URL('../', location.href);
  const dashboardRoot = new URL('./', location.href);
  const isEvidenceReader = target.pathname === new URL('./evidence.html', location.href).pathname;
  const isRepoFile = target.pathname.startsWith(repoRoot.pathname) && !target.pathname.startsWith(dashboardRoot.pathname);
  if (isEvidenceReader || isRepoFile) rememberReturnState();

  if (target.pathname.toLowerCase().endsWith('.md') && isRepoFile) {
    let repoPath;
    try { repoPath = decodeURIComponent(target.pathname.slice(repoRoot.pathname.length)); }
    catch { return; }
    event.preventDefault();
    location.href = new URL(`./evidence.html?path=${encodeURIComponent(repoPath)}`, location.href).href;
  }
}, true);
document.querySelector('#mode-product').addEventListener('click', () => {
  viewMode = viewMode === 'product' ? 'task' : 'product';
  detail.hidden = true;
  draw();
});
indexButton.addEventListener('click', () => {
  viewMode = viewMode === 'index' ? 'task' : 'index';
  detail.hidden = true;
  draw();
});
document.querySelector('#index-search').addEventListener('input', event => renderEvidenceIndex(event.target.value));
window.addEventListener('pageshow', () => {
  const state = getReturnState();
  if (state) restoreReturnState(state);
});
if (pendingReturnState) restoreReturnState(pendingReturnState);
else draw();
routeMarkdownLinks();
new MutationObserver(() => routeMarkdownLinks()).observe(document.body, { childList: true, subtree: true });
loadEvidenceIndex();
