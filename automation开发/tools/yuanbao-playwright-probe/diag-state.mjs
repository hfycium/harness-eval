// 只读诊断：报告元宝页面当前状态（是否登录、有哪些可见按钮）。
// 用法：YUANBAO_PROBE_PROFILE=<profile> node diag-state.mjs
import { chromium } from 'playwright';

const context = await chromium.launchPersistentContext(process.env.YUANBAO_PROBE_PROFILE, {
  headless: false,
  channel: 'msedge',
});
const out = { url: null, title: null, looks_logged_in: null, body_head: null, buttons: [] };
try {
  const page = context.pages()[0] ?? await context.newPage();
  await page.goto('https://yuanbao.tencent.com/', { waitUntil: 'domcontentloaded', timeout: 60000 });
  await page.waitForTimeout(4000);
  out.url = page.url();
  out.title = await page.title();
  const body = await page.locator('body').innerText();
  out.body_head = body.slice(0, 500);
  out.looks_logged_in = !/登录|扫码|微信扫码|手机号登录/.test(body.slice(0, 800));
  out.buttons = (await page.locator('button:visible,[role="button"]:visible,[role="switch"]:visible')
    .allInnerTexts()).map(t => t.replace(/\s+/g, ' ').trim()).filter(Boolean).slice(0, 40);
} catch (error) {
  out.error = String(error.message);
} finally {
  await context.close();
}
console.log(JSON.stringify(out, null, 2));
