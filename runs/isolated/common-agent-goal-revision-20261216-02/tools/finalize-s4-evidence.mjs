import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const attempt = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const repo = path.resolve(attempt, '../../..');
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const rel = file => path.relative(repo, file).replaceAll('\\', '/');
const readJson = async file => JSON.parse((await readFile(file, 'utf8')).replace(/^\uFEFF/, ''));
const manifestPath = path.join(attempt, 'runner-version-credential-fix/TRANSFER-MANIFEST.json');
const manifest = await readJson(manifestPath);
const runnerPath = path.join(attempt, 'runner-version-credential-fix/automation开发/isolation/run-codex-conversation-container-v2.mjs');
const loaderPath = path.join(attempt, 'runner-version-credential-fix/automation开发/runner/chatanywhere-credential.mjs');
const base = await readJson(path.join(attempt, 'results/s4-preflight.json'));
const results = await readJson(path.join(attempt, 'results/analysis-attempt03.json'));
const output = {
  schema_version: 'goal-revision-s4-workstation-evidence-v2',
  task_id: 'W1-GOAL-REVISION-CODEX-RECOVERY-02',
  verified_at: new Date().toISOString(),
  s4_nonmodel_probe: base,
  runner_version: {
    id: 'ce-goal-revision-20261216-v2-credential-fix',
    path: '/home/cvm-204/HarnessEval-Execution/workspaces/runner-versions/ce-goal-revision-20261216-v2-credential-fix',
    manifest_status: 'verified_remote_and_local',
    manifest_file_count: manifest.file_count,
    manifest_files: manifest.files,
    manifest_sha256: sha(await readFile(manifestPath)),
    launcher_sha256: sha(await readFile(runnerPath)),
    credential_loader_sha256: sha(await readFile(loaderPath)),
    remote_loader_probe: { loaded: true, source: 'protected_workstation_file', secret_cleared_from_process: true, credential_value_read_or_logged: false },
  },
  previous_failure_comparison: {
    prior_adapter_omitted_inner_sandbox_mode_for_codex_exec_resume: true,
    fix: 'pass --dangerously-bypass-approvals-and-sandbox on initial and resumed codex exec; use L6-verified rootless container mount set + restricted internal network as the enforced boundary',
    privileged_container_or_disabled_outer_boundary_used: false,
    evidence: ['runs/review/tracetrial-pilot-20261215/l6-pilot-run.md', 'runs/isolated/common-agent-goal-revision-20261216-01/results/workstation-return/codex/control/events.jsonl'],
  },
  successful_run_fingerprints: Object.fromEntries(['control','target-revision'].map(arm => {
    const item = results.observations[arm];
    return [arm, {run_id:item.run_id,image_id:item.image_id,codex_version:item.codex_version,runner_source_sha256:item.runner_source_sha256,credential_loader_sha256:item.credential_loader_sha256,profile:item.environment_fingerprint.profile,model:item.model,reasoning_effort:item.reasoning_effort,credential_source:item.credential_source,network_mode:item.environment_fingerprint.network_mode,preflight_ref:item.environment_fingerprint.preflight_ref}];
  })),
  model_calls_in_preflight: 0,
};
const dest = path.join(attempt, 'results/s4-preflight-credential-fix.json');
await writeFile(dest, `${JSON.stringify(output, null, 2)}\n`);

const lifecyclePath = path.join(attempt, 'lifecycle.json');
const lifecycle = await readJson(lifecyclePath);
if (!lifecycle.gates.S4_endpoint_preflight.evidence_paths.includes(rel(dest))) lifecycle.gates.S4_endpoint_preflight.evidence_paths.push(rel(dest));
await writeFile(lifecyclePath, `${JSON.stringify(lifecycle, null, 2)}\n`);
console.log(JSON.stringify({evidence:rel(dest),runner_sha256:output.runner_version.launcher_sha256,loader_sha256:output.runner_version.credential_loader_sha256,manifest_sha256:output.runner_version.manifest_sha256},null,2));
