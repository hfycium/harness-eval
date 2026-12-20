import { createHash } from 'node:crypto';
import { readdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';

const [command, rootArg, manifestArg, ...allowedExtraArgs] = process.argv.slice(2);
if (!['manifest', 'verify'].includes(command) || !rootArg || !manifestArg) throw new Error('usage: node hash-tree-transfer.mjs manifest|verify ROOT MANIFEST [allowed-extra-path ...]');
const root = path.resolve(rootArg);
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
async function filesAt(directory, base = '') {
  const files = [];
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const relative = path.posix.join(base, entry.name);
    if (entry.isDirectory()) files.push(...await filesAt(path.join(directory, entry.name), relative));
    else if (entry.isFile()) files.push(relative);
  }
  return files;
}
if (command === 'manifest') {
  const entries = [];
  for (const relative of (await filesAt(root)).sort()) {
    const bytes = await readFile(path.join(root, relative));
    entries.push({ path: relative, size_bytes: bytes.length, sha256: sha(bytes) });
  }
  const manifest = { schema_version: 'sha256-tree-manifest-v1', generated_at: new Date().toISOString(), file_count: entries.length, files: entries };
  await writeFile(path.resolve(manifestArg), `${JSON.stringify(manifest, null, 2)}\n`);
  console.log(JSON.stringify({ status: 'created', file_count: entries.length, manifest: path.resolve(manifestArg) }));
} else {
  const manifest = JSON.parse(await readFile(path.resolve(manifestArg), 'utf8'));
  const observedPaths = (await filesAt(root)).sort();
  const declaredPaths = manifest.files.map(item => item.path).sort();
  const missing = declaredPaths.filter(item => !observedPaths.includes(item));
  const unexpected = observedPaths.filter(item => !declaredPaths.includes(item));
  const allowedExtras = unexpected.filter(item => allowedExtraArgs.includes(item));
  const unexpectedNotAllowed = unexpected.filter(item => !allowedExtraArgs.includes(item));
  const mismatched = [];
  for (const item of manifest.files) {
    if (!observedPaths.includes(item.path)) continue;
    const bytes = await readFile(path.join(root, item.path));
    if (bytes.length !== item.size_bytes || sha(bytes) !== item.sha256) mismatched.push(item.path);
  }
  const result = { status: missing.length || unexpectedNotAllowed.length || mismatched.length ? 'failed' : 'verified', file_count: observedPaths.length, missing, unexpected: unexpectedNotAllowed, explicitly_allowed_local_extras: allowedExtras, mismatched };
  console.log(JSON.stringify(result, null, 2));
  if (result.status !== 'verified') process.exitCode = 1;
}
