import {createHash} from 'node:crypto';
import {readdir, readFile, stat, writeFile} from 'node:fs/promises';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
const root = process.cwd();
const runDir = path.join(root, 'runs', 'isolated', 'codex-container-2026-12-06T040529-419Z');
const credentialModule = await import(pathToFileURL(path.join(root, 'automation开发', 'runner', 'chatanywhere-credential.mjs')).href);
const credential = await credentialModule.loadChatAnywhereCredentialForRun(['run', '--harness', 'codex', '--config', 'automation开发/configs/codex-chatanywhere.example.json']);
const key = process.env.CHATANYWHERE_API_KEY ?? '';
if (!key) {
  console.log(JSON.stringify({status: 'credential_unavailable_for_scan', credential_source: credential.source}));
  process.exit(2);
}
async function files(dir) {
  const out = [];
  for (const ent of await readdir(dir, {withFileTypes: true})) {
    const full = path.join(dir, ent.name);
    if (ent.isDirectory()) out.push(...await files(full));
    else if (ent.isFile()) out.push(full);
  }
  return out;
}
const checked = [];
for (const file of await files(runDir)) {
  const info = await stat(file);
  const raw = await readFile(file);
  checked.push({path: path.relative(root, file).replaceAll('\\', '/'), size_bytes: info.size, sha256: createHash('sha256').update(raw).digest('hex'), contains_rotated_credential: raw.includes(Buffer.from(key, 'utf8'))});
}
credentialModule.clearLoadedChatAnywhereCredential(credential);
const result = {run_id: path.basename(runDir), scan_method: 'exact DPAPI credential byte comparison; value not emitted', credential_values_included: false, files_scanned: checked.length, matches: checked.filter(x => x.contains_rotated_credential).length, files: checked};
await writeFile(path.join(root, 'runs', 'review', 'codex-credential-isolation-2026-12-06', 'archive-secret-scan.json'), JSON.stringify(result, null, 2) + '\n', 'utf8');
console.log(JSON.stringify({run_id: result.run_id, files_scanned: result.files_scanned, matches: result.matches, credential_values_included: false}));


