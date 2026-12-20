import { createHash } from 'node:crypto';
import { createReadStream } from 'node:fs';
import { lstat, mkdir, readFile, readdir, realpath, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const MANIFEST_NAME = 'TRANSFER-MANIFEST.json';

function safeRelative(relativePath) {
  const posix = relativePath.replaceAll('\\', '/');
  if (!posix || posix.startsWith('/') || posix.split('/').some(part => !part || part === '.' || part === '..')) throw new Error(`unsafe relative path: ${relativePath}`);
  return posix;
}

async function digestFile(filePath) {
  const hash = createHash('sha256');
  for await (const chunk of createReadStream(filePath)) hash.update(chunk);
  return hash.digest('hex');
}

async function payloadEntries(root) {
  const files = [];
  async function walk(dir) {
    const children = await readdir(dir, { withFileTypes: true });
    children.sort((a, b) => a.name < b.name ? -1 : a.name > b.name ? 1 : 0);
    for (const child of children) {
      const full = path.join(dir, child.name);
      const relative = safeRelative(path.relative(root, full));
      const info = await lstat(full);
      if (info.isSymbolicLink()) throw new Error(`symbolic links are not allowed: ${relative}`);
      if (info.isDirectory()) { await walk(full); continue; }
      if (!info.isFile()) throw new Error(`non-regular file is not allowed: ${relative}`);
      if (relative === MANIFEST_NAME) continue;
      const afterHash = await digestFile(full);
      const after = await lstat(full);
      if (!after.isFile() || after.size !== info.size || after.mtimeMs !== info.mtimeMs) throw new Error(`file changed while hashing: ${relative}`);
      files.push({ path: relative, size_bytes: info.size, sha256: afterHash });
    }
  }
  await walk(root);
  return files;
}

export async function createTransferManifest(rootPath, { batchId, transferId, direction = 'unspecified' } = {}) {
  const root = await realpath(rootPath);
  const files = await payloadEntries(root);
  if (!files.length) throw new Error('refusing to manifest an empty package');
  const manifest = {
    schema_version: '1.0.0',
    batch_id: batchId ?? null,
    transfer_id: transferId ?? null,
    direction,
    created_at: new Date().toISOString(),
    file_count: files.length,
    files
  };
  await writeFile(path.join(root, MANIFEST_NAME), `${JSON.stringify(manifest, null, 2)}\n`, { flag: 'wx' });
  return manifest;
}

export async function verifyTransferManifest(rootPath) {
  const root = await realpath(rootPath);
  const manifestPath = path.join(root, MANIFEST_NAME);
  const manifest = JSON.parse(await readFile(manifestPath, 'utf8').then(value => value.replace(/^\uFEFF/, '')));
  if (manifest.schema_version !== '1.0.0' || !Array.isArray(manifest.files)) throw new Error('unsupported or malformed transfer manifest');
  const listed = new Map();
  for (const entry of manifest.files) {
    const relative = safeRelative(entry.path);
    if (listed.has(relative)) throw new Error(`duplicate manifest path: ${relative}`);
    if (!Number.isSafeInteger(entry.size_bytes) || entry.size_bytes < 0 || !/^[a-f0-9]{64}$/.test(entry.sha256)) throw new Error(`invalid manifest entry: ${relative}`);
    listed.set(relative, entry);
  }
  const actualFiles = await payloadEntries(root);
  const actual = new Map(actualFiles.map(entry => [entry.path, entry]));
  const missing = [...listed.keys()].filter(file => !actual.has(file));
  const unexpected = [...actual.keys()].filter(file => !listed.has(file));
  const mismatched = [...listed.keys()].filter(file => actual.has(file) && (listed.get(file).size_bytes !== actual.get(file).size_bytes || listed.get(file).sha256 !== actual.get(file).sha256));
  return {
    status: missing.length || unexpected.length || mismatched.length ? 'failed' : 'verified',
    batch_id: manifest.batch_id ?? null,
    transfer_id: manifest.transfer_id ?? null,
    declared_file_count: listed.size,
    observed_file_count: actual.size,
    missing, unexpected, mismatched
  };
}

async function main(argv) {
  const [command, rootPath, ...args] = argv;
  if (!['manifest', 'verify'].includes(command) || !rootPath) throw new Error('usage: node workspace-manifest.mjs <manifest|verify> <directory> [--batch-id ID --transfer-id ID --direction local-to-endpoint|endpoint-to-local]');
  if (command === 'manifest') {
    const readFlag = name => { const index = args.indexOf(name); return index >= 0 ? args[index + 1] : undefined; };
    const result = await createTransferManifest(rootPath, { batchId: readFlag('--batch-id'), transferId: readFlag('--transfer-id'), direction: readFlag('--direction') || 'unspecified' });
    process.stdout.write(`${JSON.stringify({ status: 'created', manifest: path.join(await realpath(rootPath), MANIFEST_NAME), file_count: result.file_count }, null, 2)}\n`);
    return;
  }
  const result = await verifyTransferManifest(rootPath);
  process.stdout.write(`${JSON.stringify(result, null, 2)}\n`);
  if (result.status !== 'verified') process.exitCode = 1;
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url))) {
  main(process.argv.slice(2)).catch(error => { console.error(error.message); process.exitCode = 2; });
}
