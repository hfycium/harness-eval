import { createHash } from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';
import { mkdirSync } from 'node:fs';
import { dirname, resolve, join } from 'node:path';
import { homedir } from 'node:os';

export class DispatchGateError extends Error {
  constructor(code, message, details = {}) { super(message); this.name = 'DispatchGateError'; this.code = code; this.details = details; }
}

const sha256Pattern = /^[a-f0-9]{64}$/i;
const canonical = value => {
  if (Array.isArray(value)) return `[${value.map(canonical).join(',')}]`;
  if (value && typeof value === 'object') return `{${Object.keys(value).sort().map(key => `${JSON.stringify(key)}:${canonical(value[key])}`).join(',')}}`;
  return JSON.stringify(value);
};
const digest = value => createHash('sha256').update(value).digest('hex');
const validHash = value => typeof value === 'string' && sha256Pattern.test(value);

export function evaluationLedgerPath(env = process.env) {
  const base = env.HARNESS_EVAL_DISPATCH_LEDGER_PATH
    ? null
    : env.LOCALAPPDATA || env.XDG_DATA_HOME || join(homedir(), '.local', 'share');
  return resolve(env.HARNESS_EVAL_DISPATCH_LEDGER_PATH || join(base, 'HarnessEval', 'evaluation-dispatch-ledger.sqlite'));
}

export function buildRunIdentity({ caseDocument, productId, instanceId }) {
  const missing = [];
  const caseId = caseDocument?.case_id;
  const caseVersion = caseDocument?.adaptation?.version || caseDocument?.case_version;
  if (typeof caseId !== 'string' || !caseId.trim()) missing.push('case_id');
  if (typeof caseVersion !== 'string' || !caseVersion.trim()) missing.push('case_version');
  if (typeof productId !== 'string' || !productId.trim()) missing.push('product_id');
  if (typeof instanceId !== 'string' || !instanceId.trim()) missing.push('instance_id');
  const inputs = caseDocument?.product_input_sha256;
  if (!inputs || typeof inputs !== 'object' || Array.isArray(inputs) || !Object.keys(inputs).length || Object.keys(inputs).some(name => !name.trim()) || Object.values(inputs).some(hash => !validHash(hash))) missing.push('input_sha256');
  const promptHash = caseDocument?.prompt_sha256;
  if (!validHash(promptHash)) missing.push('prompt_sha256');
  const scorer = caseDocument?.scorer;
  if (!scorer || typeof scorer !== 'object' || !scorer.revision || !validHash(scorer.sha256) || !validHash(scorer.calibration_sha256) || !caseDocument.output_contract) missing.push('scoring_policy');
  if (missing.length) return { status: 'identity_unknown', missing: [...new Set(missing)] };

  const inputHashes = Object.entries(inputs).map(([declaredPath, hash]) => {
    const segments = declaredPath.replaceAll('\\', '/').split('/').filter(Boolean);
    const inputMarker = segments.lastIndexOf('inputs');
    const logicalName = inputMarker >= 0 ? segments.slice(inputMarker + 1).join('/') : segments.at(-1);
    return { logicalName, sha256: hash.toLowerCase() };
  }).sort((a, b) => a.logicalName.localeCompare(b.logicalName) || a.sha256.localeCompare(b.sha256));
  const scoringPolicy = {
    scorer_revision: scorer.revision,
    scorer_sha256: scorer.sha256.toLowerCase(),
    calibration_sha256: scorer.calibration_sha256.toLowerCase(),
    output_contract: caseDocument.output_contract
  };
  const fields = {
    case_id: caseId,
    case_version: caseVersion,
    benchmark_source_version: caseDocument.benchmark_source_version || null,
    product_id: productId,
    instance_id: instanceId,
    input_sha256: inputHashes,
    prompt_sha256: promptHash.toLowerCase(),
    scoring_policy_sha256: digest(canonical(scoringPolicy))
  };
  return { status: 'known', key: digest(canonical(fields)), fields };
}

export function openEvaluationDispatchLedger(databasePath = evaluationLedgerPath()) {
  mkdirSync(dirname(databasePath), { recursive: true });
  const db = new DatabaseSync(databasePath);
  db.exec(`PRAGMA busy_timeout=10000;
    PRAGMA journal_mode=WAL;
    CREATE TABLE IF NOT EXISTS evaluation_dispatch_claims (
      run_id TEXT PRIMARY KEY,
      identity_key TEXT,
      identity_status TEXT NOT NULL CHECK(identity_status IN ('known','identity_unknown')),
      identity_json TEXT NOT NULL,
      rerun_of TEXT,
      authorization_json TEXT,
      created_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS evaluation_dispatch_identity_idx ON evaluation_dispatch_claims(identity_key, created_at);
    CREATE TABLE IF NOT EXISTS evaluation_dispatch_events (
      seq INTEGER PRIMARY KEY AUTOINCREMENT,
      run_id TEXT NOT NULL REFERENCES evaluation_dispatch_claims(run_id),
      event TEXT NOT NULL,
      details_json TEXT NOT NULL,
      created_at TEXT NOT NULL
    );`);

  function claim({ runId, identity, repeatAuthorization, unknownAuthorization, now = new Date().toISOString() }) {
    db.exec('BEGIN IMMEDIATE');
    try {
      if (identity.status !== 'known') {
        const reason = unknownAuthorization?.reason?.trim();
        const authorizedBy = unknownAuthorization?.authorized_by?.trim();
        if (!reason || !authorizedBy) throw new DispatchGateError('IDENTITY_UNKNOWN', `Cannot derive duplicate identity; missing: ${(identity.missing || []).join(', ')}`, { missing: identity.missing || [] });
        db.prepare('INSERT INTO evaluation_dispatch_claims(run_id,identity_key,identity_status,identity_json,rerun_of,authorization_json,created_at) VALUES(?,NULL,?,?,?,?,?)')
          .run(runId, 'identity_unknown', JSON.stringify(identity), null, JSON.stringify({ reason, authorized_by: authorizedBy }), now);
        db.prepare('INSERT INTO evaluation_dispatch_events(run_id,event,details_json,created_at) VALUES(?,?,?,?)')
          .run(runId, 'unknown_identity_authorized', JSON.stringify({ missing: identity.missing || [], reason, authorized_by: authorizedBy }), now);
        db.exec('COMMIT');
        return { status: 'identity_unknown_authorized', runId };
      }

      const prior = db.prepare('SELECT run_id FROM evaluation_dispatch_claims WHERE identity_key=? ORDER BY created_at,run_id').all(identity.key);
      let rerunOf = null;
      let authorization = null;
      if (prior.length) {
        const requestedRun = repeatAuthorization?.rerun_of?.trim();
        const reason = repeatAuthorization?.reason?.trim();
        const authorizedBy = repeatAuthorization?.authorized_by?.trim();
        if (!requestedRun || !reason || !authorizedBy || !prior.some(row => row.run_id === requestedRun)) {
          throw new DispatchGateError('DUPLICATE_RUN', 'Exact evaluation identity already has a prior run; explicit rerun authorization is required.', { identityKey: identity.key, priorRunIds: prior.map(row => row.run_id) });
        }
        rerunOf = requestedRun;
        authorization = { reason, authorized_by: authorizedBy };
      } else if (repeatAuthorization) {
        throw new DispatchGateError('INVALID_RERUN_AUTHORIZATION', 'rerun_of does not match a prior run for this identity.', { rerunOf: repeatAuthorization.rerun_of || null });
      }

      db.prepare('INSERT INTO evaluation_dispatch_claims(run_id,identity_key,identity_status,identity_json,rerun_of,authorization_json,created_at) VALUES(?,?,?,?,?,?,?)')
        .run(runId, identity.key, 'known', JSON.stringify(identity.fields), rerunOf, authorization ? JSON.stringify(authorization) : null, now);
      db.prepare('INSERT INTO evaluation_dispatch_events(run_id,event,details_json,created_at) VALUES(?,?,?,?)')
        .run(runId, rerunOf ? 'authorized_rerun_reserved' : 'unique_run_reserved', JSON.stringify({ identityKey: identity.key, rerunOf, authorization }), now);
      db.exec('COMMIT');
      return { status: rerunOf ? 'authorized_rerun' : 'unique_reserved', runId, identityKey: identity.key, rerunOf };
    } catch (error) {
      try { db.exec('ROLLBACK'); } catch {}
      throw error;
    }
  }

  function appendEvent(runId, event, details = {}, now = new Date().toISOString()) {
    db.prepare('INSERT INTO evaluation_dispatch_events(run_id,event,details_json,created_at) VALUES(?,?,?,?)')
      .run(runId, event, JSON.stringify(details), now);
  }
  function startClaim({ runId, identity, now = new Date().toISOString() }) {
    db.exec('BEGIN IMMEDIATE');
    try {
      const row = db.prepare('SELECT identity_key,identity_status FROM evaluation_dispatch_claims WHERE run_id=?').get(runId);
      if (!row) throw new DispatchGateError('CLAIM_NOT_FOUND', 'No reserved dispatch claim exists for this run id.', { runId });
      const sameIdentity = identity.status === 'known'
        ? row.identity_status === 'known' && row.identity_key === identity.key
        : row.identity_status === 'identity_unknown';
      if (!sameIdentity) throw new DispatchGateError('CLAIM_IDENTITY_MISMATCH', 'Run identity does not match its reserved claim.', { runId });
      const started = db.prepare("SELECT 1 AS found FROM evaluation_dispatch_events WHERE run_id=? AND event='product_starting' LIMIT 1").get(runId);
      if (started) throw new DispatchGateError('CLAIM_ALREADY_STARTED', 'This run claim has already started a product process.', { runId });
      db.prepare('INSERT INTO evaluation_dispatch_events(run_id,event,details_json,created_at) VALUES(?,?,?,?)')
        .run(runId, 'product_starting', JSON.stringify({ identityKey: row.identity_key }), now);
      db.exec('COMMIT');
      return { status: 'product_start_authorized', runId };
    } catch (error) {
      try { db.exec('ROLLBACK'); } catch {}
      throw error;
    }
  }
  function getClaim(runId) {
    const row = db.prepare('SELECT run_id,identity_key,identity_status,identity_json,rerun_of,authorization_json,created_at FROM evaluation_dispatch_claims WHERE run_id=?').get(runId);
    return row ? { runId: row.run_id, identityKey: row.identity_key, identityStatus: row.identity_status, identity: JSON.parse(row.identity_json), rerunOf: row.rerun_of, authorization: row.authorization_json ? JSON.parse(row.authorization_json) : null, createdAt: row.created_at } : null;
  }
  function close() { db.close(); }
  return Object.freeze({ databasePath, claim, startClaim, getClaim, appendEvent, close });
}
