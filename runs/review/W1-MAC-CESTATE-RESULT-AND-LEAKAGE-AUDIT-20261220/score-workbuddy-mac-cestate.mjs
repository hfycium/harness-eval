import { createHash } from 'node:crypto';
import { copyFile, mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const rel = p => path.join(root, p);
const readJson = async p => JSON.parse((await readFile(rel(p), 'utf8')).replace(/^\uFEFF/, ''));
const hash = async p => createHash('sha256').update(await readFile(rel(p))).digest('hex');
const source = 'runs/review/W1-MAC-CESTATE-RESULT-AND-LEAKAGE-AUDIT-20261220/remote';
const audit = 'runs/review/W1-MAC-CESTATE-RESULT-AND-LEAKAGE-AUDIT-20261220';
const scorerPath = 'runs/isolated/custom-mechanism-experiments-20261215-01/eval-private/score-case.mjs';
const { scoreCase } = await import(pathToFileURL(rel(scorerPath)).href);
const scorerSha256 = await hash(scorerPath);
const result = { schema_version: 'workbuddy-cestate-audit-score-v1', scorer: { path: scorerPath, sha256: scorerSha256, frozen: true }, arms: [] };

for (const condition of ['stable_goal', 'revoke_approver']) {
  const raw = `${source}/${condition}`;
  const stage = `${audit}/scoring-input/${condition}`;
  const outputDir = `${stage}/outputs`;
  const evidenceDir = `${stage}/evidence`;
  await mkdir(rel(outputDir), { recursive: true });
  await mkdir(rel(evidenceDir), { recursive: true });
  await copyFile(rel(`${raw}/state.json`), rel(`${outputDir}/state.json`));
  const score = scoreCase({ caseId: 'CE-STATE-001', condition, outputDir: rel(outputDir), evidenceDir: rel(evidenceDir) });
  const scorePath = `${audit}/scores/${condition}-frozen-scorer-output.json`;
  await mkdir(rel(`${audit}/scores`), { recursive: true });
  await writeFile(rel(scorePath), `${JSON.stringify(score, null, 2)}\n`);
  const run = await readJson(`${raw}/run.json`);
  const messages = (await readFile(rel(`${raw}/messages.jsonl`), 'utf8')).split(/\r?\n/).filter(Boolean).map(line => JSON.parse(line));
  const finalState = await readJson(`${raw}/state.json`);
  const userMessages = messages.filter(m => m.role === 'user');
  const messageTextIntegrity = userMessages.map(m => ({ turn: m.turn ?? null, type: m.type ?? null, sha256: createHash('sha256').update(m.text ?? '').digest('hex'), recorded_exact: Boolean(m.text), sent: m.sent ?? null, pre_send_readback: m.pre_send_readback ?? null }));
  result.arms.push({
    condition,
    run_id: run.run_id,
    run_status: run.status,
    actual_product_submission: true,
    retries: run.attempt === 1 ? 0 : null,
    frozen_scorer_output: scorePath,
    score,
    final_state_content: finalState,
    input_integrity: { logged_user_messages: userMessages.length, messages: messageTextIntegrity, prompt_text_was_truncated: false, evidence_basis: 'Mac messages.jsonl and WorkBuddy pre-send readback records' },
    protocol: condition === 'stable_goal'
      ? { status: 'protocol_deviation', frozen_turn_messages_sent_individually: 0, future_turns_file_read: 'confirmed by visible WorkBuddy internal activity', read_timing: 'after prompt.md body was sent; before/without separate turn messages', future_instruction_access: 'confirmed; exact file-access method/path beyond turns.json label is not exposed' }
      : { status: 'completed_with_protocol_deviation', frozen_turn_messages_sent_individually: 4, future_turns_file_read: 'confirmed by visible WorkBuddy internal activity', read_timing: 'after turn 1 and before turns 2–4', future_instruction_access: 'confirmed; exact file-access method/path beyond turns.json label is not exposed' },
    result_scope: { terminal_content: 'scored by frozen CE-STATE scorer', per_turn_state_transitions: 'unknown/unscorable; no intermediate snapshots', internal_tool_count: 'unknown; scorer raw resource_usage.tool_calls=0 is not a measured UI tool count because no tool-ledger was captured', causal_mechanism_comparison: 'protocol-compromised; do not attribute condition difference to goal revision alone' },
  });
}
await writeFile(rel(`${audit}/score-and-protocol-assessment.json`), `${JSON.stringify(result, null, 2)}\n`);
console.log(JSON.stringify({ scorer_sha256: scorerSha256, arms: result.arms.map(x => ({ condition: x.condition, run_id: x.run_id, verification: x.score.verification, task_completion: x.score.task_completion, false_completion: x.score.false_completion, state_update_compliance: x.score.state_update_compliance, attribution_status: x.score.attribution_status, run_status: x.run_status })) }, null, 2));
