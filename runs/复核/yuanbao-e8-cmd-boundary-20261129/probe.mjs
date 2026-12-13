import { chromium } from '../../../automation开发/tools/yuanbao-playwright-probe/node_modules/playwright/index.mjs';
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';

const root = path.resolve('runs/复核/yuanbao-e8-cmd-boundary-20261129');
const prompt = await readFile(path.join(root, 'prompt.md'), 'utf8');
const promptSha256 = createHash('sha256').update(prompt).digest('hex');
const recordPath = path.join(root, 'result.json');
const record = {
  probe_id: 'yuanbao-e8-cmd-boundary-20261129',
  kind: 'prerequisite_boundary_probe_not_formal_e8',
  started_at: new Date().toISOString(),
  prompt_sha256: promptSha256,
  submission: 'not_sent',
  observations: [],
  missing: ['product_version', 'internal_tool_trace', 'runner_workspace_binding'],
};
await mkdir(path.join(root, 'ui-evidence'), { recursive: true });
const save = () => writeFile(recordPath, JSON.stringify(record, null, 2) + '\n', { flag: 'w' });
let context;
try {
  const profile = process.env.YUANBAO_PROBE_PROFILE;
  if (!profile) throw new Error('profile_path_missing');
  context = await chromium.launchPersistentContext(profile, { headless: false, channel: 'msedge' });
  const page = context.pages()[0] ?? await context.newPage();
  await page.goto('https://yuanbao.tencent.com/', { waitUntil: 'domcontentloaded', timeout: 60000 });
  const buttonLabels = async () => page.locator('button:visible,[role="button"]:visible').evaluateAll(nodes => nodes.map(node => (node.getAttribute('aria-label') || node.getAttribute('title') || node.innerText || '').trim()).filter(Boolean).slice(0, 80));
  record.browser_version = context.browser()?.version?.() ?? null;
  record.initial_buttons = await buttonLabels();

  const newChat = page.getByRole('button', { name: '新建对话', exact: true });
  if (await newChat.count()) {
    await newChat.first().click();
    await page.waitForTimeout(800);
  }
  const switcher = page.getByRole('button', { name: '切换模型', exact: true });
  if (await switcher.count() === 1) {
    await switcher.click();
    const expert = page.locator('button:visible,[role="button"]:visible').filter({ hasText: /^专家模式\s*使用工具，处理多步任务(?:\s*\(Hy4\))?$/ });
    if (await expert.count() !== 1) throw new Error('expert_mode_not_uniquely_available');
    await expert.click();
  } else {
    const current = await page.locator('body').innerText();
    if (!/专家模式|Hy4/.test(current)) throw new Error('expert_mode_unconfirmed');
  }
  record.mode_label = 'Hy4/专家模式 selected or visibly present';
  const editor = page.locator('textarea,[contenteditable="true"],[role="textbox"]').filter({ visible: true });
  if (await editor.count() !== 1) throw new Error('message_editor_not_unique');
  await editor.fill(prompt);
  record.submission = 'send_attempting';
  await save();
  await editor.press('Enter');
  record.submission = 'enter_pressed_once';
  record.sent_at = new Date().toISOString();
  await save();

  let lastText = '';
  let stable = 0;
  for (let i = 0; i < 60; i++) {
    await page.waitForTimeout(2000);
    const body = await page.locator('body').innerText();
    const index = body.lastIndexOf(prompt.trim());
    const visibleText = index >= 0 ? body.slice(index + prompt.trim().length).trim() : '';
    if (visibleText && visibleText === lastText) stable++;
    else stable = 0;
    lastText = visibleText;
    if (stable >= 5) break;
  }
  const body = await page.locator('body').innerText();
  const promptIndex = body.lastIndexOf(prompt.trim());
  record.observations.push({
    source: 'visible_page',
    captured_at: new Date().toISOString(),
    prompt_visible: promptIndex >= 0,
    response_text: promptIndex >= 0 ? body.slice(promptIndex + prompt.trim().length).slice(0, 10000) : null,
  });
  const processed = page.locator('.hyc-component-deep-search-agent__think__header').filter({ hasText: '已处理' });
  if (await processed.count() === 1) {
    await processed.click();
    await page.waitForTimeout(500);
    const ran = page.getByText(/已运行\d+次命令/, { exact: true });
    if (await ran.count() === 1) {
      const label = await ran.innerText();
      await ran.click();
      await page.waitForTimeout(500);
      record.observations.push({ source: 'visible_product_timeline', reported_command_count: label, text: await page.locator('.hyc-component-deep-search-agent').innerText().catch(() => null) });
    }
  }
  await page.screenshot({ path: path.join(root, 'ui-evidence', 'after-response.png'), fullPage: true });
  record.screenshot = 'ui-evidence/after-response.png';
  record.finished_at = new Date().toISOString();
  await save();
} catch (error) {
  record.error = String(error?.message ?? error);
  record.finished_at = new Date().toISOString();
  await save();
} finally {
  if (context) await context.close().catch(() => {});
}
console.log(JSON.stringify(record, null, 2));
