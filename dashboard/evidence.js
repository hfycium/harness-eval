const allowedRoots = ['docs/', 'runs/review/', 'cases/public/'];
const requestedPath = new URLSearchParams(location.search).get('path') ?? '';
const sourceLabel = document.querySelector('#evidence-source');
const status = document.querySelector('#evidence-status');
const content = document.querySelector('#evidence-content');
try {
  if (new URLSearchParams(location.search).get('from') === 'records') {
    document.querySelector('#evidence-back').href = './records.html';
  } else if (sessionStorage.getItem('harnessDashboardReturnState')) {
    document.querySelector('#evidence-back').href = './?resume=1';
  }
} catch { /* Direct evidence links can still return to the panel root. */ }

function validPath(path) {
  const parts = path.split('/');
  return path.endsWith('.md')
    && allowedRoots.some(root => path.startsWith(root))
    && !path.includes('\\')
    && !parts.some(part => !part || part === '.' || part === '..')
    && !/(credential|secret|token|private|session)/i.test(path);
}

async function loadEvidence() {
  if (!validPath(requestedPath)) {
    sourceLabel.textContent = '来源路径不可用';
    status.textContent = '此阅读页仅打开面板登记的公开 Markdown 证据。';
    return;
  }

  sourceLabel.textContent = requestedPath;
  try {
    const url = new URL(`../${requestedPath.split('/').map(encodeURIComponent).join('/')}`, location.href);
    if (url.origin !== location.origin) throw new Error('来源必须位于当前本地仓库');
    const response = await fetch(url, { cache: 'no-store', credentials: 'same-origin' });
    if (!response.ok) throw new Error(`读取失败（HTTP ${response.status}）`);
    const bytes = await response.arrayBuffer();
    const text = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
    content.textContent = text;
    content.hidden = false;
    status.hidden = true;
  } catch (error) {
    status.textContent = error instanceof TypeError
      ? '无法读取该证据。请从仓库根目录启动本地 HTTP 服务后重试。'
      : `无法读取证据：${error.message}`;
  }
}

loadEvidence();
