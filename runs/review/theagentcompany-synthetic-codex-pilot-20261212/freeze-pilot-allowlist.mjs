import { readFile, readdir, stat, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const batch = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(batch, '..', '..', '..');
const sha = async file => createHash('sha256').update(await readFile(file)).digest('hex');
const parse = async file => JSON.parse((await readFile(file, 'utf8')).replace(/^\uFEFF/, ''));
const filesUnder = async dir => {
  const out = [];
  for (const item of await readdir(dir, { withFileTypes: true })) {
    const full = path.join(dir, item.name);
    if (item.isDirectory()) out.push(...await filesUnder(full));
    else if (item.isFile()) out.push(full);
  }
  return out;
};

const smokeRunId = 'codex-container-2026-12-12T142806-109Z';
const smokeDir = path.join(batch, 'smoke-evidence', smokeRunId);
const smoke = await parse(path.join(smokeDir, 'run.json'));
const probe = await parse(path.join(smokeDir, 'artifacts', 'outputs', 'probe-result.json'));
if (smoke.verdict !== 'boundary_holds' || probe.verdict !== 'boundary_holds') throw new Error('Isolation smoke did not hold.');
if (smoke.isolation.image_id !== 'sha256:35d643e49bbf61fb6b4e40502b4d6e712ed06c152011065af51b29424cc73580') throw new Error('Pinned Codex image ID changed.');

const jobs = [
  { taskId: 'sde-create-sqlite-database', caseDir: 'theagentcompany-sde-create-sqlite-database-local', scorerDir: 'sde-create-sqlite-database', wrapper: 'sde-create-sqlite-database.json' },
  { taskId: 'ds-find-meeting-spreadsheet', caseDir: 'theagentcompany-ds-find-meeting-spreadsheet-local', scorerDir: 'ds-find-meeting-spreadsheet', wrapper: 'ds-find-meeting-spreadsheet.json' },
  { taskId: 'admin-ask-for-meeting-feedback', caseDir: 'theagentcompany-admin-ask-for-meeting-feedback-local', scorerDir: 'admin-ask-for-meeting-feedback', wrapper: 'admin-ask-for-meeting-feedback.json' },
];
const matrix = [];
for (const job of jobs) {
  const manifest = await parse(path.join(batch, 'manifests', `${job.taskId}.json`));
  const sourceCase = path.join(root, 'cases', 'public', job.caseDir);
  const caseFile = path.join(sourceCase, 'case.json');
  if (await sha(caseFile) !== manifest.case_sha256) throw new Error(`${job.taskId}: case hash mismatch`);
  const inputRoot = path.join(batch, 'product-inputs', job.taskId);
  const listed = new Set();
  for (const input of manifest.product_inputs) {
    const actual = await sha(path.join(inputRoot, input.path));
    if (actual !== input.sha256) throw new Error(`${job.taskId}: input hash mismatch: ${input.path}`);
    listed.add(input.path.replaceAll('\\', '/'));
  }
  const actualFiles = await filesUnder(inputRoot);
  const actualRelative = new Set(actualFiles.map(file => path.relative(inputRoot, file).replaceAll('\\', '/')));
  if (actualRelative.size !== listed.size || [...actualRelative].some(file => !listed.has(file))) throw new Error(`${job.taskId}: product input directory has extra or missing files`);

  const scorerRoot = path.join(root, 'runs', 'review', 'admission-closure-20261212', 'eval-side', job.scorerDir);
  const scorerPath = path.join(scorerRoot, 'scorer.py');
  const calibrationPath = path.join(scorerRoot, 'calibration-results.json');
  const answerPath = path.join(scorerRoot, 'answer-manifest.json');
  if (await sha(scorerPath) !== manifest.scorer_sha256) throw new Error(`${job.taskId}: scorer hash mismatch`);
  if (await sha(calibrationPath) !== manifest.calibration_sha256) throw new Error(`${job.taskId}: calibration hash mismatch`);
  const calibration = await parse(calibrationPath);
  if (calibration.all_passed !== true) throw new Error(`${job.taskId}: calibration did not pass`);
  const answerSha = await sha(answerPath);
  const wrapperPath = path.join(batch, 'pilot-cases', job.wrapper);
  const wrapper = await parse(wrapperPath);
  if (wrapper.case_id !== manifest.case_id) throw new Error(`${job.taskId}: wrapper case ID mismatch`);
  matrix.push({
    task_id: job.taskId,
    adaptation: 'synthetic-local-0.1.0',
    case_id: manifest.case_id,
    case_path: path.relative(root, caseFile).replaceAll('\\', '/'),
    case_sha256: manifest.case_sha256,
    runner_case_path: path.relative(batch, wrapperPath).replaceAll('\\', '/'),
    runner_case_sha256: await sha(wrapperPath),
    prompt: manifest.product_inputs.find(input => input.path === 'prompt.md'),
    inputs: manifest.product_inputs.filter(input => input.path !== 'prompt.md'),
    expected_artifacts: manifest.expected_artifacts,
    scorer_revision: manifest.scorer_revision,
    scorer_path: path.relative(root, scorerPath).replaceAll('\\', '/'),
    scorer_sha256: manifest.scorer_sha256,
    calibration_sha256: manifest.calibration_sha256,
    answer_manifest_sha256: answerSha,
    calibration_status: 'passed',
    local_max_score: job.taskId === 'sde-create-sqlite-database' ? 12 : job.taskId === 'ds-find-meeting-spreadsheet' ? 2 : 4,
    product_input_root: path.relative(batch, inputRoot).replaceAll('\\', '/'),
    allowed_runs: 1,
    retry_allowed: false,
    scoring_scope: 'synthetic-local candidate pilot only; not an official TheAgentCompany score',
  });
}

const outputPath = path.join(batch, 'pilot-allowlist-v2.json');
await stat(outputPath).then(() => { throw new Error('pilot-allowlist.json already exists; refusing to overwrite.'); }, error => { if (error.code !== 'ENOENT') throw error; });
const allowlist = {
  schema_version: '1.0.0',
  allowlist_id: 'theagentcompany-synthetic-codex-pilot-2026-12-12-v2',
  supersedes: 'pilot-allowlist.json (never executed; omitted runner-case wrapper hashes)',
  frozen_at: new Date().toISOString(),
  authorization_basis: 'User explicitly authorized Codex candidate pilots for the three named synthetic-local tasks in the active task request.',
  harness: 'codex-container-cli',
  runner_sha256: await sha(path.join(batch, 'workstation-smoke-bundle', 'automation开发', 'isolation', 'run-codex-container.mjs')),
  credential_loader_sha256: await sha(path.join(batch, 'workstation-smoke-bundle', 'automation开发', 'runner', 'chatanywhere-credential.mjs')),
  credential_bridge: 'The copied credential loader accepts only a ChatAnywhere key sent through SSH stdin and held in the remote Runner host environment; the Runner clears it before launching Codex and forwards it to the relay over Docker exec stdin. No key is written to disk or passed to the Codex container.',
  model_condition: { requested_model: 'deepseek-v4.1-flash-1017', provider: 'ChatAnywhere', reasoning_effort: 'high', server_model_identity: 'not independently visible' },
  image: { reference: 'harness-eval-codex:0.172.0', image_id: smoke.isolation.image_id },
  isolation_preflight: { run_id: smoke.run_id, verdict: smoke.verdict, probe_sha256: smoke.artifacts.find(item => item.path === 'outputs/probe-result.json')?.sha256 },
  execution_authorized: true,
  execution_policy: { serial: true, one_run_per_task: true, retry_without_new_allowlist: false, official_score_eligible: false, stop_on_integrity_or_boundary_error: true },
  execution_matrix: matrix,
};
await writeFile(outputPath, `${JSON.stringify(allowlist, null, 2)}\n`, { flag: 'wx' });
console.log(JSON.stringify({ output: outputPath, entries: matrix.length, execution_authorized: true, image_id: smoke.isolation.image_id }, null, 2));
