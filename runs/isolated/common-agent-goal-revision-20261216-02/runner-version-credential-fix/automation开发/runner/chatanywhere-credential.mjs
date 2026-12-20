import { readFile, stat } from 'node:fs/promises';
import path from 'node:path';

function valueAfter(args, name) {
  const index = args.indexOf(name);
  return index < 0 ? null : args[index + 1] ?? null;
}

async function selectedCodexChatAnywhereMode(args) {
  if (args[0] !== 'run' || valueAfter(args, '--harness') !== 'codex') return false;
  const config = valueAfter(args, '--config');
  if (!config || !config.includes('codex-chatanywhere')) return false;
  return true;
}

export async function loadChatAnywhereCredentialForRun(args) {
  if (!await selectedCodexChatAnywhereMode(args)) return { loaded: false, source: 'none' };

  const inherited = process.env.CHATANYWHERE_API_KEY;
  if (inherited) return { loaded: true, source: 'workstation_environment' };

  const home = process.env.HOME;
  if (!home || typeof process.getuid !== 'function') return { loaded: false, source: 'none' };
  const credentialPath = path.join(home, '.config', 'harness-eval', 'chatanywhere.key');
  try {
    const info = await stat(credentialPath);
    if (!info.isFile() || info.uid !== process.getuid() || (info.mode & 0o077) !== 0) {
      return { loaded: false, source: 'none' };
    }
    const key = (await readFile(credentialPath, 'utf8')).trim();
    if (!key) return { loaded: false, source: 'none' };
    process.env.CHATANYWHERE_API_KEY = key;
    process.env.HARNESS_EVAL_CHATANYWHERE_CREDENTIAL_SOURCE = 'protected_workstation_file';
    return { loaded: true, source: 'protected_workstation_file' };
  } catch {
    return { loaded: false, source: 'none' };
  }
}

export function clearLoadedChatAnywhereCredential(result) {
  if (result?.loaded) {
    delete process.env.CHATANYWHERE_API_KEY;
    delete process.env.HARNESS_EVAL_CHATANYWHERE_CREDENTIAL_SOURCE;
  }
}
