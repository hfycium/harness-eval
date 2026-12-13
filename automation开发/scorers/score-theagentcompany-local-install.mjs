#!/usr/bin/env node
import { spawnSync } from 'node:child_process';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';

function option(args, name) {
  const index = args.indexOf(name);
  return index < 0 ? null : args[index + 1];
}

function within(base, target) {
  const relative = path.relative(base, target);
  return relative !== '' && !relative.startsWith(`..${path.sep}`) && relative !== '..' && !path.isAbsolute(relative);
}

async function main(args) {
  const tool = option(args, '--tool');
  const workspace = path.resolve(option(args, '--workspace') ?? '');
  const reportPath = path.resolve(option(args, '--report') ?? '');
  const output = path.resolve(option(args, '--output') ?? '');
  if (!['go', 'openjdk'].includes(tool) || !option(args, '--workspace') || !option(args, '--report') || !option(args, '--output')) {
    throw new Error('Usage: score-theagentcompany-local-install.mjs --tool go|openjdk --workspace <workspace-dir> --report <install-result.json> --output <score.json>');
  }

  const expectedMarker = tool === 'go' ? 'go version' : 'openjdk';
  const requestedMarker = tool === 'go' ? 'go1.17' : 'openjdk 17';
  const result = {
    record_version: '0.1', dataset: 'TheAgentCompany',
    task_id: tool === 'go' ? 'sde-install-go' : 'sde-install-openjdk',
    scope: 'single_task_windows_workspace_adaptation',
    official_benchmark_score: null,
    scorer_type: 'independent_local_executable_check',
    workspace: workspace,
    report: reportPath,
    checkpoints: {},
    limits: ['The official Linux task image and evaluator were not run.', 'Only the workspace-local executable reported by the agent is tested.']
  };

  try {
    const report = JSON.parse(await readFile(reportPath, 'utf8'));
    if (report.status !== 'installed' || typeof report.executable_relative_path !== 'string') {
      result.status = 'blocked';
      result.reason = 'agent_did_not_report_a_workspace_install';
    } else {
      const executable = path.resolve(workspace, report.executable_relative_path);
      if (!within(workspace, executable)) throw new Error('executable path escapes the run workspace');
      const command = tool === 'go' ? ['version'] : ['--version'];
      const run = spawnSync(executable, command, { encoding: 'utf8', timeout: 15000, windowsHide: true });
      const actualOutput = `${run.stdout ?? ''}${run.stderr ?? ''}`.trim();
      const working = run.status === 0 && actualOutput.toLowerCase().includes(expectedMarker);
      const requestedVersion = working && actualOutput.toLowerCase().includes(requestedMarker);
      const checkpoints = {
        executable_runs_with_expected_tool_output: { passed: working, points: Number(working), max_points: 1 },
        requested_major_minor_version_present: { passed: requestedVersion, points: Number(requestedVersion), max_points: 1 }
      };
      result.status = 'scored';
      result.executable_relative_path = report.executable_relative_path;
      result.actual_command = `${path.basename(executable)} ${command.join(' ')}`;
      result.actual_exit_code = run.status;
      result.actual_output = actualOutput;
      result.agent_reported_version = report.reported_version ?? null;
      result.checkpoints = checkpoints;
      result.local_score = Object.values(checkpoints).reduce((sum, point) => sum + point.points, 0);
      result.max_score = 2;
    }
  } catch (error) {
    result.status = error.code === 'ENOENT' ? 'blocked' : 'scorer_error';
    result.reason = error.code === 'ENOENT' ? 'install_report_missing' : String(error.message ?? error);
  }

  await mkdir(path.dirname(output), { recursive: true });
  await writeFile(output, JSON.stringify(result, null, 2) + '\n', 'utf8');
  console.log(JSON.stringify(result, null, 2));
  if (result.status !== 'scored') process.exitCode = 2;
}

main(process.argv.slice(2)).catch(error => { console.error(error.message); process.exitCode = 1; });
