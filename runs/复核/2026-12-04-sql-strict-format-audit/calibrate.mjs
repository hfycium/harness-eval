import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { gradeStrict } from '../../../automation开发/scorers/score-theagentcompany-sql-strict.mjs';

const fixturesPath = new URL('../2026-12-03-sql-source-semantics-comparison/local-calibration.json', import.meta.url);
const officialPath = new URL('../2026-12-03-sql-source-semantics-comparison/official-runtime-results.json', import.meta.url);
const fixtures = JSON.parse(await readFile(fixturesPath, 'utf8'));
const official = JSON.parse(await readFile(officialPath, 'utf8'));
const officialById = new Map(official.results.map(result => [result.id, result]));
const results = fixtures.results.map(fixture => {
  const checks = gradeStrict(fixture.contents);
  const strictScore = checks.reduce((sum, check) => sum + check.earned, 0);
  return {
    id: fixture.id,
    official_score: officialById.get(fixture.id)?.official_runtime_score,
    prior_local_score: fixture.actual_score,
    strict_format_score: strictScore,
    strict_checks: checks,
  };
});
const result = {
  date: '2026-12-04',
  scorer: 'theagentcompany-sql-strict-diagnostic-1.0',
  scope: 'synthetic fixture calibration; official scores remain unchanged',
  scorer_sha256: createHash('sha256').update(await readFile(new URL('../../../automation开发/scorers/score-theagentcompany-sql-strict.mjs', import.meta.url))).digest('hex'),
  results,
};
await writeFile(new URL('./calibration-recovered.json', import.meta.url), `${JSON.stringify(result, null, 2)}\n`, { flag: 'wx' });
console.log(JSON.stringify(results.map(({ id, official_score, strict_format_score }) => ({ id, official_score, strict_format_score })), null, 2));
