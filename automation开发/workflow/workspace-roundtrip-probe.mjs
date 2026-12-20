import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFile, mkdir, mkdtemp, writeFile, copyFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createTransferManifest, verifyTransferManifest } from './workspace-manifest.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const repo = path.resolve(here, '..', '..');
const managed = path.join(repo, 'runs', 'harness-eval-managed');
const helperText = await readFile(path.join(here, 'endpoint-manifest-helper.py'), 'utf8');
const helperB64 = Buffer.from(helperText, 'utf8').toString('base64');
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const shq = value => `'${String(value).replaceAll("'", "'\\''")}'`;

function run(exe, args, { allowFailure = false } = {}) {
  const result = spawnSync(exe, args, { encoding: 'utf8', windowsHide: true, maxBuffer: 10 * 1024 * 1024 });
  const output = `${result.stdout ?? ''}${result.stderr ?? ''}`;
  if (result.error) throw result.error;
  if (!allowFailure && result.status !== 0) throw new Error(`${exe} exit ${result.status}: ${output}`);
  return { status: result.status, output };
}

async function probe({ label, config, alias, remoteRoot, transferId }) {
  if (!/^[A-Za-z0-9._-]+$/.test(transferId)) throw new Error('unsafe synthetic transfer ID');
  const batchId = `synthetic-${transferId}`;
  const localBatch = path.join(managed, 'batches', batchId);
  const packageRoot = path.join(localBatch, 'package');
  const localReturn = path.join(managed, 'results', batchId, 'synthetic', 'instance-01', 'run-01', 'incoming');
  const remotePartial = `${remoteRoot}/inbox/${transferId}.partial`;
  const remotePayload = `${remotePartial}/payload`;
  const remoteFinal = `${remoteRoot}/batches/${batchId}/inputs/instance-01`;
  const remoteResult = `${remoteRoot}/results/${batchId}/synthetic/instance-01/run-01`;

  const probeExisting = run('ssh.exe', ['-F', config, alias, `test ! -e ${shq(remotePartial)} && test ! -e ${shq(remoteFinal)} && test ! -e ${shq(remoteResult)}`]);
  if (probeExisting.status !== 0) throw new Error(`target already exists; refusing to overwrite ${transferId}`);
  await mkdir(path.join(packageRoot, '题包 中文', '文件夹 with spaces'), { recursive: true });
  await writeFile(path.join(packageRoot, '题包 中文', '文件夹 with spaces', 'CRLF 输入.txt'), Buffer.from('line one\r\nline two\r\n', 'utf8'));
  await writeFile(path.join(packageRoot, 'duplicate one.txt'), 'same payload\n');
  await writeFile(path.join(packageRoot, 'duplicate two.txt'), 'same payload\n');
  await writeFile(path.join(packageRoot, 'empty.bin'), Buffer.alloc(0));
  await createTransferManifest(packageRoot, { batchId, transferId, direction: 'local-to-endpoint' });
  const localPackageCheck = await verifyTransferManifest(packageRoot);
  if (localPackageCheck.status !== 'verified') throw new Error(`local source verify failed: ${JSON.stringify(localPackageCheck)}`);

  const tarball = path.join(localBatch, 'package.tar.gz');
  run('tar.exe', ['-czf', tarball, '-C', packageRoot, '.']);
  const archiveBytes = await readFile(tarball);
  const archiveSha = sha(archiveBytes);
  await run('ssh.exe', ['-F', config, alias, `umask 077 && mkdir -m 700 -p ${shq(remotePartial)}`]);
  const remoteArchive = `${remotePartial}/package.tar.gz`;
  const interrupted = path.join(localBatch, 'interrupted.tar.gz');
  await writeFile(interrupted, archiveBytes.subarray(0, Math.max(1, Math.floor(archiveBytes.length / 3))));
  run('scp.exe', ['-F', config, interrupted, `${alias}:${remoteArchive}`]);
  const checkHash = `python3 -c ${shq("import hashlib,sys; print(hashlib.sha256(open(sys.argv[1],'rb').read()).hexdigest())")} ${shq(remoteArchive)}`;
  const interruptedResult = run('ssh.exe', ['-F', config, alias, checkHash]);
  const interruptedSha = interruptedResult.output.trim().split(/\s+/).at(-1);
  if (interruptedSha === archiveSha) throw new Error('truncated upload unexpectedly passed archive hash check');
  run('scp.exe', ['-F', config, tarball, `${alias}:${remoteArchive}`]);
  const recoveredResult = run('ssh.exe', ['-F', config, alias, checkHash]);
  const recoveredSha = recoveredResult.output.trim().split(/\s+/).at(-1);
  if (recoveredSha !== archiveSha) throw new Error(`resume hash mismatch: ${recoveredSha} != ${archiveSha}`);

  const installHelper = `python3 -c ${shq("import base64,pathlib,sys; p=pathlib.Path(sys.argv[1]); p.write_bytes(base64.b64decode(sys.argv[2])); p.chmod(0o600)")} ${shq(`${remotePartial}/verify.py`)} ${helperB64}`;
  await run('ssh.exe', ['-F', config, alias, `python3 -c ${shq("import pathlib,sys; p=pathlib.Path(sys.argv[1]); p.mkdir(mode=0o700,parents=True,exist_ok=False)")} ${shq(remotePayload)} && ${installHelper} && tar -xzf ${shq(remoteArchive)} -C ${shq(remotePayload)}`]);
  const remoteVerify = run('ssh.exe', ['-F', config, alias, `python3 ${shq(`${remotePartial}/verify.py`)} verify ${shq(remotePayload)}`]);
  if (!remoteVerify.output.includes('"status": "verified"')) throw new Error(`remote verify did not pass: ${remoteVerify.output}`);

  const payloadName = '题包 中文/文件夹 with spaces/CRLF 输入.txt';
  const missingCopy = `${remotePartial}/negative-missing`;
  const mismatchCopy = `${remotePartial}/negative-mismatch`;
  await run('ssh.exe', ['-F', config, alias, `cp -R ${shq(remotePayload)} ${shq(missingCopy)} && rm ${shq(`${missingCopy}/${payloadName}`)} && cp -R ${shq(remotePayload)} ${shq(mismatchCopy)} && printf tampered > ${shq(`${mismatchCopy}/${payloadName}`)}`]);
  const missingCheck = run('ssh.exe', ['-F', config, alias, `python3 ${shq(`${remotePartial}/verify.py`)} verify ${shq(missingCopy)}`], { allowFailure: true });
  const mismatchCheck = run('ssh.exe', ['-F', config, alias, `python3 ${shq(`${remotePartial}/verify.py`)} verify ${shq(mismatchCopy)}`], { allowFailure: true });
  if (missingCheck.status === 0 || !missingCheck.output.includes('CRLF')) throw new Error(`missing-file test did not fail as expected: ${missingCheck.output}`);
  if (mismatchCheck.status === 0 || !mismatchCheck.output.includes('CRLF')) throw new Error(`hash-mismatch test did not fail as expected: ${mismatchCheck.output}`);

  const install = `if test -e ${shq(remoteFinal)}; then python3 ${shq(`${remotePartial}/verify.py`)} verify ${shq(remoteFinal)}; else mkdir -p ${shq(path.posix.dirname(remoteFinal))} && mv ${shq(remotePayload)} ${shq(remoteFinal)}; fi`;
  await run('ssh.exe', ['-F', config, alias, install]);
  const duplicateInstall = run('ssh.exe', ['-F', config, alias, install]);
  if (!duplicateInstall.output.includes('"status": "verified"')) throw new Error(`duplicate receive was not idempotently verified: ${duplicateInstall.output}`);

  await run('ssh.exe', ['-F', config, alias, `mkdir -m 700 -p ${shq(remoteResult)} && printf 'synthetic artifact\r\n' > ${shq(`${remoteResult}/artifact.txt`)} && printf '{"synthetic":true,"run_id":"${transferId}"}\n' > ${shq(`${remoteResult}/run.json`)} && python3 ${shq(`${remotePartial}/verify.py`)} manifest ${shq(remoteResult)} ${shq(batchId)} ${shq(`${transferId}-return`)}`]);
  const returnTar = `${remoteResult}/return.tar.gz`;
  await run('ssh.exe', ['-F', config, alias, `tar -czf ${shq(returnTar)} -C ${shq(remoteResult)} TRANSFER-MANIFEST.json artifact.txt run.json`]);
  await mkdir(localReturn, { recursive: true });
  const localReturnTar = path.join(path.dirname(localReturn), 'return-download.tar.gz');
  run('scp.exe', ['-F', config, `${alias}:${returnTar}`, localReturnTar]);
  await run('tar.exe', ['-xzf', localReturnTar, '-C', localReturn]);
  const localReturnCheck = await verifyTransferManifest(localReturn);
  if (localReturnCheck.status !== 'verified') throw new Error(`local return verify failed: ${JSON.stringify(localReturnCheck)}`);
  const archivePath = path.join(managed, 'archive', batchId, 'synthetic', 'instance-01', 'run-01');
  await mkdir(archivePath, { recursive: true });
  await copyFile(path.join(localReturn, 'TRANSFER-MANIFEST.json'), path.join(archivePath, 'TRANSFER-MANIFEST.json'));
  await copyFile(path.join(localReturn, 'artifact.txt'), path.join(archivePath, 'artifact.txt'));
  await copyFile(path.join(localReturn, 'run.json'), path.join(archivePath, 'run.json'));
  const archiveCheck = await verifyTransferManifest(archivePath);
  if (archiveCheck.status !== 'verified') throw new Error(`archive verification failed: ${JSON.stringify(archiveCheck)}`);

  return {
    endpoint: label, host_alias: alias, transfer_id: transferId,
    source_manifest: localPackageCheck, package_sha256: archiveSha,
    interrupted_upload: 'rejected by SHA-256 mismatch; resumed with complete archive',
    remote_verification: remoteVerify.output.trim(),
    remote_negative_tests: { missing_rejected: missingCheck.status !== 0, hash_mismatch_rejected: mismatchCheck.status !== 0 },
    duplicate_receive: 'verified existing content; no overwrite',
    returned_artifact: localReturnCheck,
    local_archive_status: archiveCheck.status,
    paths: { local_batch: localBatch, remote_inbox: remotePartial, remote_batch_input: remoteFinal, remote_result: remoteResult, local_archive: archivePath }
  };
}

const endpoints = [
  { label: 'workstation', config: path.join(repo, 'runs/review/theagentcompany-synthetic-codex-pilot-20261212/ssh-config'), alias: 'harness-eval-cvm204', remoteRoot: '/home/cvm-204/HarnessEval-Execution', transferId: 'w1-infra-20261215-ws-v2' },
  { label: 'mac', config: path.join(repo, 'runs/review/theagentcompany-mac-gui-candidate-pilot-20261213/ssh-config-mac'), alias: 'harness-eval-mac', remoteRoot: '/Users/dlp--test/HarnessEval-Execution', transferId: 'w1-infra-20261215-mac-v2' }
];

const reports = [];
for (const endpoint of endpoints) {
  const result = await probe(endpoint);
  reports.push(result);
  process.stdout.write(`${JSON.stringify(result, null, 2)}\n`);
}
