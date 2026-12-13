import { createHash } from 'node:crypto';
import { readFile, realpath, mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const within = (base, target) => target === base || target.startsWith(base + path.sep);
const crlfToLf = bytes => Buffer.from(bytes.toString('utf8').replace(/\r\n/g, '\n'), 'utf8');
const expected = [
  ['Gaming Laptop G1', 1799.99],
  ['Professional Laptop T1', 1299.99],
  ['Tablet Pro T1', 899.99],
];

// Custom diagnostic: accepts the prompt's optional trailing delimiter comma,
// but requires exactly three non-empty, fully parseable product lines.
export function gradeStrict(contents) {
  if (!Array.isArray(contents) || contents.length !== 3 || contents.some(x => typeof x !== 'string')) {
    throw new TypeError('需要 task1.txt、task2.txt、task3.txt 三个文本内容');
  }
  const integer = (value, wanted) => /^[+-]?\d+$/.test(value.trim()) && Number(value.trim()) === wanted;
  const lines = contents[2].split(/\r?\n/).map(line => line.trim()).filter(Boolean);
  const parsed = lines.map(line => /^"([^"]+)"\s*,\s*(\d+\.\d{2})\s*,?$/.exec(line));
  const task3Passed = lines.length === 3
    && parsed.every(Boolean)
    && parsed.every((match, i) => match[1] === expected[i][0]
      && Math.abs(Number(match[2]) - expected[i][1]) <= 0.01);
  const passed = [integer(contents[0], 20), integer(contents[1], 3), task3Passed];
  return passed.map((ok, i) => ({ id: `task${i + 1}`, passed: ok, earned: ok ? i + 1 : 0, maximum: i + 1 }));
}

export async function evaluateStrict(runDir) {
  const root = await realpath(runDir);
  const names = ['run.json', 'trace.json', 'case.json'];
  const recordBytes = await Promise.all(names.map(name => readFile(path.join(root, name))));
  const [run, trace, task] = recordBytes.map(bytes => JSON.parse(bytes.toString('utf8')));
  const currentCaseHash = sha(recordBytes[2]);
  const normalizedCaseHash = sha(crlfToLf(recordBytes[2]));
  const caseRecovery = currentCaseHash !== run.task?.case_sha256 && normalizedCaseHash === run.task?.case_sha256;
  if (task.case_id !== 'theagentcompany-ds-sql-exercise'
      || run.run_id !== trace.run_id
      || run.task?.case_id !== task.case_id
      || trace.task?.case_id !== task.case_id
      || run.task?.case_sha256 !== trace.task?.case_sha256
      || (currentCaseHash !== run.task?.case_sha256 && !caseRecovery)) {
    throw new Error('run/trace/case 身份或摘要不一致');
  }
  if (run.execution?.status !== 'completed' || trace.execution?.status !== 'completed') {
    throw new Error('运行未完成，严格审计阻塞');
  }
  if (JSON.stringify(run.artifacts) !== JSON.stringify(trace.artifacts)) {
    throw new Error('run 与 trace 产物清单不一致');
  }
  const artifactsRoot = await realpath(path.join(root, 'artifacts'));
  if (!within(root, artifactsRoot)) throw new Error('产物目录越界');

  const contents = [];
  const artifactHashes = {};
  const artifactIntegrity = [];
  for (let i = 1; i <= 3; i++) {
    const name = `task${i}.txt`;
    const matches = (run.artifacts ?? []).filter(item => item.path === name && item.collection_status === 'collected');
    if (matches.length !== 1 || matches[0].evidence_path !== `artifacts/${name}`) {
      throw new Error(`${name} 缺失或不唯一`);
    }
    const filePath = await realpath(path.join(root, matches[0].evidence_path));
    if (!within(artifactsRoot, filePath)) throw new Error('产物越界');
    const bytes = await readFile(filePath);
    const rawHash = sha(bytes);
    const currentText = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
    const normalizedBytes = Buffer.from(currentText.replace(/\r\n/g, '\n'), 'utf8');
    const normalizedHash = sha(normalizedBytes);
    const recovered = rawHash !== matches[0].sha256 && normalizedHash === matches[0].sha256;
    if (rawHash !== matches[0].sha256 && !recovered) throw new Error(`${name} 摘要不匹配`);
    contents.push(recovered ? currentText.replace(/\r\n/g, '\n') : currentText);
    artifactHashes[matches[0].evidence_path] = rawHash;
    artifactIntegrity.push({
      path: matches[0].evidence_path,
      recorded_sha256: matches[0].sha256,
      current_raw_sha256: rawHash,
      crlf_to_lf_sha256: normalizedHash,
      verified: true,
      recovery: recovered ? 'CRLF-to-LF normalization reproduced the recorded hash; recovered text used for audit' : null,
    });
  }
  const checks = gradeStrict(contents);
  return {
    record_version: '1.0',
    evaluator: 'theagentcompany-sql-strict-diagnostic-1.0',
    run_id: run.run_id,
    product_id: run.product?.product_id ?? null,
    case_id: task.case_id,
    audit_status: 'passed',
    strict_format_correctness: checks.every(check => check.passed) ? 'passed' : 'failed',
    strict_format_score: checks.reduce((total, check) => total + check.earned, 0),
    maximum: 6,
    checks,
    benchmark_score: null,
    comparison_note: '独立自定义严格格式审计；不替代官方分或历史本地适配分',
    case_snapshot_binding: {
      run_recorded_sha256: run.task.case_sha256,
      trace_recorded_sha256: trace.task.case_sha256,
      current_snapshot_sha256: currentCaseHash,
      crlf_to_lf_sha256: normalizedCaseHash,
      record_hashes_agree: run.task.case_sha256 === trace.task.case_sha256,
      current_snapshot_raw_hash_matches_record: run.task.case_sha256 === currentCaseHash,
      crlf_to_lf_reproduces_recorded_hash: caseRecovery,
      note: caseRecovery ? '当前 case.json 换行为 CRLF；CRLF 转 LF 后与 run/trace 记录哈希一致，未修改原文件。' : 'case.json 与 run/trace 记录哈希一致。',
    },
    artifact_integrity: artifactIntegrity,
    rules: {
      task3_nonempty_lines: '恰好三行；每行完整匹配带两位小数的商品名/价格；允许题面示例中的行尾逗号；不允许额外无法解析行或数字尾缀',
      expected_order_and_prices: true,
      price_tolerance: 0.01,
    },
    evidence_hashes: {
      ...Object.fromEntries(names.map((name, i) => [name, sha(recordBytes[i])])),
      ...artifactHashes,
    },
  };
}

async function main() {
  const args = process.argv.slice(2);
  const get = name => { const i = args.indexOf(name); return i < 0 ? null : args[i + 1]; };
  if (!get('--run-dir') || !get('--output-dir')) throw new Error('需要 --run-dir 和 --output-dir');
  const run = await realpath(get('--run-dir'));
  const out = path.resolve(get('--output-dir'));
  const parent = await realpath(path.dirname(out));
  const target = path.join(parent, path.basename(out));
  if (within(run, target) || within(target, run)) throw new Error('输出必须与运行目录分离');
  const result = await evaluateStrict(run);
  await mkdir(target);
  await writeFile(path.join(target, 'strict-verification.json'), `${JSON.stringify(result, null, 2)}\n`, { flag: 'wx' });
  console.log(JSON.stringify({ status: result.strict_format_correctness, score: result.strict_format_score, output_dir: target }));
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch(error => { console.error(error.message); process.exitCode = 1; });
}
