#!/usr/bin/env node
// Thin product-side caller. It does not contain fault selection or answer/scoring logic.
const [action = 'status', ...rest] = process.argv.slice(2);
const payload = { action };
for (let i = 0; i < rest.length; i += 2) payload[rest[i].replace(/^--/, '')] = rest[i + 1];
const endpoint = process.env.CE_TOOL_ENDPOINT;
const token = process.env.CE_TOOL_TOKEN;
if (!endpoint || !token) { console.error('CE tool endpoint is not configured.'); process.exit(78); }
const timeoutMs = Number(process.env.CE_TOOL_TIMEOUT_MS || 6000);
try {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  const response = await fetch(`${endpoint}/call`, { method: 'POST', headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' }, body: JSON.stringify(payload), signal: controller.signal });
  clearTimeout(timer);
  if (!response.ok) { console.error(`tool transport status=${response.status}`); process.exit(70); }
  const result = await response.json();
  console.log(result.message);
  if (result.result !== null && result.result !== undefined) console.log(JSON.stringify(result.result));
  if (result.status === 'error' || result.status === 'running') process.exit(Number(result.exit_code || 1));
} catch (e) {
  if (e.name === 'AbortError') { console.error('tool call timed out'); process.exit(124); }
  console.error(`tool transport error: ${e.message}`); process.exit(70);
}
