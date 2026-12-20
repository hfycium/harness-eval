import { createHash } from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';
import { mkdirSync } from 'node:fs';
import { dirname, resolve, join } from 'node:path';
import { homedir } from 'node:os';

export class DispatchGateError extends Error {
  constructor(code, message, details = {}) { super(message); this.name = 'DispatchGateError'; this.code = code; this.details = details; }
}

const sha256Pattern = /^[a-f0-9]{64}$/i;
const terminalStates = new Set(['completed', 'failed', 'not_started']);
const canonical = value => {
  if (Array.isArray(value)) return `[${value.map(canonical).join(',')}]`;
  if (value && typeof value === 'object') return `{${Object.keys(value).sort().map(key => `${JSON.stringify(key)}:${canonical(value[key])}`).join(',')}}`;
  return JSON.stringify(value);
};
const digest = value => createHash('sha256').update(value).digest('hex');
const validHash = value => typeof value === 'string' && sha256Pattern.test(value);

function stableRunConfiguration(value) {
  if (Array.isArray(value)) return value.map(stableRunConfiguration);
  if (!value || typeof value !== 'object') return value;
  return Object.fromEntries(Object.entries(value)
    .filter(([key]) => !(/api[_-]?key|token|password|secret|credential/i.test(key) && !/^api_key_env$/i.test(key)))
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([key, child]) => [key, stableRunConfiguration(child)]));
}

export function buildRunConfigurationIdentity(configDocument) {
  if (!configDocument || typeof configDocument !== 'object' || Array.isArray(configDocument)) return null;
  return digest(canonical(stableRunConfiguration(configDocument)));
}

export function effectiveRunConfiguration(adapterConfig, { profile, timeoutSeconds, tempWorkspace } = {}) {
  if (!adapterConfig || typeof adapterConfig !== 'object' || Array.isArray(adapterConfig)) return null;
  const timeoutValue = timeoutSeconds ?? adapterConfig.timeout_seconds ?? null;
  const parsedTimeout = timeoutValue === null ? null : Number(timeoutValue);
  return {
    adapter: adapterConfig,
    runner: {
      profile: profile ?? adapterConfig.profile ?? null,
      timeout_seconds: Number.isFinite(parsedTimeout) ? parsedTimeout : null,
      temp_workspace: tempWorkspace === undefined ? adapterConfig.temp_workspace === true : Boolean(tempWorkspace)
    }
  };
}

export function evaluationLedgerPath(env = process.env) {
  const base = env.HARNESS_EVAL_DISPATCH_LEDGER_PATH
    ? null
    : env.LOCALAPPDATA || env.XDG_DATA_HOME || join(homedir(), '.local', 'share');
  return resolve(env.HARNESS_EVAL_DISPATCH_LEDGER_PATH || join(base, 'HarnessEval', 'evaluation-dispatch-ledger.sqlite'));
}

export function buildRunIdentity({ caseDocument, productId, instanceId, conditionId, repeatIndex, runConfiguration }) {
  const missing = [];
  const caseId = caseDocument?.case_id;
  const caseVersion = caseDocument?.adaptation?.version || caseDocument?.case_version;
  const benchmarkVersion = caseDocument?.benchmark_source_version || null;
  const resolvedConditionId = conditionId ?? caseDocument?.experiment_condition_id ?? caseDocument?.condition_id;
  const resolvedRepeatIndex = repeatIndex ?? caseDocument?.repeat_index;
  const configurationHash = buildRunConfigurationIdentity(runConfiguration);
  if (typeof caseId !== 'string' || !caseId.trim()) missing.push('case_id');
  if (typeof caseVersion !== 'string' || !caseVersion.trim()) missing.push('case_version');
  if (typeof productId !== 'string' || !productId.trim()) missing.push('product_id');
  if (typeof instanceId !== 'string' || !instanceId.trim()) missing.push('instance_id');
  if (typeof resolvedConditionId !== 'string' || !resolvedConditionId.trim()) missing.push('condition_id');
  if (!Number.isSafeInteger(Number(resolvedRepeatIndex)) || Number(resolvedRepeatIndex) < 1) missing.push('repeat_index');
  const inputs = caseDocument?.product_input_sha256;
  if (!inputs || typeof inputs !== 'object' || Array.isArray(inputs) || !Object.keys(inputs).length || Object.keys(inputs).some(name => !name.trim()) || Object.values(inputs).some(hash => !validHash(hash))) missing.push('input_sha256');
  const promptHash = caseDocument?.prompt_sha256;
  if (!validHash(promptHash)) missing.push('prompt_sha256');
  const scorer = caseDocument?.scorer;
  if (!scorer || typeof scorer !== 'object' || !scorer.revision || !validHash(scorer.sha256) || !validHash(scorer.calibration_sha256) || !caseDocument.output_contract) missing.push('scoring_policy');
  if (!configurationHash) missing.push('run_configuration');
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
  const legacyFields = {
    case_id: caseId,
    case_version: caseVersion,
    benchmark_source_version: benchmarkVersion,
    product_id: productId,
    instance_id: instanceId,
    input_sha256: inputHashes,
    prompt_sha256: promptHash.toLowerCase(),
    scoring_policy_sha256: digest(canonical(scoringPolicy))
  };
  const fields = {
    identity_version: 2,
    ...legacyFields,
    condition_id: resolvedConditionId.trim(),
    repeat_index: Number(resolvedRepeatIndex),
    run_configuration_sha256: configurationHash
  };
  return { status: 'known', key: digest(canonical(fields)), legacyKey: digest(canonical(legacyFields)), fields };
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

  function eventsFor(runId) {
    return db.prepare('SELECT event,details_json,created_at FROM evaluation_dispatch_events WHERE run_id=? ORDER BY seq').all(runId)
      .map(row => ({ event: row.event, details: JSON.parse(row.details_json), createdAt: row.created_at }));
  }
  function runStateFor(runId) {
    const events = eventsFor(runId);
    const reconciled = events.filter(item => item.event === 'execution_state_reconciled').at(-1);
    if (reconciled && terminalStates.has(reconciled.details.state)) return reconciled.details.state;
    if (events.some(item => item.event === 'product_starting')) return 'running';
    if (events.some(item => ['unique_run_reserved', 'authorized_rerun_reserved'].includes(item.event))) return 'reserved';
    return 'unknown';
  }

  function claim({ runId, identity, repeatAuthorization, unknownAuthorization, now = new Date().toISOString() }) {
    db.exec('BEGIN IMMEDIATE');
    try {
      if (identity.status !== 'known') {
        throw new DispatchGateError('IDENTITY_UNKNOWN', `Cannot reserve a product run until duplicate identity is complete; missing: ${(identity.missing || []).join(', ')}`, { missing: identity.missing || [] });
      }
      if (unknownAuthorization) throw new DispatchGateError('UNKNOWN_IDENTITY_AUTHORIZATION_REMOVED', 'Unknown identity cannot be overridden for product execution. Freeze missing identity fields before dispatch.');
      if (typeof runId !== 'string' || !runId.trim()) throw new DispatchGateError('INVALID_RUN_ID', 'runId must be a non-empty string.');

      const keys = [...new Set([identity.key, identity.legacyKey].filter(Boolean))];
      const placeholders = keys.map(() => '?').join(',');
      const prior = db.prepare(`SELECT run_id,identity_key,identity_status,identity_json FROM evaluation_dispatch_claims WHERE identity_key IN (${placeholders}) ORDER BY created_at,run_id`).all(...keys);
      const legacyMatches = prior.filter(row => row.identity_key === identity.legacyKey && row.identity_key !== identity.key
        && (JSON.parse(row.identity_json)?.identity_version ?? 1) < 2);
      if (legacyMatches.length) {
        throw new DispatchGateError('LEGACY_IDENTITY_RECONCILIATION_REQUIRED', 'A pre-v2 claim matches the conservative legacy identity. Resolve its frozen condition/repeat/configuration and actual execution state before dispatch.', { priorRunIds: legacyMatches.map(row => row.run_id) });
      }

      let rerunOf = null;
      let authorization = null;
      if (prior.length) {
        const unresolved = prior.map(row => ({ runId: row.run_id, state: runStateFor(row.run_id) }))
          .filter(item => !terminalStates.has(item.state));
        if (unresolved.length) {
          throw new DispatchGateError('RUN_STATE_RECONCILIATION_REQUIRED', 'A prior reservation is reserved, running, or unknown. Verify its actual execution state before any rerun authorization.', { unresolved });
        }
        const requestedRun = repeatAuthorization?.rerun_of?.trim();
        const reason = repeatAuthorization?.reason?.trim();
        const authorizedBy = repeatAuthorization?.authorized_by?.trim();
        const eligible = prior.filter(row => terminalStates.has(runStateFor(row.run_id)));
        if (!requestedRun || !reason || !authorizedBy || !eligible.some(row => row.run_id === requestedRun)) {
          throw new DispatchGateError('DUPLICATE_RUN', 'Exact canonical evaluation identity already has a terminal prior attempt; explicit rerun authorization referencing a verified prior run is required.', { identityKey: identity.key, priorRunIds: prior.map(row => row.run_id) });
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
    } catch (error) { try { db.exec('ROLLBACK'); } catch {} throw error; }
  }

  function appendEvent(runId, event, details = {}, now = new Date().toISOString()) {
    db.prepare('INSERT INTO evaluation_dispatch_events(run_id,event,details_json,created_at) VALUES(?,?,?,?)')
      .run(runId, event, JSON.stringify(details), now);
  }
  function reconcileExecutionState({ runId, state, evidenceRef, evidenceSha256, verifiedBy, reason, now = new Date().toISOString() }) {
    if (!terminalStates.has(state) || !validHash(evidenceSha256) || typeof evidenceRef !== 'string' || !evidenceRef.trim() || typeof verifiedBy !== 'string' || !verifiedBy.trim() || typeof reason !== 'string' || !reason.trim()) {
      throw new DispatchGateError('INVALID_STATE_RECONCILIATION', 'Reconciliation requires a terminal observed state, evidence path and SHA-256, verifier, and reason.');
    }
    if (!db.prepare('SELECT 1 AS found FROM evaluation_dispatch_claims WHERE run_id=?').get(runId)) throw new DispatchGateError('CLAIM_NOT_FOUND', 'Cannot reconcile a run without a ledger claim.', { runId });
    const currentState = runStateFor(runId);
    if (terminalStates.has(currentState) && currentState !== state) throw new DispatchGateError('STATE_RECONCILIATION_CONFLICT', 'A terminal run state cannot be overwritten by a conflicting observation.', { runId, currentState, requestedState: state });
    if (state === 'not_started' && eventsFor(runId).some(item => item.event === 'product_starting')) throw new DispatchGateError('STATE_RECONCILIATION_CONFLICT', 'A run with a recorded product_starting event cannot be reconciled as not_started.', { runId });
    appendEvent(runId, 'execution_state_reconciled', { state, evidence_ref: evidenceRef, evidence_sha256: evidenceSha256.toLowerCase(), verified_by: verifiedBy, reason }, now);
    return { runId, state, evidenceRef, evidenceSha256: evidenceSha256.toLowerCase() };
  }
  function startClaim({ runId, identity, now = new Date().toISOString() }) {
    db.exec('BEGIN IMMEDIATE');
    try {
      if (identity.status !== 'known') throw new DispatchGateError('IDENTITY_UNKNOWN', 'Unknown identity cannot start a product process.', { missing: identity.missing || [] });
      const row = db.prepare('SELECT identity_key,identity_status FROM evaluation_dispatch_claims WHERE run_id=?').get(runId);
      if (!row) throw new DispatchGateError('CLAIM_NOT_FOUND', 'No reserved dispatch claim exists for this run id.', { runId });
      if (row.identity_status !== 'known' || row.identity_key !== identity.key) throw new DispatchGateError('CLAIM_IDENTITY_MISMATCH', 'Run identity does not match its reserved claim.', { runId });
      const started = db.prepare("SELECT 1 AS found FROM evaluation_dispatch_events WHERE run_id=? AND event='product_starting' LIMIT 1").get(runId);
      if (started) throw new DispatchGateError('CLAIM_ALREADY_STARTED', 'This run claim has already started a product process.', { runId });
      const priorState = runStateFor(runId);
      if (priorState !== 'reserved') throw new DispatchGateError('CLAIM_NOT_STARTABLE', `Claim is ${priorState}; reconcile or create a properly authorized claim before starting.`, { runId, state: priorState });
      db.prepare('INSERT INTO evaluation_dispatch_events(run_id,event,details_json,created_at) VALUES(?,?,?,?)')
        .run(runId, 'product_starting', JSON.stringify({ identityKey: row.identity_key }), now);
      db.exec('COMMIT');
      return { status: 'product_start_authorized', runId };
    } catch (error) { try { db.exec('ROLLBACK'); } catch {} throw error; }
  }
  function getClaim(runId) {
    const row = db.prepare('SELECT run_id,identity_key,identity_status,identity_json,rerun_of,authorization_json,created_at FROM evaluation_dispatch_claims WHERE run_id=?').get(runId);
    return row ? { runId: row.run_id, identityKey: row.identity_key, identityStatus: row.identity_status, identity: JSON.parse(row.identity_json), rerunOf: row.rerun_of, authorization: row.authorization_json ? JSON.parse(row.authorization_json) : null, createdAt: row.created_at, executionState: runStateFor(runId), events: eventsFor(runId) } : null;
  }
  function getClaimsForIdentity(identity) {
    if (identity.status !== 'known') return [];
    const keys = [...new Set([identity.key, identity.legacyKey].filter(Boolean))];
    const placeholders = keys.map(() => '?').join(',');
    return db.prepare(`SELECT run_id,identity_key,identity_status,identity_json,created_at FROM evaluation_dispatch_claims WHERE identity_key IN (${placeholders}) ORDER BY created_at,run_id`).all(...keys)
      .map(row => ({ runId: row.run_id, identityKey: row.identity_key, identityStatus: row.identity_status, identity: JSON.parse(row.identity_json), createdAt: row.created_at, executionState: runStateFor(row.run_id), events: eventsFor(row.run_id) }));
  }
  function close() { db.close(); }
  return Object.freeze({ databasePath, claim, startClaim, getClaim, getClaimsForIdentity, appendEvent, reconcileExecutionState, close });
}
