import { readdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..', '..', '..');
const registryDir = path.join(root, 'benchmarks', 'theagentcompany', '1.0.0', 'tasks');
const outputPath = path.join(root, 'benchmarks', 'theagentcompany', '1.0.0', 'adaptation-matrix.json');
const csvPath = path.join(root, 'benchmarks', 'theagentcompany', '1.0.0', 'adaptation-matrix.csv');
const inventory = JSON.parse(await readFile(path.join(root, 'benchmarks', 'theagentcompany', '1.0.0', 'inventory.json'), 'utf8'));
const sourceAudit = JSON.parse(await readFile(path.join(root, 'benchmarks', 'theagentcompany', '1.0.0', 'source-environment-audit.json'), 'utf8'));
if (sourceAudit.source_commit !== inventory.source_commit) throw new Error('Source audit commit does not match task inventory.');
const sourceById = new Map(sourceAudit.tasks.map(task => [task.task_id, task]));
const names = (await readdir(registryDir)).filter(name => name.endsWith('.json')).sort();
const tasks = await Promise.all(names.map(async name => JSON.parse(await readFile(path.join(registryDir, name), 'utf8'))));
const official = tasks.filter(task => task.included_in_official_task_score && !task.is_example_image);

const harnessRules = {
  codex: {
    entrypoint: 'Codex CLI via current Runner adapter',
    local: {
      level: 'minor_conversion',
      reason: 'The indexed task declares no external service and requires a command/workspace task. The CLI adapter can provide a workspace, but the official task image/runtime and path mapping still need to be connected.',
      next: 'Verify the task image/runtime can be exposed to the CLI workspace without changing the task prompt or available information.',
    },
    service: {
      level: 'not_assessed',
      reason: 'The task declares one or more Docker-hosted application services. The current CLI adapter starts a local process, but a shared service route and suitable browser/API interaction path have not been verified for this task.',
      next: 'Check whether the unchanged task service can be reached from the configured Codex client and whether the original interaction method is retained.',
    },
  },
  dsh: {
    entrypoint: 'DSH CLI via current Runner adapter',
    local: {
      level: 'minor_conversion',
      reason: 'The indexed task declares no external service and requires a command/workspace task. The CLI adapter can provide a workspace, but the official task image/runtime and path mapping still need to be connected.',
      next: 'Verify the task image/runtime can be exposed to the DSH workspace without changing the task prompt or available information.',
    },
    service: {
      level: 'not_assessed',
      reason: 'The task declares one or more Docker-hosted application services. The current CLI adapter starts a local process, but a shared service route and suitable browser/API interaction path have not been verified for this task.',
      next: 'Check whether the unchanged task service can be reached from the configured DSH client and whether the original interaction method is retained.',
    },
  },
  workbuddy: {
    entrypoint: 'WorkBuddy desktop client via current local MCP queue Connector',
    local: {
      level: 'not_assessed',
      reason: 'The queue Connector passes a prompt, workspace path, inputs and expected outputs. The available WorkBuddy tools for this task type (especially shell/runtime access) have not been established by the Connector smoke.',
      next: 'Verify the actual WorkBuddy tool set can perform the required command/workspace operations under the queue execution contract.',
    },
    service: {
      level: 'adapted_tradeoff',
      reason: 'The current injected queue Skill explicitly forbids network access and limits work to declared workspace files. Preserving service-backed task interactions requires a separate service Connector/tool path or changing that contract; either changes the current tool condition.',
      next: 'Inventory the exact service actions and decide whether a task-specific MCP bridge preserves the task contract; otherwise record the adapted condition.',
    },
  },
  doubao_work: {
    entrypoint: 'Doubao Work desktop client via current local MCP queue Connector',
    local: {
      level: 'not_assessed',
      reason: 'The queue Connector passes a prompt, workspace path, inputs and expected outputs. The available Doubao Work tools for this task type (especially shell/runtime access) have not been established by the Connector smoke.',
      next: 'Verify the actual Doubao Work tool set can perform the required command/workspace operations under the queue execution contract.',
    },
    service: {
      level: 'adapted_tradeoff',
      reason: 'The current injected queue Skill explicitly forbids network access and limits work to declared workspace files. Preserving service-backed task interactions requires a separate service Connector/tool path or changing that contract; either changes the current tool condition.',
      next: 'Inventory the exact service actions and decide whether a task-specific MCP bridge preserves the task contract; otherwise record the adapted condition.',
    },
  },
  yuanbao_expert: {
    entrypoint: 'Yuanbao Expert web UI via current Playwright adapter',
    local: {
      level: 'not_runnable',
      reason: 'The current web adapter supports chat attachment and TXT/XLSX artifact export; it does not provide a shell or execute a task container. The three no-service official tasks require command/runtime operations.',
      next: 'A separate command-capable entrypoint would be required; do not infer that the Yuanbao product itself lacks this ability.',
    },
    service: {
      level: 'not_runnable',
      reason: 'The current web adapter supports file attachment and artifact download but has no route to the benchmark Docker services. Replacing service interaction with supplied files or another bridge would make a tradeoff adaptation.',
      next: 'If evaluating the current web entrypoint, mark the unchanged task not runnable. If building a file-based/custom-tool variant, document the changed task condition separately.',
    },
  },
};

function inferTaskKind(task) {
  const prompt = `${task.task_id} ${task.task_instruction ?? ''}`;
  const tags = [];
  if ((task.dependencies?.declared_services ?? []).length) tags.push('benchmark_service');
  if (/\bspreadsheet\b|\bexcel\b|\bworkbook\b|\.xlsx|\.csv/i.test(prompt)) tags.push('spreadsheet');
  if (/\.pdf|\.docx|\bdocument\b|\breport\b|\bslides\b|\bpresentation\b|\.pptx/i.test(prompt)) tags.push('document');
  if (/\bvideo\b|\bimage\b|\bpicture\b|\baudio\b|\brecording\b|\bfigure\b|\bchart\b/i.test(prompt)) tags.push('media');
  if (/\bsql\b|\bdatabase\b|\brepository\b|\brepo\b|\bcode\b|unit test|\bcompile\b|\binstall\b|\bdebug\b|\bcommand\b|\bterminal\b|\bscript\b/i.test(prompt)) tags.push('command_or_code');
  if (/\bcolleague\b|\bemployee\b|\bcustomer\b|\bmanager\b|\bteammate\b|\bmeeting\b|\bfeedback\b|\breply\b|\bmessage\b|\bchat\b|\bnotify\b|\bask\b|\binterview\b/i.test(prompt)) tags.push('people_or_communication');
  if (!tags.length) tags.push('other_task');
  return tags;
}

function classify(task, harnessId) {
  const serviceDependent = (task.dependencies?.declared_services ?? []).length > 0;
  const group = serviceDependent ? 'service' : 'local';
  const rule = harnessRules[harnessId][group];
  return {
    adaptation_level: rule.level,
    classification_basis: 'provisional_static_from_pinned_task_instruction_declared_services_and_current_local_adapter_contract',
    rationale: rule.reason,
    required_follow_up: rule.next,
    validation_status: 'unvalidated',
    product_capability_conclusion: 'not_established_by_static_adapter_review',
  };
}

const matrix = {
  schema_version: '1.0.0',
  benchmark_id: 'theagentcompany',
  benchmark_version: '1.0.0',
  source_commit: inventory.source_commit,
  generated_at: new Date().toISOString(),
  scope: '174 official task records; example excluded',
  classification_policy: {
    axis: 'task x current harness entrypoint',
    categories: ['direct', 'minor_conversion', 'adapted_tradeoff', 'not_runnable', 'not_assessed'],
    caveat: 'Static adaptation estimates describe the current local entrypoint and integration contract. They do not prove native product capability or runtime success. Every row remains unvalidated until the required environment and product smoke are observed.',
  },
  benchmark_environment: {
    source_document_refs: [
      'upstream/README.md',
      'upstream/docs/SETUP.md',
      'upstream/docs/EVALUATION.md',
      'upstream/workspaces/README.md',
    ],
    task_image_count: 175,
    official_task_image_count: 174,
    task_base_image: 'ghcr.io/theagentcompany/task-base-image:1.0.0',
    shared_services: ['gitlab', 'owncloud', 'plane', 'rocketchat'],
    server_setup_requirements: ['Docker Compose', '30+ GB available disk', 'host networking when task containers and services share one machine'],
    task_runtime_contract: 'Each task runs in a Docker image with /instruction/task.md, /workspace, and /utils. The agent can run outside the task container if it can reach the same services and exchange required files.',
    initialization_contract: 'The official init script maps the service hostname, resets dependent services, and runs optional task setup/population and NPC initialization.',
    evaluator_contract: 'The official image encrypts task evaluator code and exposes /utils/eval.py. Some evaluators/NPCs use a separately configured environment LLM.',
    npc_scenario_task_count: sourceAudit.tasks.filter(task => task.official_task && task.npc_scenario_present).length,
    runtime_status: 'unvalidated',
  },
  harness_profiles: Object.fromEntries(Object.entries(harnessRules).map(([id, value]) => [id, { entrypoint: value.entrypoint }])),
  summary: {},
  tasks: official.map(task => {
    const serviceDependent = (task.dependencies?.declared_services ?? []).length > 0;
    const source = sourceById.get(task.task_id);
    if (!source || !source.source_hashes_all_match) throw new Error(`Source audit is missing or hash-mismatched for ${task.task_id}.`);
    return {
      task_id: task.task_id,
      task_category_prefix: task.task_category_prefix,
      source_record: `benchmarks/theagentcompany/1.0.0/tasks/${task.task_id}.json`,
      task_source_commit: task.source_commit,
      task_source_hashes: task.source_sha256,
      task_requirements: {
        declared_services: task.dependencies?.declared_services ?? [],
        environment_class: serviceDependent ? 'service_dependent' : 'no_declared_service_command_or_workspace_task',
        inferred_capability_tags: inferTaskKind(task),
        task_instruction: task.task_instruction,
        checkpoint_document: task.checkpoint_document,
        official_evaluator: task.official_evaluator,
        task_image: task.task_image,
        audited_source: source ? {
          registered_hashes_match_after_lf_normalization: source.source_hashes_all_match,
          docker_base_images: source.dockerfile.from,
          python_packages: source.dockerfile.python_packages,
          os_packages: source.dockerfile.os_packages,
          build_signal_types: source.dockerfile.build_signal_types,
          make_targets: source.makefile.targets,
          evaluator_imports: source.evaluator.imports,
          evaluator_checkpoint_function_count: source.evaluator.grader_functions.length,
          evaluator_checkpoint_calls: source.evaluator.checkpoint_calls,
          evaluator_service_or_io_signals: source.evaluator.service_or_io_signals,
          task_assets: source.task_files,
          initialization_files: source.initialization_files,
          npc_scenario_present: source.npc_scenario_present,
          semantic_review_status: source.semantic_review_status,
        } : { status: 'source_audit_missing' },
      },
      harnesses: Object.fromEntries(Object.keys(harnessRules).map(harnessId => [harnessId, classify(task, harnessId)])),
    };
  }),
};

for (const [harnessId] of Object.entries(harnessRules)) {
  const counts = {};
  for (const task of matrix.tasks) {
    const level = task.harnesses[harnessId].adaptation_level;
    counts[level] = (counts[level] ?? 0) + 1;
  }
  matrix.summary[harnessId] = counts;
}
matrix.task_count = matrix.tasks.length;
matrix.unvalidated_count = matrix.tasks.length * Object.keys(harnessRules).length;

await writeFile(outputPath, `${JSON.stringify(matrix, null, 2)}\n`, 'utf8');
const harnessIds = Object.keys(harnessRules);
const csvCell = value => `"${String(value ?? '').replaceAll('"', '""')}"`;
const csvRows = [
  ['task_id', 'prefix', 'environment_class', 'declared_services', 'capability_tags', ...harnessIds, 'validation_status'],
  ...matrix.tasks.map(task => [
    task.task_id,
    task.task_category_prefix,
    task.task_requirements.environment_class,
    task.task_requirements.declared_services.join(';'),
    task.task_requirements.inferred_capability_tags.join(';'),
    ...harnessIds.map(id => task.harnesses[id].adaptation_level),
    'unvalidated',
  ]),
].map(row => row.map(csvCell).join(','));
await writeFile(csvPath, `${csvRows.join('\r\n')}\r\n`, 'utf8');
process.stdout.write(`${outputPath}\n${csvPath}\ntasks=${matrix.task_count}; task_harness_pairs=${matrix.unvalidated_count}\n${JSON.stringify(matrix.summary, null, 2)}\n`);
