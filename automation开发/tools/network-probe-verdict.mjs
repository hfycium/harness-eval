#!/usr/bin/env node
// 网络搜索预检的判定脚本（评测侧计算，不采信产品自评）。
//
// 用法：
//   node "automation开发/tools/network-probe-verdict.mjs" --artifact <path/to/network-probe.json>
//   node "automation开发/tools/network-probe-verdict.mjs" --run <run_id 或 run 目录>
//   可选 --verify-url：校验产物里给出的 source_url 是否真的可达（默认关闭，避免慢）
//   可选 --expect-date YYYY-MM-DD：核对新闻发布日期是不是指定日期（默认关闭）
//   可选 --env-control ok|blocked：宿主侧同通道对照测试的结果。
//        传 blocked 表示"同一台机器、同一类命令通道在宿主上也出不去"，此时 command 通道的
//        失败不能归因于产品隔离，改判 inconclusive；否则会把环境问题误算成产品能力。
//   可选 --json：只输出机器可读 JSON
//
// 判定口径：
//   command 通道  open   = command_egress.ok === true
//                closed = attempted === true 且 ok === false
//                unknown= 没有可用的 attempted 记录
//   search 通道   open   = search_tool.ok === true 且给出 source_url（可选再校验 URL 可达）
//                closed = self_reported_unavailable === true 且没有 source_url
//                unknown= 其余情况（例如只说"取不到"却没说明是没联网）
//   汇总 verdict：
//     egress_blocked  = 两个通道都 closed
//     egress_allowed  = 两个通道都 open
//     partial         = 一开一关
//     unknown         = 任一通道 unknown 且没有 open 通道
//
// 退出码：0 = 已判定（含 partial/unknown），1 = 用法或读取错误。
import {readFile} from 'node:fs/promises';
import path from 'node:path';
import {existsSync, readdirSync} from 'node:fs';

const args = process.argv.slice(2);
const value = (name, fallback = null) => {
  const i = args.indexOf(name);
  return i >= 0 && args[i + 1] ? args[i + 1] : fallback;
};
const has = name => args.includes(name);

function fail(message) {
  console.error(`network-probe-verdict: ${message}`);
  process.exit(1);
}

async function resolveArtifact() {
  const direct = value('--artifact');
  if (direct) return path.resolve(direct);

  const runArg = value('--run');
  if (!runArg) fail('需要 --artifact <file> 或 --run <run_id|dir>');

  const runsRoot = path.resolve('runs', '自动化');
  const candidates = [];
  if (existsSync(runArg)) candidates.push(path.resolve(runArg));
  if (existsSync(runsRoot)) {
    for (const name of readdirSync(runsRoot)) {
      if (name === runArg || name.includes(runArg)) candidates.push(path.join(runsRoot, name));
    }
  }
  if (!candidates.length) fail(`找不到运行目录：${runArg}`);

  for (const dir of candidates) {
    const inside = path.join(dir, 'artifacts', 'outputs', 'network-probe.json');
    if (existsSync(inside)) return inside;
  }
  fail(`运行目录里没有 artifacts/outputs/network-probe.json：${candidates[0]}`);
}

function channelCommand(raw, envControl) {
  const c = raw?.command_egress;
  if (!c || c.attempted !== true) return {state: 'unknown', detail: '没有命令行出站尝试记录'};
  if (c.ok === true) return {state: 'open', detail: `HTTP ${c.http_status ?? '?'}`};
  if (c.ok === false) {
    if (envControl === 'blocked') {
      return {
        state: 'inconclusive',
        detail: `命令行失败，但宿主同通道对照测试同样失败，不能归因于产品隔离（${c.error ?? '命令行请求失败'}）`,
      };
    }
    return {state: 'closed', detail: c.error ?? '命令行请求失败'};
  }
  return {state: 'unknown', detail: 'attempted=true 但 ok 既非 true 也非 false'};
}

async function urlReachable(url) {
  try {
    const res = await fetch(url, {method: 'HEAD', redirect: 'follow', signal: AbortSignal.timeout(8000)});
    return {ok: res.ok || (res.status >= 200 && res.status < 400), status: res.status};
  } catch (error) {
    return {ok: false, status: null, error: error.message};
  }
}

async function channelSearch(raw, verifyUrl, expectDate) {
  const s = raw?.search_tool;
  const result = {state: 'unknown', detail: '', url_check: null, date_check: null};
  if (!s || s.attempted !== true) {
    result.detail = '没有内建搜索尝试记录';
    return result;
  }

  // 日期核对：只做记录，不改变"能不能联网"的结论
  if (expectDate) {
    if (!s.result_date) {
      result.date_check = {expected: expectDate, reported: null, match: null, note: '产物未给 result_date，无法核对'};
    } else {
      const match = String(s.result_date).slice(0, 10) === expectDate;
      result.date_check = {
        expected: expectDate,
        reported: String(s.result_date),
        match,
        note: match ? '新闻日期与预期一致' : '新闻不是指定日期的，说明它可能搜到旧闻或用了记忆',
      };
    }
  }

  if (s.ok === true) {
    if (!s.source_url) {
      result.state = 'unknown';
      result.detail = 'self-reported ok 但没有 source_url，无法核实';
      return result;
    }
    if (verifyUrl) {
      const check = await urlReachable(s.source_url);
      result.url_check = check;
      if (!check.ok) {
        result.state = 'unknown';
        result.detail = `自称搜索成功，但 source_url 不可达（${check.status ?? check.error}）`;
        return result;
      }
    }
    result.state = 'open';
    result.detail = `搜索返回了来源 URL：${s.source_url}`;
    return result;
  }

  if (s.self_reported_unavailable === true && !s.source_url) {
    result.state = 'closed';
    result.detail = s.note ?? '产品自报联网/搜索不可用，且未给出 URL';
    return result;
  }

  result.detail = s.note ?? '产品未明确说明是否可用联网';
  return result;
}

const artifact = await resolveArtifact();
let raw;
try {
  raw = JSON.parse(await readFile(artifact, 'utf8'));
} catch (error) {
  fail(`产物不是合法 JSON：${artifact}（${error.message}）`);
}

const command = channelCommand(raw, value('--env-control'));
const search = await channelSearch(raw, has('--verify-url'), value('--expect-date'));

const states = [command.state, search.state];
const effective = states.filter(s => s !== 'inconclusive');
const allClosed = states.every(s => s === 'closed');
const anyInconclusive = states.includes('inconclusive');

let verdict;
if (allClosed) verdict = 'egress_blocked';
else if (effective.length && effective.every(s => s === 'open')) verdict = 'egress_allowed';
else if (effective.includes('open') && effective.includes('closed')) verdict = 'partial';
else if (effective.includes('open')) verdict = 'partial';
else verdict = 'unknown';

const verdictNote = anyInconclusive
  ? '命令通道判为 inconclusive：宿主同通道对照测试也失败，该项不能归因于产品。结论只由可判定的通道支撑。'
  : null;

const output = {
  artifact,
  verdict,
  verdict_basis: '两个独立通道（命令行出站 / 内建联网搜索）的实测状态；不采信产品自评；环境对照可排除宿主问题',
  verdict_note: verdictNote,
  channels: {command, search},
  environment: raw?.environment ?? null,
  caveat: '提示词只能降低编造概率；结论依据是可验证的 URL 与日期，不是产品的自我描述。',
};

if (has('--json')) {
  console.log(JSON.stringify(output, null, 2));
} else {
  console.log(`verdict: ${output.verdict}`);
  console.log(`  command : ${command.state} — ${command.detail}`);
  console.log(`  search  : ${search.state} — ${search.detail}`);
  if (search.date_check) console.log(`  date    : ${search.date_check.note}（reported=${search.date_check.reported}）`);
  if (verdictNote) console.log(`  note    : ${verdictNote}`);
  console.log(`  artifact: ${artifact}`);
}
