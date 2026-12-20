import {readFile, stat} from 'node:fs/promises';
import path from 'node:path';
import {pathToFileURL} from 'node:url';

const secretPath = path.join(process.env.HOME ?? '', '.config', 'harness-eval', 'chatanywhere.key');
const info = await stat(secretPath).catch(() => null);
if (!info?.isFile() || (info.mode & 0o077) !== 0) {
  console.error(JSON.stringify({status: 'blocked', reason: 'protected_credential_file_missing_or_permissions_too_broad'}));
  process.exit(3);
}
const secret = await readFile(secretPath, 'utf8');
if (!secret.trim()) {
  console.error(JSON.stringify({status: 'blocked', reason: 'protected_credential_file_empty'}));
  process.exit(3);
}
if (process.argv[2] === '--credential-status') {
  console.log(JSON.stringify({status: 'ready', source: 'workstation_protected_file', value_recorded: false}));
  process.exit(0);
}

const runner = path.resolve(process.argv[2] ?? '');
const runnerArgs = process.argv.slice(3);
if (!runner || !runnerArgs.length || !['run-codex-conversation-container.mjs', 'run-dsh-conversation-container.mjs'].some(name => runner.endsWith(name))) {
  console.error(JSON.stringify({status: 'blocked', reason: 'expected_versioned_conversation_runner_and_arguments'}));
  process.exit(2);
}
process.env.CHATANYWHERE_API_KEY = secret;
process.argv = [process.argv[0], runner, ...runnerArgs];
await import(pathToFileURL(runner).href);
