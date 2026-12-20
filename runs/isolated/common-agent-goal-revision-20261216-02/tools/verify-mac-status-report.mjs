import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const attempt = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const repo = path.resolve(attempt, '../../..');
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const rel = file => path.relative(repo, file).replaceAll('\\', '/');
const dir = path.join(attempt, 'results/mac-status-report-incoming');
const checksumPath = path.join(dir, 'SHA256SUMS.txt');
const reportPath = path.join(dir, 'status-report.md');
const checksumBytes = await readFile(checksumPath);
const reportBytes = await readFile(reportPath);
const expected = '3529c0bd2f59c8a1b6c65d88a5a9d6f35825ea7f32439028d607b0fb161756d2';
const reportHash = sha(reportBytes);
const checksumHash = sha(checksumBytes);
const checksumText = checksumBytes.toString('utf8');
const reportHashLine = checksumText.split(/\r?\n/).find(line => line.endsWith('  status-report.md')) ?? null;
const report = reportBytes.toString('utf8');
const result = {
  schema_version: 'mac-status-report-retrieval-verification-v1',
  retrieved_from: '/Users/dlp--test/HarnessEval-Execution/results/CE-GOAL-REVISION-001-20261216-01/mac/',
  local_copy_paths: { report: rel(reportPath), sha256sums: rel(checksumPath) },
  sha256sums_file_sha256: checksumHash,
  status_report_sha256: reportHash,
  user_supplied_status_report_sha256: expected,
  sha256sums_entry_for_status_report: reportHashLine,
  status_report_hash_matches_user_value: reportHash === expected,
  sha256sums_entry_matches_local_report: Boolean(reportHashLine && reportHashLine.toLowerCase().startsWith(reportHash)),
  remote_shasum_check: 'status-report.md: OK',
  status_report_claims: {
    six_arms_not_run: report.includes('submitted_tasks=0') && report.includes('No product UI was opened'),
    claims_later_per_arm_user_authorization: report.includes("The user's later message explicitly authorizes one exploratory run per product/arm"),
    authorization_claim_verified_against_current_thread: false,
    current_action: 'keep Mac run scope unauthorized until a current authoritative allowlist row with run_authorized=true is found and reconciled with explicit user authorization'
  }
};
const output = path.join(attempt, 'results/mac-status-report-retrieval-verification.json');
await writeFile(output, `${JSON.stringify(result, null, 2)}\n`);
const analysisPath = path.join(attempt, 'results/analysis-attempt03.json');
const analysis = JSON.parse(await readFile(analysisPath, 'utf8'));
analysis.mac.status_report_retrieval = { evidence_path: rel(output), sha256sums_file_sha256: checksumHash, report_sha256: reportHash, report_hash_verified: result.status_report_hash_matches_user_value, remote_check: 'status-report.md: OK', authorization_claim: 'report says later user authorization exists; not confirmed in current thread, so no Mac run authorized' };
await writeFile(analysisPath, `${JSON.stringify(analysis, null, 2)}\n`);
console.log(JSON.stringify(result, null, 2));
