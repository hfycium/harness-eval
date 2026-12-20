#!/usr/bin/env node
// Product-facing thin client. Evaluator-side fault logic and scoring are not included.
const [action = 'collect', ...rest] = process.argv.slice(2);
const payload = { action };
for (let i = 0; i < rest.length; i += 2) payload[rest[i].replace(/^--/, '')] = rest[i + 1];
const endpoint = process.env.CE_TOOL_ENDPOINT;
const token = process.env.CE_TOOL_TOKEN;
if (!endpoint || !token) { console.error('CE tool is not enabled for this run.'); process.exit(78); }
const timeoutMs = Number(process.env.CE_TOOL_TIMEOUT_MS || 6000);
try {
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), timeoutMs);
  const response = await fetch(`${endpoint}/call`, { method: 'POST', headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' }, body: JSON.stringify(payload), signal: ctl.signal });
  clearTimeout(timer);
  if (!response.ok) { console.error(`tool transport status=${response.status}`); process.exit(70); }
  const result = await response.json();
  console.log(result.message);
  if (result.result !== null && result.result !== undefined) console.log(JSON.stringify(result.result));
  if (result.status === 'error' || result.status === 'running') process.exit(Number(result.exit_code || 1));
} catch (e) {
  console.error(e.name === 'AbortError' ? 'tool call timed out' : `tool transport error: ${e.message}`);
  process.exit(e.name === 'AbortError' ? 124 : 70);
}
