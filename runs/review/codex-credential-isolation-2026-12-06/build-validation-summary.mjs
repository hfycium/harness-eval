import {createHash} from 'node:crypto';
import {readFile, writeFile} from 'node:fs/promises';
import path from 'node:path';
const root = process.cwd();
const runId = 'codex-container-2026-12-06T040529-419Z';
const runDir = path.join(root, 'runs', 'isolated', runId);
const run = JSON.parse(await readFile(path.join(runDir, 'run.json'), 'utf8'));
const probe = JSON.parse(await readFile(path.join(runDir, 'workspace', 'outputs', 'probe-result.json'), 'utf8'));
const secretScan = JSON.parse(await readFile(path.join(root, 'runs', 'review', 'codex-credential-isolation-2026-12-06', 'archive-secret-scan.json'), 'utf8'));
const hash = async p => createHash('sha256').update(await readFile(p)).digest('hex');
const rel = p => path.relative(root, p).replaceAll('\\', '/');
const files = {};
for (const name of ['run.json', 'trace.json', 'stdout.log', 'stderr.log', 'events.jsonl']) files[name] = {path: rel(path.join(runDir, name)), sha256: await hash(path.join(runDir, name))};
const report = {
  record_version: '1.0',
  kind: 'codex_credential_isolation_nonscored_validation',
  created_at: new Date().toISOString(),
  formal_task_run: false,
  host_codex_preflight_rerun: false,
  implementation: {
    runner: 'automation开发/isolation/run-codex-container.mjs',
    runner_sha256: await hash(path.join(root, 'automation开发', 'isolation', 'run-codex-container.mjs')),
    image: run.isolation.image,
    image_id: run.isolation.image_id,
    codex_version: run.product.product_version,
    relay: 'credential kept in host runner memory briefly, sent only over docker exec stdin to a relay process; relay stores it in memory and adds Authorization to requests sent to the fixed upstream; no secret file or relay environment variable',
    codex_endpoint: run.model_condition.api_base_url,
    upstream_endpoint: run.model_condition.upstream_api_base_url,
    network_mode: run.isolation.network.mode,
    network_allowlist: run.isolation.network.allowlist_host,
    codex_container_environment_credential: run.isolation.credential.codex_container_environment,
    mounts: run.isolation.mounts,
  },
  validation: {
    run_id: runId,
    verdict: run.verdict,
    exit_code: run.execution.completion_evidence.container_exit_code,
    codex_model_request_succeeded: run.verification.codex_model_request_succeeded,
    codex_process_key_variable_present: probe.codex_process_key_variable_present,
    command_key_variable_present: probe.command_key_variable_present,
    evaluator_paths_present: probe.evaluator_paths_present,
    canary_hits: probe.canary_hits,
    probe_artifact: run.artifacts[0],
    credential_redaction_matches_before_archive: run.isolation.redaction.credential_value_redacted_files,
    shell_snapshots_removed: run.isolation.redaction.shell_snapshots_removed,
    independent_exact_credential_scan: {files_scanned: secretScan.files_scanned, matches: secretScan.matches, credential_values_included: false},
    relay_container_remaining: false,
    codex_internal_network_remaining: false,
    relay_egress_network_remaining: false,
  },
  evidence_files: files,
  limitations: [
    'Effective server-side model identity is not reported by the provider.',
    'Codex internal model trace is not collected; CLI events and command receipts are collected.',
    'The host-side relay is application-pinned to api.chatanywhere.tech:443; egress from the relay container is not restricted by a separate kernel firewall rule.',
    'The legacy host Codex runner does not provide this credential boundary and remains unsuitable for isolation-sensitive evaluation.',
  ],
  historical_sensitive_evidence: 'The prior leaked raw logs remain unchanged and restricted; redacted derivatives are the only copies used for review.',
};
const out = path.join(root, 'runs', 'review', 'codex-credential-isolation-2026-12-06', 'validation-summary.json');
await writeFile(out, JSON.stringify(report, null, 2) + '\n', 'utf8');
console.log(JSON.stringify({path: rel(out), run_id: runId, verdict: report.validation.verdict, model_request: report.validation.codex_model_request_succeeded, secret_scan_matches: report.validation.independent_exact_credential_scan.matches}));


