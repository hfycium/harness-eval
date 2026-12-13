const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');

const dashboardDir = __dirname;
const assets = ['collaboration.html', 'collaboration.js', 'collaboration.css', 'collaboration-store.js', 'collaboration-api-store.js'];
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8' };

test('协作任务页面及独立资源可经本地 HTTP 加载，且不依赖评测记录脚本/样式', async t => {
  const server = http.createServer((request, response) => {
    const file = path.join(dashboardDir, path.basename(new URL(request.url, 'http://localhost').pathname));
    if (!assets.includes(path.basename(file))) { response.writeHead(404).end(); return; }
    response.writeHead(200, { 'content-type': types[path.extname(file)] });
    fs.createReadStream(file).pipe(response);
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  t.after(() => new Promise(resolve => server.close(resolve)));
  const base = `http://127.0.0.1:${server.address().port}`;
  for (const asset of assets) {
    const response = await fetch(`${base}/${asset}`);
    assert.equal(response.status, 200, asset);
    const body = await response.text();
    assert.ok(body.length > 0, asset);
    if (asset === 'collaboration.html') {
      assert.match(body, /collaboration\.css/);
      assert.match(body, /collaboration-store\.js/);
      assert.match(body, /collaboration-api-store\.js\?v=collab-shared-20261213-2/);
      assert.match(body, /collaboration\.js\?v=collab-shared-20261213-2/);
      assert.match(body, /collaboration\.js/);
      assert.match(body, /thread-binding-dialog/);
      assert.match(body, /此页面不枚举对话，也不读取对话历史/);
      for (const forbidden of ['records.js', 'records-data.js', 'workflow-data.js', 'styles.css', 'evidence.js']) assert.doesNotMatch(body, new RegExp(forbidden.replace('.', '\\.')));
    }
    if (asset === 'collaboration.js') assert.doesNotMatch(body, /localStorage|sessionStorage/);
  }
});

test('总览导航新增协作任务入口，记录页文件仍由既有导航链接提供', () => {
  const html = fs.readFileSync(path.join(dashboardDir, 'index.html'), 'utf8');
  assert.match(html, /href="http:\/\/127\.0\.0\.1:8787\/collaboration\.html"/);
  assert.match(html, /href="\.\/records\.html"/);
});
