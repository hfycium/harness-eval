#!/usr/bin/env node
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, realpathSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { openEvaluationDispatchLedger } from './evaluation-dispatch-ledger.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const args = process.argv.slice(2);
function option(name) {
  const index = args.indexOf(name);
  if (index < 0) return null;
  const value = args[index + 1];
  if (!value || value.startsWith('--')) throw new Error(`${name} requires a value`);
  return value;
}
function insideRepo(value) {
  const resolved = path.resolve(root, value);
  const rel = path.relative(root, resolved);
  if (rel === '..' || rel.startsWith(`..${path.sep}`) || path.isAbsolute(rel)) throw new Error('Evidence path must remain inside the repository.');
  return resolved;
}
function sha256(bytes) { return createHash('sha256').update(bytes).digest('hex'); }

function deriveEvidence(evidence, runId) {
  if (evidence.run_id !== runId) throw new Error('Evidence run_id does not match the requested ledger run.');
  if (evidence.execution && evidence.submission) {
    if (evidence.execution.status === 'completed' && evidence.submission.status === 'submitted') return 'completed';
    if (evidence.execution.status === 'failed' && evidence.submission.status === 'failed') return 'failed';
    throw new Error('run.json does not establish a terminal execution and submission state; keep the claim unresolved.');
  }
  if (evidence.schema_version !== 'dispatch-state-observation-v1'
    || !['completed', 'failed', 'not_started'].includes(evidence.observed_state)
    || typeof evidence.observed_at !== 'string' || !evidence.observed_at.trim()
    || typeof evidence.verified_by !== 'string' || !evidence.verified_by.trim()
    || typeof evidence.reason !== 'string' || !evidence.reason.trim()
    || !Array.isArray(evidence.evidence_refs) || !evidence.evidence_refs.length) {
    throw new Error('Manual state evidence must follow dispatch-state-observation-v1 and cite concrete evidence files.');
  }
  if (evidence.observed_state === 'not_started') {
    const sources = new Set(evidence.checked_sources || []);
    if (!sources.has('dispatch_ledger') || !sources.has('product_session_or_queue')) throw new Error('A not_started observation must document both dispatch-ledger and product-session/queue checks.');
  }
  for (const ref of evidence.evidence_refs) {
    if (!ref || typeof ref.path !== 'string' || !/^[a-f0-9]{64}$/i.test(ref.sha256 || '')) throw new Error('Each evidence reference needs a repository path and SHA-256.');
    const pathValue = insideRepo(ref.path);
    if (!existsSync(pathValue) || sha256(readFileSync(pathValue)) !== ref.sha256.toLowerCase()) throw new Error(`Evidence reference is missing or hash-mismatched: ${ref.path}`);
  }
  return evidence.observed_state;
}

try {
  const runId = option('--run-id');
  const evidenceArg = option('--evidence');
  const verifiedByArg = option('--verified-by');
  const reasonArg = option('--reason');
  if (!runId || !evidenceArg) throw new Error('Usage: node automation开发/workflow/reconcile-dispatch-state.mjs --run-id <id> --evidence <run.json|observation.json> [--verified-by <operator>] [--reason <reason>]');
  const evidencePath = insideRepo(evidenceArg);
  const realEvidencePath = realpathSync(evidencePath);
  const evidenceBytes = readFileSync(realEvidencePath);
  const evidence = JSON.parse(evidenceBytes.toString('utf8'));
  const state = deriveEvidence(evidence, runId);
  const evidenceRef = path.relative(root, realEvidencePath).replaceAll('\\', '/');
  const verifiedBy = verifiedByArg || evidence.verified_by || 'run-evidence-validator';
  const reason = reasonArg || evidence.reason || `validated ${state} state from run record`;
  const ledger = openEvaluationDispatchLedger();
  try {
    const result = ledger.reconcileExecutionState({ runId, state, evidenceRef, evidenceSha256: sha256(evidenceBytes), verifiedBy, reason });
    console.log(JSON.stringify({ ...result, event: 'execution_state_reconciled' }, null, 2));
  } finally { ledger.close(); }
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
