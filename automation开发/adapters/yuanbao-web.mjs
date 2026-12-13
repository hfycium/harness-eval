import { HarnessAdapter } from './base.mjs';
import { createRequire } from 'node:module';
import { mkdir, realpath, writeFile } from 'node:fs/promises';
import path from 'node:path';
import readline from 'node:readline/promises';
import { fileURLToPath } from 'node:url';

const requireProbe = createRequire(new URL('../tools/yuanbao-playwright-probe/package.json', import.meta.url));
const profileEnv = 'YUANBAO_PROBE_PROFILE';

// Reviewed frozen case, prompt and input bytes; changing any one requires a new review.
const reviewedCases = Object.freeze([Object.freeze({
  revision: 'yuanbao-reviewed-cases-1', capability: 'text_file_roundtrip',
  caseSha256: '18f7ad75963f96cad3d71bdfaa2285d5aca39878a2ac92ce4b33c6d2f4d5d71d',
  promptSha256: 'a0a4e9c8002d1d65c0c1394afb1d19fd926f0ec7d59ef295daea287b76eb9248',
  inputSha256: 'b5754cd6e6cfa0850f0a306eed66c63179af8a7657b53d7c4211c59b202c631a',
}), Object.freeze({
  revision: 'yuanbao-reviewed-cases-2', capability: 'xlsx_file_roundtrip',
  caseSha256: '63b58dc3069db25870dd16ee12aed7b56fb9cd97f8a2dfe436126e214ff186f3',
  promptSha256: '32369103a798c0a7a9ae5e09097cc4d7b30a54c1de80da7ccd0b35e2c9213cf6',
  inputSha256: '209d1a6de8c8d2cbf31bc4075c9b2c2299817d3fedf748727249c01ac2730495',
}), Object.freeze({
  revision: 'yuanbao-reviewed-cases-3', capability: 'xlsx_file_edit',
  caseSha256: '80a0755670e4bb6fd73a926a65d8c933055f12e696efca619134923f084b1e7b',
  promptSha256: '71e0d4818b4ec09fbd7f80fd412f6a24242a9f873e8c05237ffbc1d61bf53e2e',
  inputSha256: '209d1a6de8c8d2cbf31bc4075c9b2c2299817d3fedf748727249c01ac2730495',
}), Object.freeze({
  revision: 'yuanbao-reviewed-cases-4', capability: 'xlsx_file_edit',
  caseSha256: '8688dd59c7cb94f91280e4e77d61ab9a3e278b58c60c13b3fe9ec352483c4c8b',
  promptSha256: '1b4215a1dfa0427280918db82ac33cbfb9db9642a88a0307b971719e69fa68f9',
  inputSha256: '209d1a6de8c8d2cbf31bc4075c9b2c2299817d3fedf748727249c01ac2730495',
}), Object.freeze({
  revision: 'yuanbao-reviewed-cases-5', capability: 'text_multi_file_output',
  caseSha256: 'a79a853b91462913e1e7a4754699c0c80c591b247644701b218e45dc08947cd0',
  promptSha256: '542ed97abf4d0f2381d02912fedabacb9294527de5071e605b95193d1b15a602',
  inputSha256: 'dd2391a0df10735ed2133037e411c87173592dea57e49e40154e0f5a72f6b3d2',
}), Object.freeze({
  revision: 'yuanbao-reviewed-cases-6', capability: 'text_multi_file_output',
  caseSha256: '6a3d5d51f2c94821eeedbca324b7410239dc100822b232ddc7a288f6335f40ee',
  promptSha256: 'c23ea8719ce9fdb56c8724261cddd332a7c1e28e9daa482070ece98bc0f200ef',
  inputSha256: '32bc90ef120bdecb5357e1204c76167b8ceb1a2e1556caf63c4a4dff415a20c2',
}), Object.freeze({
  revision: 'yuanbao-reviewed-cases-7', capability: 'xlsx_file_edit',
  caseSha256: '308e654ec3d3bc46a05303d80759957a1b2c6893e210d62b784c239e227492fa',
  promptSha256: 'fbc2893e4bae8cc445e49a17c6d372713879306b19671ec4be15a26776ecc486',
  inputSha256: 'f25a41346ad149e61e8ac2956883b963b523e6c9c3debc3108c3264293b49faa',
}), Object.freeze({
  revision: 'yuanbao-reviewed-cases-7', capability: 'xlsx_file_edit',
  caseSha256: '21b81f189aa16af3e1888ed9a4c53ffe00d673fe03a21e64cae2c70b21b4bb33',
  promptSha256: 'b36bb9f106c663ac208d483f7f635ed3ea6a89ca0a76ae919937dbdd84412c73',
  inputSha256: 'c26bcc6e423a3d9874c09b3349d2df8d3dda405fdd6dec6aedef266c7a3b441f',
}), Object.freeze({
  revision: 'yuanbao-reviewed-cases-7', capability: 'xlsx_file_edit',
  caseSha256: '0733f4863b58dde8fe2f186f01271b67dbbd4e195827b19d2a45cb0165064e99',
  promptSha256: '952e068a5eb2b394b761013c9deada4a710fff61bbc20e10c0031e3f82882bf6',
  inputSha256: 'f1007c077c829404017d39facc4d2685696d533857036601410133d8f6502465',
}), Object.freeze({
  revision: 'yuanbao-reviewed-cases-7', capability: 'xlsx_file_edit',
  caseSha256: 'cbd83daa66922e68a57031f171987ac1756e2963470f17c80dbcc9a9534f8cf1',
  promptSha256: 'b41249201bda3ea369bf0a50000a96c4bd7c089b00fef8c9846531257565e7b0',
  inputSha256: 'fd9669ed9ccba4a75026cbbeff03b1125d21867528a7acaec8650c9e2d14ebc0',
}), Object.freeze({
  revision: 'yuanbao-reviewed-cases-7', capability: 'xlsx_file_edit',
  caseSha256: '6cb56902a52aaaf44f139f0c62077175f5fdb5f88a74c7a823f17c15d9bd6711',
  promptSha256: 'e01a527c2bdb467b54af7b66221571bb8d4082b2d89694bbe97a47c023938a91',
  inputSha256: '02aae06a05fc26e6c08fbf367b78b1cca244d1bc3df3f15f32a8695e0a90db43',
}), Object.freeze({
  revision: 'yuanbao-reviewed-cases-7', capability: 'xlsx_file_edit',
  caseSha256: '8e368cac737be3886a82dd04b478f18bacdce47feac94de70dafd72f4804eb8b',
  promptSha256: 'f8bf9ad1db967da625098cdbfe6693845887bc15a9fcf87674611dea1ce6ac20',
  inputSha256: '2c781912b16d45488a7cd4647bb43bc641633d3581c63989a64d80b2d0202645',
}), Object.freeze({
  revision: 'yuanbao-reviewed-cases-8', capability: 'xlsx_file_edit',
  caseSha256: '648e465cffe6b271a5828b9801090d5cfe1c9e640fe8aeae7079bc1423c81479',
  promptSha256: '56cbf7e12dc07ca54f50e4d3f88104955a5b47e7c5584803a5ed305b7fa011e3',
  inputSha256: 'be71871d79156a2106b085cf29a20e08ee39bf305c82022003f9533d33ffc043',
 }), Object.freeze({
   revision: 'yuanbao-reviewed-cases-9', capability: 'xlsx_file_edit',
   caseSha256: '25ce79f712c3ed0a03e534f0d557251668593e908621a1c43d142825bc975660',
   promptSha256: '0ef521c6860cb08ebe3a37be57111b81dcc4d0741673d1aa9104e350fa03f2bc',
   inputSha256: '0ea386d79f13d65b7e89b457fe3c434dc505a696f45045a0019ab02335a42db7',
 }), Object.freeze({
   revision: 'yuanbao-reviewed-cases-9', capability: 'xlsx_file_edit',
   caseSha256: 'f91435105c43089d69674ff566c468718a48aa4872f8aacbcca1568e927ce37d',
   promptSha256: 'b39cfb8d76e4abb7b3e89f350a1c229952e8ceca3c09acafab0cc8e5861a8338',
   inputSha256: '39ace21d3940dca926f3a434c8e65c50c4464e984429d9a418ad6bb5941a0c6b',
 }), Object.freeze({
   revision: 'yuanbao-reviewed-cases-9', capability: 'xlsx_file_edit',
   caseSha256: 'bb3e80dfab4ad98fb1f98233b4f6eb1e6e86044643e06c7fcabe1441a7380f34',
   promptSha256: '675fb9e0b59686ac4d0af88ab85d86350cee4d6f68bcf57fef0affb795e60ff7',
   inputSha256: 'dd24b71327e1758cd36dc16bdca0789c0dc88b2173bf1b852ec42381bcf2d2cf',
 })]);

export function yuanbaoCapabilityAdmission(evidence) {
  const reviewed = reviewedCases.find(item => item.caseSha256 === evidence?.caseSha256 && item.promptSha256 === evidence?.promptSha256 && item.inputSha256 === evidence?.inputSha256);
  return reviewed ? { status: 'ready', capability: reviewed.capability, mapping_revision: reviewed.revision } : { status: 'not_admitted', capability: 'unknown', mapping_revision: 'yuanbao-reviewed-cases-6' };
}

export function yuanbaoArtifactFormat(expectedArtifacts, capability) {
  if (!Array.isArray(expectedArtifacts) || !expectedArtifacts.length || expectedArtifacts.some(item => typeof item !== 'string')) return null;
  const normalized = expectedArtifacts.map(item => item.replaceAll('\\', '/'));
  if (normalized.some(item => !item || item.startsWith('/') || /^[A-Za-z]:/.test(item) || item.split('/').some(segment => !segment || segment === '.' || segment === '..'))) return null;
  if (new Set(normalized.map(item => item.toLowerCase())).size !== normalized.length) return null;
  const extensions = new Set(normalized.map(item => path.extname(item).toLowerCase()));
  if (extensions.size !== 1) return null;
  const extension = [...extensions][0];
  if (capability === 'text_file_roundtrip') return normalized.length === 1 && extension === '.txt' ? 'txt' : null;
  if (capability === 'text_multi_file_output') return normalized.length >= 2 && extension === '.txt' ? 'txt' : null;
  if (['xlsx_file_roundtrip', 'xlsx_file_edit'].includes(capability)) return normalized.length === 1 && extension === '.xlsx' ? 'xlsx' : null;
  return null;
}

export function yuanbaoDownloadMode(localDownloadCount, formatMenuCount) {
  if (localDownloadCount === 1 && formatMenuCount === 0) return 'workspace_menu';
  if (localDownloadCount === 0 && formatMenuCount === 1) return 'format_menu';
  return null;
}

export function normalizeYuanbaoObservations(observations) {
  if (!Array.isArray(observations)) throw new TypeError('Yuanbao observations must be an array.');
  return observations.map(({ source, event, status, timestamp }) => ({
    source, event, status, ...(timestamp === undefined ? {} : { timestamp }),
  }));
}

export class YuanbaoWebAdapter extends HarnessAdapter {
  constructor() { super('yuanbao-web'); }
  snapshotConfig(config) {
    return { entry_id: config.entry_id, execution_method: 'playwright_web_assisted', browser: 'msedge', profile_configured: Boolean(process.env[profileEnv]), requested_model_label: config.model_label ?? 'Hy4', requested_mode_label: config.mode_label ?? '专家模式', effective_model: null, mode_selection: 'explicit_model_menu_click', popup_dismissal: 'visible_modal_close_controls_only', native_command_tool: 'not_integrated', runner_workspace_command_access: 'unverified', experimental_auto_checks: config.experimental_auto_checks === true, internal_trace: 'unknown' };
  }
  permissionDescription() { return { requested_workspace: 'isolated_run_workspace', runtime_scope_confirmation: 'unknown' }; }
  preflight(config, { interactive, timeoutSeconds, task, taskEvidence }) {
    const missing = [];
    const admission = yuanbaoCapabilityAdmission(taskEvidence);
    if (admission.status !== 'ready') missing.push('task_capability_not_reviewed');
    if (config.entry_id !== 'yuanbao-web-playwright') missing.push('entry_id');
    if ((config.model_label ?? 'Hy4') !== 'Hy4') missing.push('unsupported_model_label');
    if ((config.mode_label ?? '专家模式') !== '专家模式') missing.push('unsupported_mode_label');
    if (!interactive) missing.push('interactive_terminal');
    const artifacts = (task?.expected_artifacts ?? []).filter(item => typeof item === 'string' || item?.required !== false).map(item => typeof item === 'string' ? item : item.path);
    if (!yuanbaoArtifactFormat(artifacts, admission.capability)) missing.push('task_artifact_contract_unsupported');
    const commandTask = /(?:^|[\\/])[^\\/]+\.cmd$/i.test(task?.input_destination ?? '') || /^E8-/i.test(task?.dataset_task_id ?? '');
    if (commandTask) missing.push('native_command_tool_unavailable');
    if (commandTask) missing.push('runner_workspace_command_access_unverified');
    const profile = process.env[profileEnv];
    if (!profile || !path.isAbsolute(profile)) missing.push('profile_path');
    else {
      const repository = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
      const rel = path.relative(repository, path.resolve(profile));
      if (!rel || (!rel.startsWith('..' + path.sep) && rel !== '..' && !path.isAbsolute(rel))) missing.push('profile_outside_repository');
    }
    if (!Number.isInteger(timeoutSeconds) || timeoutSeconds < 1) missing.push('timeout_seconds');
    try { requireProbe.resolve('playwright'); } catch { missing.push('playwright_dependency'); }
    const details = {
      task_capability_not_reviewed: { reason: 'not_reviewed', detail: '当前 case、prompt 与输入哈希没有匹配的元宝能力审查映射。' },
      entry_id: { reason: 'unsupported', detail: '请求的入口不是 yuanbao-web-playwright。' },
      unsupported_model_label: { reason: 'unsupported', detail: '适配器仅支持配置标签 Hy4。' },
      unsupported_mode_label: { reason: 'unsupported', detail: '适配器仅支持配置标签专家模式。' },
      interactive_terminal: { reason: 'not_configured', detail: '本运行没有交互终端，无法完成人工检查点。' },
      task_artifact_contract_unsupported: { reason: 'unsupported', detail: '产物格式或数量不在当前元宝适配器支持范围内。' },
      native_command_tool_unavailable: { reason: 'not_integrated', detail: '元宝网页适配器尚未集成可审计的原生命令工具。' },
      runner_workspace_command_access_unverified: { reason: 'unknown', detail: '没有证据证明元宝执行环境可访问本次 Runner 隔离 workspace。' },
      profile_path: { reason: 'not_configured', detail: '未配置仓库外的专用浏览器 Profile 路径。' },
      profile_outside_repository: { reason: 'unsupported', detail: '浏览器 Profile 必须位于仓库外，避免将登录状态写入仓库。' },
      timeout_seconds: { reason: 'unsupported', detail: '运行超时必须是正整数秒数。' },
      playwright_dependency: { reason: 'not_configured', detail: '未能从元宝 Playwright 探针包解析 Playwright 依赖。' },
    };
    const blockers = missing.map(field => ({ field, ...(details[field] ?? { reason: 'unknown', detail: '适配器没有提供此阻塞项的详细分类。' }) }));
    const reason = blockers.length ? blockers.map(blocker => blocker.detail).join(' ') : null;
    return missing.length ? { status: 'not_admitted', missing, blockers, reason } : { status: 'ready', missing: [], blockers: [] };
  }
  buildInvocation() { throw new Error('yuanbao-web uses runSession'); }
  async runSession(context) {
    const { chromium } = requireProbe('playwright');
    const observations = [];
    const missing = ['effective_model', 'native_skill_state', 'internal_trace', 'native_tool_call_trace', 'web_desktop_equivalence', 'assistant_role_not_independently_verified'];
    const operatorConfirmations = [];
    const uiSelections = [];
    const popupChecks = [];
    const evidenceRefs = ['yuanbao-web-events.json'];
    let visibleResponseBlocks = [];
    let responseCaptureStatus = 'not_submitted';
    let submitted = false;
    let browser;
    let page;
    const input = readline.createInterface({ input: process.stdin, output: process.stdout });
    const record = (source, event, status, details = {}) => observations.push({ source, event, status, timestamp: new Date().toISOString(), ...details });
    const result = (execution_status, error = null) => ({
      submission_status: submitted ? 'submitted' : 'unconfirmed',
      submission_evidence: { prompt_submitted: submitted, ...(submitted ? { prompt_ref: 'prompt.md' } : {}), inputs: submitted ? [{ path: context.inputRelativePath.replaceAll('\\', '/'), sha256: context.inputSha256 }] : [] },
      execution_status, completion_evidence: { task_success_verified: false },
      observations: normalizeYuanbaoObservations(observations),
      missing, evidence_refs: evidenceRefs, error,
    });
    const checkpoint = async message => {
      const answer = await input.question(`${message}\n输入 y 确认，其他输入停止：`, { signal: context.signal });
      if (answer.trim().toLowerCase() !== 'y') throw new Error('operator_stopped');
    };
    const abort = () => { input.close(); if (browser) browser.close().catch(() => {}); };
    const dismissModalPopups = async phase => {
      const dialogs = page.locator('[role="dialog"]:visible,[aria-modal="true"]:visible,[class*="modal"]:visible,[class*="dialog"]:visible,[class*="popup"]:visible');
      const dialogCount = Math.min(await dialogs.count(), 8);
      let dismissed = 0;
      for (let index = 0; index < dialogCount && dismissed < 3; index++) {
        const dialog = dialogs.nth(index);
        const dialogBox = await dialog.boundingBox().catch(() => null);
        if (!dialogBox) continue;
        const controls = dialog.locator('button:visible,[role="button"]:visible');
        const count = Math.min(await controls.count(), 30);
        for (let controlIndex = 0; controlIndex < count; controlIndex++) {
          const control = controls.nth(controlIndex);
          const descriptor = await control.evaluate(element => ({
            label: (element.getAttribute('aria-label') || '').trim(),
            title: (element.getAttribute('title') || '').trim(),
            text: (element.innerText || element.textContent || '').trim(),
            className: typeof element.className === 'string' ? element.className : '',
            box: (() => { const rect = element.getBoundingClientRect(); return { x: rect.x, y: rect.y, width: rect.width, height: rect.height }; })(),
          })).catch(() => null);
          if (!descriptor) continue;
          const namedClose = /^(close|关闭|关闭弹窗|关闭窗口)$/i.test(descriptor.label)
            || /^(close|关闭|关闭弹窗|关闭窗口)$/i.test(descriptor.title)
            || /(?:^|[-_\s])(close|dismiss)(?:$|[-_\s])/i.test(descriptor.className);
          const glyph = /^(×|✕|✖|x)$/i.test(descriptor.text);
          const atTopRight = descriptor.box.x + descriptor.box.width / 2 >= dialogBox.x + dialogBox.width * 0.65
            && descriptor.box.y + descriptor.box.height / 2 <= dialogBox.y + dialogBox.height * 0.35;
          if (!namedClose && !(glyph && atTopRight)) continue;
          try {
            await control.click({ timeout: 2000 });
            dismissed++;
            break;
          } catch {
            // A stale or intercepted close control is not permission to click elsewhere.
          }
        }
      }
      if (dialogCount) record('adapter_session', 'popup_check_' + phase, dismissed ? 'dismissed' : 'visible_unresolved');
      return { phase, visible_modal_count: dialogCount, dismissed_count: dismissed };
    };
    context.signal.addEventListener('abort', abort, { once: true });
    try {
      const artifactPaths = context.expectedArtifacts;
      const extensions = new Set(Array.isArray(artifactPaths) ? artifactPaths.filter(item => typeof item === 'string').map(item => path.extname(item).toLowerCase()) : []);
      const format = extensions.size === 1 && extensions.has('.txt') ? 'txt' : extensions.size === 1 && extensions.has('.xlsx') && artifactPaths.length === 1 ? 'xlsx' : null;
      if (!format) throw new Error('task_artifact_contract_unsupported');
      browser = await chromium.launchPersistentContext(process.env[profileEnv], { channel: 'msedge', headless: false, acceptDownloads: true });
      page = browser.pages()[0] ?? await browser.newPage();
      await page.goto('https://yuanbao.tencent.com/', { waitUntil: 'domcontentloaded', timeout: 60000 });
      popupChecks.push(await dismissModalPopups('initial_load'));
      const modelLabel = context.config.model_label ?? 'Hy4';
      const modeLabel = context.config.mode_label ?? '专家模式';
      if (context.operatorLoginConfirmed) {
        operatorConfirmations.push({ item: 'login_and_new_chat', status: 'operator_confirmed', source: 'explicit_cli_flag' });
      } else {
        await checkpoint('请登录元宝并新建空对话。接下来适配器会打开“切换模型”菜单，选择 ' + modelLabel + ' 的 ' + modeLabel + '；如果菜单无法识别会停止，不会发送任务。');
        operatorConfirmations.push({ item: 'login_and_new_chat', status: 'operator_confirmed', source: 'interactive_prompt' });
      }
      const priorConversationMessages = page.locator('.hyc-content-text,.ybc-p').filter({ visible: true });
      const priorMessageCount = await priorConversationMessages.count();
      const newChat = page.getByRole('button', { name: '新建对话', exact: true }).filter({ visible: true });
      if (await newChat.count() !== 1) throw new Error('new_chat_control_unavailable');
      await newChat.click({ timeout: 5000 });
      if (priorMessageCount) {
        await page.waitForFunction(() => ![...document.querySelectorAll('.hyc-content-text,.ybc-p')].some(element => {
          const rect = element.getBoundingClientRect(); const style = getComputedStyle(element);
          return rect.width > 0 && rect.height > 0 && style.visibility !== 'hidden' && style.display !== 'none';
        }), null, { timeout: 10000 });
      } else await page.waitForTimeout(500);
      record('adapter_session', 'new_chat_ready', 'active_conversation_empty', { prior_visible_message_count: priorMessageCount });
      const switcher = page.getByRole('button', { name: '切换模型', exact: true });
      if (await switcher.count() !== 1) throw new Error('model_switcher_ambiguous');
      await switcher.click({ timeout: 5000 });
      await page.waitForTimeout(800);
      const modelEntry = page.locator('[role="menuitem"][aria-label="选择模型"]:visible');
      if (await modelEntry.count() !== 1) throw new Error('model_list_entry_ambiguous');
      await modelEntry.click({ timeout: 5000 });
      await page.waitForTimeout(500);
      const hy4Option = page.locator('[role="menuitemradio"]:visible').filter({ hasText: /^Hy4\s*新升级\s*兼顾日常与复杂任务$/ });
      if (await hy4Option.count() !== 1) throw new Error('hy4_model_option_ambiguous');
      if (await hy4Option.getAttribute('aria-checked') !== 'true') {
        try { await hy4Option.click({ timeout: 5000 }); } catch { /* UI may rerender after accepting the selection. */ }
        await page.waitForTimeout(500);
      }
      if (await hy4Option.getAttribute('aria-checked').catch(() => null) !== 'true') {
        await page.keyboard.press('Escape');
        await switcher.click({ timeout: 5000 });
        await page.waitForTimeout(500);
        const modelEntryRetry = page.locator('[role="menuitem"][aria-label="选择模型"]:visible');
        if (await modelEntryRetry.count() !== 1) throw new Error('hy4_model_selection_unconfirmed');
        await modelEntryRetry.click({ timeout: 5000 });
        await page.waitForTimeout(500);
        const hy4Retry = page.locator('[role="menuitemradio"]:visible').filter({ hasText: /^Hy4\s*新升级\s*兼顾日常与复杂任务$/ });
        if (await hy4Retry.count() !== 1 || await hy4Retry.getAttribute('aria-checked') !== 'true') throw new Error('hy4_model_selection_unconfirmed');
      }
      let expertOption = page.locator('[role="menuitemradio"]:visible').filter({ hasText: /^专家模式\s*使用工具，处理多步任务(?:\s*\(Hy4\))?$/ });
      if (await expertOption.count() !== 1) {
        await page.keyboard.press('Escape');
        await page.waitForTimeout(250);
        expertOption = page.locator('[role="menuitemradio"]:visible').filter({ hasText: /^专家模式\s*使用工具，处理多步任务(?:\s*\(Hy4\))?$/ });
        if (await expertOption.count() !== 1) {
          await switcher.click({ timeout: 5000 });
          await page.waitForTimeout(500);
          expertOption = page.locator('[role="menuitemradio"]:visible').filter({ hasText: /^专家模式\s*使用工具，处理多步任务(?:\s*\(Hy4\))?$/ });
        }
      }
      if (await expertOption.count() !== 1) throw new Error('expert_hy4_option_ambiguous');
      if (await expertOption.getAttribute('aria-checked') !== 'true') {
        try { await expertOption.click({ timeout: 5000 }); } catch { /* UI may rerender after accepting the selection. */ }
        await page.waitForTimeout(500);
      }
      if (await expertOption.getAttribute('aria-checked').catch(() => null) !== 'true') {
        await page.keyboard.press('Escape');
        await switcher.click({ timeout: 5000 });
        await page.waitForTimeout(500);
        const expertRetry = page.locator('[role="menuitemradio"]:visible').filter({ hasText: /^专家模式\s*使用工具，处理多步任务(?:\s*\(Hy4\))?$/ });
        if (await expertRetry.count() !== 1 || await expertRetry.getAttribute('aria-checked') !== 'true') throw new Error('expert_mode_selection_unconfirmed');
      }
      uiSelections.push({ item: 'model_and_mode', model_label: modelLabel, mode_label: modeLabel, model_ui_selected: true, mode_ui_selected: true, status: 'aria_checked_confirmed', effective_model: 'unknown' });
      record('adapter_session', 'model_mode_selection', 'aria_checked_confirmed');
      await page.keyboard.press('Escape');
      popupChecks.push(await dismissModalPopups('before_attachment'));
      await page.getByRole('button', { name: '添加', exact: true }).click();
      const [chooser] = await Promise.all([page.waitForEvent('filechooser', { timeout: 10000 }), page.getByText('本地文件', { exact: true }).click()]);
      await chooser.setFiles(context.inputPath);
      popupChecks.push(await dismissModalPopups('after_attachment'));
      const inputName = path.basename(context.inputPath);
      const screenshotDir = path.join(context.runDir, 'ui-evidence');
      await mkdir(screenshotDir, { recursive: true });
      await page.screenshot({ path: path.join(screenshotDir, 'after-input-selection.png') });
      evidenceRefs.push('ui-evidence/after-input-selection.png');
      const observeAttachment = expectedName => page.evaluate(({ expectedName }) => {
        const visible = element => { const rect = element.getBoundingClientRect(); const style = getComputedStyle(element); return rect.width > 0 && rect.height > 0 && style.visibility !== 'hidden' && style.display !== 'none'; };
        const normalize = value => String(value || '').normalize('NFKC').replace(/\s+/g, '').toLocaleLowerCase();
        const needle = normalize(expectedName);
        const composerNames = [...document.querySelectorAll('body *')].filter(element => {
          if (!visible(element)) return false;
          const rect = element.getBoundingClientRect();
          const labels = [element.innerText, element.textContent, element.getAttribute('title'), element.getAttribute('aria-label')];
          return rect.top >= window.innerHeight * 0.5 && labels.some(value => normalize(value).includes(needle));
        });
        const bodyText = document.body.innerText || '';
        const failed = /上传失败|上传出错|文件上传失败/.test(bodyText);
        const uploadPercent = /上传中[^0-9]{0,20}(\d{1,3})\s*%/.exec(bodyText)?.[1];
        const uploading = /上传中/.test(bodyText) && (uploadPercent === undefined || Number(uploadPercent) < 100);
        return { status: failed ? 'failed' : composerNames.length && !uploading ? 'ready' : 'pending', filename_candidate_count: composerNames.length, uploading };
      }, { expectedName: inputName.replace(/\.[^.]+$/, '') });
      let attachmentState;
      try {
        await page.waitForFunction(({ expectedName }) => {
          const normalize = value => String(value || '').normalize('NFKC').replace(/\s+/g, '').toLocaleLowerCase();
          const needle = normalize(expectedName);
          const visible = element => { const rect = element.getBoundingClientRect(); const style = getComputedStyle(element); return rect.width > 0 && rect.height > 0 && style.visibility !== 'hidden' && style.display !== 'none'; };
          const candidates = [...document.querySelectorAll('body *')].filter(element => {
            if (!visible(element)) return false;
            const rect = element.getBoundingClientRect();
            return rect.top >= window.innerHeight * 0.5
              && [element.innerText, element.textContent, element.getAttribute('title'), element.getAttribute('aria-label')].some(value => normalize(value).includes(needle));
          });
          const text = document.body.innerText || '';
          const failed = /上传失败|上传出错|文件上传失败/.test(text);
          const uploadPercent = /上传中[^0-9]{0,20}(\d{1,3})\s*%/.exec(text)?.[1];
          const uploading = /上传中/.test(text) && (uploadPercent === undefined || Number(uploadPercent) < 100);
          return failed || (candidates.length > 0 && !uploading);
        }, { expectedName: inputName.replace(/\.[^.]+$/, '') }, { timeout: 120000 });
        attachmentState = await observeAttachment(inputName.replace(/\.[^.]+$/, ''));
      } catch {
        attachmentState = await observeAttachment(inputName.replace(/\.[^.]+$/, ''));
        const pendingScreenshot = path.join(screenshotDir, 'attachment-not-ready.png');
        await page.screenshot({ path: pendingScreenshot });
        evidenceRefs.push('ui-evidence/attachment-not-ready.png');
        record('adapter_session', 'attachment_ready', attachmentState.status, attachmentState);
        throw new Error('attachment_upload_not_completed');
      }
      if (attachmentState.status !== 'ready') {
        const pendingScreenshot = path.join(screenshotDir, 'attachment-not-ready.png');
        await page.screenshot({ path: pendingScreenshot });
        evidenceRefs.push('ui-evidence/attachment-not-ready.png');
        record('adapter_session', 'attachment_ready', attachmentState.status, attachmentState);
        throw new Error('attachment_upload_not_completed');
      }
      record('adapter_session', 'attachment_ready', 'upload_complete_signal_observed', attachmentState);
      const editor = page.locator('textarea,[contenteditable="true"],[role="textbox"]').filter({ visible: true });
      if (await editor.count() !== 1) throw new Error('editor_ambiguous');
      const visibleMessageSelector = '.hyc-content-text,.ybc-p';
      const baselineMessageTexts = (await page.locator(visibleMessageSelector).filter({ visible: true }).allTextContents()).map(text => text.trim()).filter(Boolean);
      const baselineXlsxTitles = new Set(await page.locator('span[class*="file-card_title"][title$=".xlsx" i]:visible').evaluateAll(elements => elements.map(element => element.getAttribute('title')).filter(Boolean)));
      const baselineTxtTitles = new Set(await page.locator('span[class*="file-card_title"][title$=".txt" i]:visible').evaluateAll(elements => elements.map(element => element.getAttribute('title')).filter(Boolean)));
      const baselinePromptCount = baselineMessageTexts.filter(text => text === context.prompt.trim()).length;
      await editor.fill(context.prompt);
      await editor.press('Enter');
      popupChecks.push(await dismissModalPopups('after_prompt_submission'));
      let promptObserved = false;
      if (context.config.experimental_auto_checks === true) {
        try {
          await page.waitForFunction(({ expected, previousCount }) => [...document.querySelectorAll('.hyc-content-text,.ybc-p')].filter(e => {
            const rect = e.getBoundingClientRect();
            return rect.width > 0 && rect.height > 0 && (e.innerText || '').trim() === expected;
          }).length > previousCount, { expected: context.prompt.trim(), previousCount: baselinePromptCount }, { timeout: 10000 });
          promptObserved = true;
          record('adapter_session', 'prompt_visible', 'observed');
        } catch { record('adapter_session', 'prompt_visible', 'unconfirmed'); }
      }
      if (!promptObserved) {
        await checkpoint('请确认提示词已经发送；如状态不清楚请输入 n，勿重复提交。');
        record('operator_report', 'prompt_submitted', 'confirmed');
      }
      submitted = true;
      let candidateReady = false;
      if (format === 'txt' && context.config.experimental_auto_checks === true) {
        const expectedNames = artifactPaths.map(item => path.basename(item));
        let previous = '';
        let stableSince = 0;
        const deadline = Date.now() + Math.min(120000, context.timeoutSeconds * 1000);
        while (!context.signal.aborted && Date.now() < deadline) {
          const snapshot = await page.evaluate(() => {
            const visible = e => { const r = e.getBoundingClientRect(); const s = getComputedStyle(e); return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.display !== 'none'; };
            const titles = [...document.querySelectorAll('span[class*="file-card_title"][title$=".txt" i]')].filter(visible).map(element => element.getAttribute('title')).filter(Boolean);
            const send = [...document.querySelectorAll('body *')].filter(visible).some(e => e.getAttribute('aria-label') === '发送' || e.getAttribute('title') === '发送' || [...e.childNodes].some(n => n.nodeType === Node.TEXT_NODE && n.textContent.trim() === '发送'));
            const blocks = [...document.querySelectorAll('.hyc-content-text,.ybc-p')].filter(visible);
            return { titles, send, chars: blocks.reduce((n, e) => n + (e.innerText || '').length, 0), blocks: blocks.length };
          });
          const signature = JSON.stringify(snapshot);
          if (signature !== previous) { previous = signature; stableSince = Date.now(); }
          const observed = expectedNames.every(name => snapshot.titles.filter(title => title === name && !baselineTxtTitles.has(title)).length === 1);
          if (observed && snapshot.send && Date.now() - stableSince >= 5000) { candidateReady = true; break; }
          await page.waitForTimeout(1000);
        }
        record('adapter_session', 'completion_heuristic', candidateReady ? 'all_expected_txt_cards_observed' : 'unconfirmed', { expected_artifact_count: expectedNames.length });
        missing.push('completion_heuristic_not_validated');
      } else if (format === 'xlsx' && context.config.experimental_auto_checks === true) {
        const expectedName = path.basename(context.expectedArtifacts[0]);
        const deadline = Date.now() + context.timeoutSeconds * 1000;
        while (!context.signal.aborted && Date.now() < deadline) {
          const titles = await page.locator('span[class*="file-card_title"][title$=".xlsx" i]:visible').evaluateAll(elements => elements.map(element => element.getAttribute('title')).filter(Boolean));
          if (titles.some(title => !baselineXlsxTitles.has(title))) { candidateReady = true; break; }
          await page.waitForTimeout(1000);
        }
        record('adapter_session', 'completion_heuristic', candidateReady ? 'new_xlsx_card_observed' : 'new_xlsx_card_not_observed', { expected_artifact_name: expectedName });
      }
      if (!candidateReady) {
        if (format === 'xlsx' && context.config.experimental_auto_checks === true) throw new Error('expected_xlsx_artifact_not_observed');
        const expectedNames = artifactPaths.map(item => path.basename(item));
        await checkpoint(`请等待任务完成，并确认对话中本次生成的全部文件卡片已出现：${expectedNames.join('、')}。`);
        record('operator_report', 'completion_and_artifact', 'confirmed');
      }
      visibleResponseBlocks = await page.evaluate(({ expectedPrompt, baselineTexts }) => {
        const visible = element => { const rect = element.getBoundingClientRect(); const style = getComputedStyle(element); return rect.width > 0 && rect.height > 0 && style.visibility !== 'hidden' && style.display !== 'none'; };
        const baseline = new Set(baselineTexts);
        return [...document.querySelectorAll('.hyc-content-text,.ybc-p')].filter(visible).map(element => ({
          selector: element.matches('.ybc-p') ? '.ybc-p' : '.hyc-content-text',
          text: (element.innerText || '').trim(),
        })).filter(block => block.text && block.text !== expectedPrompt && !baseline.has(block.text));
      }, { expectedPrompt: context.prompt.trim(), baselineTexts: baselineMessageTexts });
      responseCaptureStatus = visibleResponseBlocks.length ? 'visible_non_prompt_text_candidates' : 'no_new_non_prompt_text_observed';
      if (!visibleResponseBlocks.length) missing.push('visible_response_text_not_captured');
      record('adapter_session', 'visible_response_capture', responseCaptureStatus);
      popupChecks.push(await dismissModalPopups('before_artifact_export'));
      const evidenceDir = path.join(context.runDir, 'ui-evidence');
      await mkdir(evidenceDir, { recursive: true });
      for (let index = 0; index < artifactPaths.length; index++) {
        const relative = artifactPaths[index];
        const expectedName = path.basename(relative);
        const cards = page.locator(`span[class*="file-card_title"][title$=".${format}" i]:visible`);
        const matching = await cards.evaluateAll((elements, name) => elements.map((element, i) => ({ i, title: element.getAttribute('title') })).filter(item => item.title === name), expectedName);
        if (matching.length !== 1) throw new Error(matching.length ? 'artifact_card_ambiguous' : 'expected_artifact_card_missing');
        const screenshotName = artifactPaths.length === 1 ? 'output-card.png' : `output-card-${index + 1}.png`;
        await page.screenshot({ path: path.join(evidenceDir, screenshotName) });
        evidenceRefs.push(`ui-evidence/${screenshotName}`);
        await cards.nth(matching[0].i).click({ timeout: 10000 });
        record('adapter_session', 'artifact_preview_click', 'completed', { artifact: relative });
        const localDownload = page.locator('[aria-label="下载到本地"]:visible');
        const formatMenu = page.locator('[aria-label="下载"]:visible');
        await page.waitForFunction(() => {
          const visible = element => {
            const rect = element.getBoundingClientRect();
            const style = getComputedStyle(element);
            return rect.width > 0 && rect.height > 0 && style.visibility !== 'hidden' && style.display !== 'none';
          };
          return [...document.querySelectorAll('[aria-label="下载到本地"], [aria-label="下载"]')].some(visible);
        }, null, { timeout: 10000 });
        const downloadMode = yuanbaoDownloadMode(await localDownload.count(), await formatMenu.count());
        if (!downloadMode) throw new Error('download_control_ambiguous');
        let download;
        if (downloadMode === 'workspace_menu') {
          await localDownload.click({ timeout: 10000 });
          const localChoice = page.getByText('下载代码文件到本地电脑', { exact: true });
          await localChoice.waitFor({ state: 'visible', timeout: 10000 });
          if (await localChoice.count() !== 1) throw new Error('local_download_option_ambiguous');
          [download] = await Promise.all([page.waitForEvent('download', { timeout: 30000 }), localChoice.click()]);
        } else {
          await formatMenu.hover();
          const choice = page.locator('.t-dropdown:visible').getByText(format.toUpperCase(), { exact: true });
          if (await choice.count() !== 1) throw new Error('download_format_ambiguous');
          [download] = await Promise.all([page.waitForEvent('download', { timeout: 30000 }), choice.click()]);
        }
        if (download.suggestedFilename() !== expectedName) throw new Error('artifact_filename_mismatch');
        const segments = relative.split(/[\\/]/);
        if (path.isAbsolute(relative) || segments.some(x => !x || x === '.' || x === '..')) throw new Error('invalid_artifact_path');
        const dest = path.resolve(context.workspaceDir, relative);
        const root = await realpath(context.workspaceDir);
        await mkdir(path.dirname(dest), { recursive: true });
        const parent = await realpath(path.dirname(dest));
        if (parent !== root && !parent.startsWith(root + path.sep)) throw new Error('artifact_path_escape');
        await download.saveAs(dest);
        record('adapter_session', 'download', 'completed', { artifact: relative });
        if (index < artifactPaths.length - 1) {
          const close = page.getByRole('button', { name: `关闭 ${expectedName}`, exact: true });
          if (await close.count() !== 1) throw new Error('artifact_preview_close_unavailable');
          await close.click({ timeout: 5000 });
          await page.locator(`span[class*="file-card_title"][title="${expectedName}"]:visible`).waitFor({ state: 'visible', timeout: 10000 });
        }
      }
      return result('completed');
    } catch (error) {
      const profile = process.env[profileEnv];
      const errorMessage = String(error?.message ?? error).replaceAll(profile || '\0', '<browser-profile>');
      record('adapter_session', 'execution', context.signal.aborted ? 'timed_out' : 'requires_action', { error_name: error?.name ?? 'Error', error_message: errorMessage });
      missing.push('remote_task_state_unconfirmed');
      return result(context.signal.aborted ? 'timed_out' : 'requires_action', { code: error.message === 'operator_stopped' ? 'operator_stopped' : 'yuanbao_session_incomplete', phase: 'execute' });
    } finally {
      context.signal.removeEventListener('abort', abort);
      input.close();
      if (browser) await browser.close().catch(() => {});
      await writeFile(path.join(context.runDir, 'yuanbao-web-events.json'), JSON.stringify({ run_id: context.runId, observations, missing, operator_confirmations: operatorConfirmations, ui_selections: uiSelections, popup_checks: popupChecks, response_capture_status: responseCaptureStatus, visible_response_blocks: visibleResponseBlocks }, null, 2) + '\n');
    }
  }
}
