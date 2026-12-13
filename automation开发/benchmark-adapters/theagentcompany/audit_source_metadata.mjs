import { createHash } from 'node:crypto';
import { readdir, readFile, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..', '..', '..');
const sourceRoot = path.join(root, '.cache', 'theagentcompany-98b68ef82a47690c316f42fddb05baafaab56851', 'workspaces', 'tasks');
const registryRoot = path.join(root, 'benchmarks', 'theagentcompany', '1.0.0', 'tasks');
const outputPath = path.join(root, 'benchmarks', 'theagentcompany', '1.0.0', 'source-environment-audit.json');
const sha256 = bytes => createHash('sha256').update(bytes).digest('hex');
const folders = (await readdir(sourceRoot, { withFileTypes: true })).filter(item => item.isDirectory()).map(item => item.name).sort();

function matches(text, regex) {
  return [...text.matchAll(regex)].map(match => match[0]);
}

function checkpointWeights(text) {
  const lines = text.split(/\r?\n/);
  return lines.filter(line => /Checkpoint\s*\(/.test(line)).map(line => line.trim());
}

function packageNames(text, manager) {
  const packages = new Set();
  for (const line of text.split(/\r?\n/)) {
    if (!new RegExp(`\\b${manager}\\s+install\\b`, 'i').test(line)) continue;
    const tail = line.split(new RegExp(`\\b${manager}\\s+install\\b`, 'i'))[1] ?? '';
    for (const token of tail.split(/\s+/)) {
      const value = token.replace(/\\$/, '').trim();
      if (!value || value.startsWith('-') || /^[;&|\\]+$/.test(value)) continue;
      packages.add(value.split(/[=@<>]/)[0]);
    }
  }
  return [...packages].sort();
}

function safeDockerSignals(text) {
  const lines = text.split(/\r?\n/);
  return [...new Set(lines.flatMap(line => {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) return [];
    if (/^RUN\b/i.test(trimmed)) {
      if (/pip\s+install/i.test(trimmed)) return ['python_package_install'];
      if (/apt-get\s+install/i.test(trimmed)) return ['os_package_install'];
      if (/sqlite3\b/i.test(trimmed)) return ['database_initialization'];
      if (/curl\b|wget\b/i.test(trimmed)) return ['network_download_during_build'];
      return ['other_build_command'];
    }
    if (/^(?:ENV|ARG)\b/i.test(trimmed)) return [trimmed.split(/\s+/)[0].toUpperCase()];
    if (/^(?:WORKDIR|EXPOSE|USER|ENTRYPOINT|CMD)\b/i.test(trimmed)) return [trimmed.replace(/\s+.*/, '')];
    if (/^(?:COPY|ADD)\b/i.test(trimmed)) return ['asset_copy'];
    if (/^FROM\b/i.test(trimmed)) return ['base_image'];
    return [];
  }))].sort();
}

async function inventoryTree(dir, prefix = '') {
  const rows = [];
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const relative = path.posix.join(prefix, entry.name);
    const absolute = path.join(dir, entry.name);
    if (entry.isDirectory()) rows.push(...await inventoryTree(absolute, relative));
    else if (entry.isFile()) rows.push({ path: relative, size_bytes: (await stat(absolute)).size });
  }
  return rows;
}

const records = [];
for (const taskId of folders) {
  const dir = path.join(sourceRoot, taskId);
  const registry = JSON.parse(await readFile(path.join(registryRoot, `${taskId}.json`), 'utf8'));
  const fileNames = await readdir(dir);
  const read = async name => fileNames.includes(name) ? await readFile(path.join(dir, name), 'utf8') : null;
  const task = await read('task.md') ?? '';
  const dependencies = await read('dependencies.yml') ?? '';
  const dockerfile = await read('Dockerfile') ?? '';
  const makefile = await read('Makefile') ?? '';
  const evaluator = await read('evaluator.py') ?? '';
  const hashRows = {};
  for (const [name, expected] of Object.entries(registry.source_sha256 ?? {})) {
    const bytes = fileNames.includes(name) ? await readFile(path.join(dir, name)) : null;
    const normalizedBytes = bytes ? Buffer.from(bytes.toString('utf8').replace(/\r\n/g, '\n'), 'utf8') : null;
    hashRows[name] = {
      expected_sha256: expected,
      worktree_sha256: bytes ? sha256(bytes) : null,
      normalized_lf_sha256: normalizedBytes ? sha256(normalizedBytes) : null,
      line_ending_normalization: bytes && !bytes.equals(normalizedBytes) ? 'CRLF_to_LF_for_source_hash_comparison' : 'none',
      match: Boolean(normalizedBytes && sha256(normalizedBytes) === expected),
    };
  }
  const taskFiles = (await inventoryTree(dir)).filter(item => !['task.md', 'dependencies.yml', 'Dockerfile', 'Makefile', 'evaluator.py', 'checkpoints.md'].includes(item.path));
  const initializationFiles = taskFiles.filter(item => /(^|\/)(?:pre_init|post_init|populate_data)\.(?:py|sh)$/i.test(item.path));
  const hasNpcScenario = taskFiles.some(item => /(^|\/)scenarios\.json$/i.test(item.path));
  records.push({
    task_id: taskId,
    official_task: registry.included_in_official_task_score === true && registry.is_example_image !== true,
    source_hashes: hashRows,
    source_hashes_all_match: Object.values(hashRows).length > 0 && Object.values(hashRows).every(row => row.match),
    files: fileNames.sort(),
    dependency_file: { raw: dependencies.trim(), services: matches(dependencies, /^\s*-\s*([A-Za-z0-9_-]+)\s*$/gm).map(row => row.replace(/^\s*-\s*/, '').trim()) },
    dockerfile: {
      from: matches(dockerfile, /^\s*FROM\s+.+$/gim),
      python_packages: packageNames(dockerfile, 'pip'),
      os_packages: packageNames(dockerfile, 'apt-get'),
      build_signal_types: safeDockerSignals(dockerfile),
    },
    makefile: {
      targets: matches(makefile, /^[A-Za-z0-9_.-]+\s*:(?:\s|$)/gm).map(row => row.replace(/\s*:\s*$/, '')),
    },
    evaluator: {
      imports: matches(evaluator, /^\s*(?:from\s+[\w.]+\s+import\s+.+|import\s+[\w., ]+)\s*$/gm).map(row => row.trim()),
      grader_functions: matches(evaluator, /^\s*def\s+grade_checkpoint\d+\s*\(/gm).map(row => row.match(/grade_checkpoint\d+/)?.[0]),
      checkpoint_calls: checkpointWeights(evaluator),
      service_or_io_signals: [...new Set(matches(evaluator, /(?:owncloud|gitlab|rocketchat|plane|subprocess|requests\.|httpx\.|open\(|os\.system|trajectory|AgentProfile|LLM|judge)/gi).map(row => row.toLowerCase()))],
      uses_trajectory_argument: /trajectory\s*=/.test(evaluator),
    },
    task_files: taskFiles,
    initialization_files: initializationFiles.map(item => item.path),
    npc_scenario_present: hasNpcScenario,
    semantic_review_status: 'source_metadata_captured_semantic_review_pending',
  });
}

const output = {
  schema_version: '1.0.0',
  benchmark_id: 'theagentcompany',
  benchmark_version: '1.0.0',
  source_commit: '98b68ef82a47690c316f42fddb05baafaab56851',
  source_root: '.cache/theagentcompany-98b68ef82a47690c316f42fddb05baafaab56851/workspaces/tasks',
  generated_at: new Date().toISOString(),
  task_count: records.length,
  official_task_count: records.filter(record => record.official_task).length,
  source_hashes_all_match_count: records.filter(record => record.source_hashes_all_match).length,
  caveat: 'Static source metadata only. This does not run task images, services, init scripts, or evaluators and does not determine product performance.',
  tasks: records,
};
await writeFile(outputPath, `${JSON.stringify(output, null, 2)}\n`, 'utf8');
process.stdout.write(`${outputPath}\ntasks=${output.task_count}; official=${output.official_task_count}; all_registered_source_hashes_match=${output.source_hashes_all_match_count}\n`);
