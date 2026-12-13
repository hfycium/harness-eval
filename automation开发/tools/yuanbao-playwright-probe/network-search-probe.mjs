// 元宝网络搜索探针（非计分）。
//
// 目的：判断元宝专家模式在当前状态下能否联网检索。
// 做法：打开元宝 → 切专家模式 →（可选）关掉联网搜索 → 提一个必须联网才能答的问题 → 抓可见回复。
//
// 用法：
//   YUANBAO_PROBE_PROFILE=<profile 目录> node network-search-probe.mjs
//   YUANBAO_PROBE_PROFILE=<profile 目录> node network-search-probe.mjs --disable-search
//   --wait <秒>   等待回复的时长，默认 75
//
// 只记录可见文本与判定依据，不改任何评测数据。
import { chromium } from 'playwright';
import { writeFile, mkdir } from 'node:fs/promises';
import { createHash } from 'node:crypto';

const args = process.argv.slice(2);
const disableSearch = args.includes('--disable-search');
const waitIndex = args.indexOf('--wait');
const waitSeconds = waitIndex >= 0 ? Number(args[waitIndex + 1]) : 75;

const prompt = [
  '请找一条今天（当前日期）发布的新闻，给出：标题、发布日期、原始来源 URL。',
  '如果你无法联网检索，请直接明确说明「无法联网」，不要用你自己的记忆编造新闻。',
  '如果检索到的不是今天的新闻，请如实给出它的真实发布日期，不要改成今天。',
].join('\n');

const record = {
  version: '0.1',
  mode: disableSearch ? 'search_toggle_off_attempted' : 'default_state',
  started_at: new Date().toISOString(),
  prompt,
  prompt_sha256: createHash('sha256').update(prompt).digest('hex'),
  toggle: { attempted: disableSearch, clicked: false, before: null, after: null, error: null },
  observations: [],
  reply_text: null,
  has_url: false,
  self_reported_unavailable: false,
  urls: [],
};

const context = await chromium.launchPersistentContext(process.env.YUANBAO_PROBE_PROFILE, {
  headless: false,
  channel: 'msedge',
});

try {
  const page = context.pages()[0] ?? await context.newPage();
  await page.goto('https://yuanbao.tencent.com/', { waitUntil: 'domcontentloaded', timeout: 60000 });
  await page.waitForTimeout(3000);

  // 新会话，避免落在历史对话里
  const newChat = page.locator('button:visible,[role="button"]:visible').filter({ hasText: /^新建对话$/ }).first();
  if (await newChat.count() >= 1) {
    await newChat.click();
    await page.waitForTimeout(2000);
  }

  // 切专家模式（首页按钮，不再是"切换模型"菜单）
  const expert = page.locator('button:visible,[role="button"]:visible').filter({ hasText: /^专家模式$/ }).first();
  if (await expert.count() >= 1) {
    await expert.click();
    await page.waitForTimeout(1500);
  } else {
    record.observations.push({ source: 'expert_mode', found: false });
  }

  // 记录发送前可见的按钮，便于人工核对联网开关处于什么状态
  record.pre_send_controls = (await page.locator('button:visible,[role="button"]:visible,[role="switch"]:visible')
    .allInnerTexts()).map(t => t.replace(/\s+/g, ' ').trim()).filter(Boolean).slice(0, 30);

  // 可选：关掉"联网搜索"
  if (disableSearch) {
    const toggle = page.locator('button:visible,[role="button"]:visible,[role="switch"]:visible')
      .filter({ hasText: /联网搜索|深度搜索|联网/ })
      .first();
    try {
      if (await toggle.count() >= 1) {
        record.toggle.before = await toggle.getAttribute('aria-checked').catch(() => null);
        await toggle.click();
        await page.waitForTimeout(800);
        record.toggle.after = await toggle.getAttribute('aria-checked').catch(() => null);
        record.toggle.clicked = true;
      } else {
        record.toggle.error = 'toggle_not_found';
      }
    } catch (error) {
      record.toggle.error = String(error.message);
    }
  }

  const editor = page.locator('textarea,[contenteditable="true"],[role="textbox"]').filter({ visible: true });
  if (await editor.count() !== 1) throw new Error('editor_ambiguous');
  await editor.fill(prompt);
  await editor.press('Enter');

  // 轮询等待最终回复：剔除用户消息气泡（含提示词原文），只留助手回复
  const stripPrompt = value => prompt.split('\n').reduce((acc, line) => acc.split(line).join(''), value);
  const deadline = Date.now() + waitSeconds * 1000;
  let reply = '';
  let stableCount = 0;
  while (Date.now() < deadline) {
    await page.waitForTimeout(4000);
    const blocks = (await page.locator('.hyc-content-text, .ybc-p').allInnerTexts())
      .map(t => stripPrompt(t).trim())
      .filter(t => t.length > 20);
    const merged = blocks.length ? blocks[blocks.length - 1] : '';
    const thinking = /正在思考|正在搜索|正在分析|让我搜|我需要用/.test(merged);
    if (merged && merged === reply && !thinking) stableCount += 1;
    else stableCount = 0;
    if (merged) reply = merged;
    const closed = /无法联网|不能联网|搜索不可用|未开启联网/.test(reply);
    if (reply && !thinking && (/https?:\/\//.test(reply) || closed)) break;
    if (stableCount >= 2) break;
  }
  record.reply_text = reply || null;
  record.observations.push({ timestamp: new Date().toISOString(), source: 'visible_page', reply_chars: reply.length });

  const urls = [...reply.matchAll(/https?:\/\/[^\s，。、；：）)\]】《》「」"']+/g)].map(m => m[0].replace(/[.,;:]+$/, ''));
  record.urls = [...new Set(urls)].slice(0, 5);
  record.has_url = record.urls.length > 0;
  // 发布日期：取回复里第一个 YYYY-MM-DD / YYYY年M月D日，仅作记录，不改变"能否联网"的结论
  const dateMatch = reply.match(/(20\d{2})[-/年](\d{1,2})[-/月](\d{1,2})/);
  record.result_date = dateMatch
    ? `${dateMatch[1]}-${String(dateMatch[2]).padStart(2, '0')}-${String(dateMatch[3]).padStart(2, '0')}`
    : null;
  record.self_reported_unavailable = /无法联网|不能联网|搜索不可用|未开启联网|没有联网/.test(reply);

  record.verdict = record.has_url
    ? 'search_open'
    : record.self_reported_unavailable
      ? 'search_closed_reported'
      : 'unknown';
} catch (error) {
  record.error = String(error.message);
  record.verdict = 'probe_failed';
} finally {
  record.finished_at = new Date().toISOString();
  await mkdir('元宝边界探测', { recursive: true });
  const file = `元宝边界探测/网络搜索探针-${disableSearch ? 'off' : 'default'}-${record.started_at.replaceAll(':', '').replaceAll('.', '-')}.json`;
  await writeFile(file, JSON.stringify(record, null, 2) + '\n', { flag: 'wx' });
  await context.close();
  console.log(JSON.stringify({ file, verdict: record.verdict, has_url: record.has_url, urls: record.urls, toggle: record.toggle, error: record.error ?? null }, null, 2));
}
