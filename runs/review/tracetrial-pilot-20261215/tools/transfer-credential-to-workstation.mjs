// 一次性凭据传输脚本（W3-TRACETRIAL-PILOT-01，用户已批准密钥文件方式）。
// 行为：用项目官方 DPAPI 凭据加载器解密 ChatAnywhere Key（仅内存），
// 通过 SSH stdin 管道写入工作站 cvm-204 的受限文件（umask 077 + chmod 600），
// 校验双端 SHA-256 一致。密钥不写入对话、不落本机磁盘、不进入命令行参数。
import {spawn} from 'node:child_process';
import {createHash} from 'node:crypto';
import path from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';
import os from 'node:os';

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..', '..');
const {loadChatAnywhereCredentialForRun, clearLoadedChatAnywhereCredential} = await import(
  pathToFileURL(path.join(projectRoot, 'automation开发', 'runner', 'chatanywhere-credential.mjs')).href);

const credential = await loadChatAnywhereCredentialForRun(
  ['run', '--harness', 'codex', '--config', 'automation开发/configs/codex-chatanywhere.example.json']);
if (!credential.loaded) {
  console.error(JSON.stringify({status: 'blocked', reason: 'credential_unavailable', source: credential.source}));
  process.exit(3);
}
const key = process.env.CHATANYWHERE_API_KEY ?? '';
clearLoadedChatAnywhereCredential(credential);
if (!key) {
  console.error(JSON.stringify({status: 'blocked', reason: 'credential_empty'}));
  process.exit(3);
}
const localSha = createHash('sha256').update(key, 'utf8').digest('hex');

const sshArgs = [
  '-i', path.join(os.homedir(), '.ssh', 'id_ed25519'),
  '-o', 'IdentitiesOnly=yes', '-o', 'BatchMode=yes', '-o', 'StrictHostKeyChecking=yes',
  'cvm-204@10.108.2.65',
  'umask 077; mkdir -p ~/.config/harness-eval && cat > ~/.config/harness-eval/chatanywhere.key && chmod 600 ~/.config/harness-eval/chatanywhere.key && sha256sum ~/.config/harness-eval/chatanywhere.key',
];
const child = spawn('ssh', sshArgs, {stdio: ['pipe', 'pipe', 'pipe']});
child.stdin.write(key);
child.stdin.end();
let out = '', err = '';
child.stdout.on('data', d => out += d);
child.stderr.on('data', d => err += d);
child.on('close', code => {
  const remoteLine = out.trim().split('\n').find(l => l.includes('chatanywhere.key'));
  const remoteSha = remoteLine ? remoteLine.split(/\s+/)[0] : null;
  console.log(JSON.stringify({
    status: code === 0 && remoteSha === localSha ? 'transferred' : 'failed',
    exit_code: code,
    sha256_match: remoteSha === localSha,
    key_length: key.length,
    remote_path: '~/.config/harness-eval/chatanywhere.key',
    value_recorded: false,
    stderr_tail: err.slice(-200),
  }, null, 2));
  process.exit(code === 0 && remoteSha === localSha ? 0 : 1);
});
