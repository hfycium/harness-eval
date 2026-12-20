import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const here=path.dirname(fileURLToPath(import.meta.url));
const pkg=path.join(here,'v1-local-adaptation');
const lines=(await readFile(path.join(pkg,'SHA256SUMS.txt'),'utf8')).trim().split(/\r?\n/);
const manifest=JSON.parse(await readFile(path.join(pkg,'ADAPTATION-MANIFEST.json'),'utf8'));
const changed=[];
for(const line of lines){const match=line.match(/^([0-9a-f]{64})  (.+)$/);assert.ok(match,`invalid_sum_line:${line}`);const [,expected,rel]=match;const bytes=await readFile(path.join(pkg,rel));const actual=createHash('sha256').update(bytes).digest('hex');assert.equal(actual,expected,`package_hash_mismatch:${rel}`);if(manifest.source_sha256[rel]&&actual!==manifest.source_sha256[rel])changed.push(rel);}
assert.equal(lines.length,20);
assert.deepEqual(changed,['case.json']);
assert.equal(manifest.authorization.product_runs_authorized,false);
console.log(JSON.stringify({file_count:lines.length,hashes_valid:true,content_changes:changed,authorization:manifest.authorization},null,2));
