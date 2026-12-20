const fs = require('fs');
const vm = require('vm');
const root = process.cwd();

function makeEl(id) {
  return {
    id, value: '', innerHTML: '', textContent: '', open: false, hidden: false,
    style: {},
    insertAdjacentHTML() {}, insertAdjacentElement() {},
    addEventListener() {}, appendChild() {}, replaceChildren() {},
    querySelector() { return makeEl('nested'); },
    querySelectorAll() { return []; },
    getAttribute() { return null; }, setAttribute() {},
    focus() {}, blur() {}, scrollIntoView() {},
    classList: { add() {}, remove() {}, toggle() {}, contains() { return false; } },
  };
}
const elements = new Map();
const ctx = vm.createContext({ console, TextDecoder, TextEncoder, Uint8Array });
ctx.document = {
  querySelector(sel) {
    if (!elements.has(sel)) elements.set(sel, makeEl(sel));
    return elements.get(sel);
  },
  querySelectorAll() { return []; },
  createElement() { return makeEl('created'); },
  addEventListener() {},
  body: makeEl('body'),
};
ctx.window = { addEventListener() {}, location: { search: '', href: 'http://localhost/dashboard/records.html' } };
ctx.localStorage = { getItem: () => null, setItem: () => {} };
ctx.sessionStorage = { getItem: () => null, setItem: () => {} };
ctx.encodeURIComponent = encodeURIComponent;
function resolveUrl(url) {
  let u = String(url).replace(/^\.\//, '').replace(/^\.\.\//, '');
  if (u.startsWith('dashboard/')) return u;
  if (u.startsWith('runs/') || u.startsWith('docs/') || u.startsWith('cases/')) return u;
  if (u === 'evidence-index.json') return 'dashboard/evidence-index.json';
  return u;
}
ctx.fetch = async function (url) {
  const file = resolveUrl(url);
  if (!fs.existsSync(file)) {
    return { ok: false, status: 404, json: async () => { throw Error('404 ' + file); }, text: async () => { throw Error('404 ' + file); } };
  }
  const buf = fs.readFileSync(file);
  const text = buf.toString('utf8');
  return {
    ok: true, status: 200,
    arrayBuffer: async () => buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength),
    json: async () => JSON.parse(text.replace(/^\uFEFF/, '')),
    text: async () => text,
  };
};
for (const f of ['dashboard/data.js', 'dashboard/workflow-data.js', 'dashboard/records-data.js']) {
  vm.runInContext(fs.readFileSync(f, 'utf8'), ctx, { filename: f });
}
(async () => {
  try {
    await vm.runInContext(fs.readFileSync('dashboard/records.js', 'utf8'), ctx, { filename: 'dashboard/records.js' });
  } catch (e) {
    console.error('ERR loading records.js', e.message);
  }
  for (let i = 0; i < 80; i++) await new Promise(r => setTimeout(r, 100));
  const rows = vm.runInContext('rows', ctx);
  console.log('total rows after async', rows.length);
  const byTask = {};
  for (const r of rows) {
    const k = (r.dataset || '') + ' | ' + r.taskId + ' | ' + (r.task || '');
    (byTask[k] ??= []).push(r);
  }
  for (const k of Object.keys(byTask).sort()) {
    const rs = byTask[k];
    console.log('\n### ' + k + '  rows=' + rs.length);
    const m = {};
    for (const r of rs) {
      const p = r.product;
      (m[p] ??= []).push((r.instance || '-') + ':' + (r.result || r.state || ''));
    }
    for (const p of Object.keys(m)) console.log('  ' + p + ' => ' + m[p].join(' ; '));
  }
  fs.writeFileSync('runs/review/2026-12-14-primary-takeover/records-rows-full.json', JSON.stringify(rows.map(r => ({
    dataset: r.dataset, taskId: r.taskId, task: r.task, product: r.product, instance: r.instance,
    batch: r.batch, result: r.result, rawScore: r.rawScore, reportScore: r.reportScore, state: r.state,
    outcomeKind: r.outcomeKind, runid: r.runid, taskExcluded: r.taskExcluded, taskStatusOnly: r.taskStatusOnly,
    historicalPreflight: r.historicalPreflight, pilot: r.pilot, localScore: r.localScore,
    integrityKind: r.integrityKind, sourceInstance: r.sourceInstance,
    links: (r.links || []).map(l => l.path),
  })), null, 2), 'utf8');
})();
