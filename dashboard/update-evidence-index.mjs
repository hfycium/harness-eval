import {mkdtemp,mkdir,readFile,rm,writeFile} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {build} from '../automation开发/runner/build-spreadsheetbench-evidence-report.mjs';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const getArg = name => {
  const index = args.indexOf(name);
  return index < 0 ? null : args[index + 1];
};
const runsDir = path.resolve(repoRoot, getArg('--runs-dir') ?? 'runs/自动化');
const scoresDir = path.resolve(repoRoot, getArg('--scores-dir') ?? 'runs/review');
const cacheRoot = path.join(repoRoot, '.cache');
const outputFile = path.join(repoRoot, 'dashboard', 'evidence-index.json');
await mkdir(cacheRoot, { recursive: true });
const stagingDir = await mkdtemp(path.join(cacheRoot, 'dashboard-evidence-index-'));

try {
  const result = await build({ runsDir, scoresDir, outputDir: stagingDir });
  const payload = JSON.parse(await readFile(path.join(stagingDir, 'evidence-index.json'), 'utf8'));
  if (!Array.isArray(payload.records) || payload.record_count !== result.record_count) {
    throw new Error('证据索引结构或记录数校验失败；未更新面板索引。');
  }
  payload.run_id_duplicates = result.run_id_duplicates;
  await writeFile(outputFile, `${JSON.stringify(payload, null, 2)}\n`, 'utf8');
  console.log(JSON.stringify({
    output: path.relative(repoRoot, outputFile).replaceAll(path.sep, '/'),
    record_count: result.record_count,
    duplicate_run_ids: result.run_id_duplicates,
    curated_scores_changed: false,
    manual_annotations_changed: false,
  }, null, 2));
} finally {
  const resolvedCache = path.resolve(cacheRoot);
  const resolvedStaging = path.resolve(stagingDir);
  if (!resolvedStaging.startsWith(`${resolvedCache}${path.sep}`)) {
    throw new Error('拒绝清理工作区以外的临时目录。');
  }
  await rm(resolvedStaging, { recursive: true, force: true });
}
