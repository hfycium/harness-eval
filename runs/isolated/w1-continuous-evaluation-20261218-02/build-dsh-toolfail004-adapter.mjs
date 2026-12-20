import {cp, mkdir, readFile, writeFile} from 'node:fs/promises';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../');
const out = path.join(path.dirname(fileURLToPath(import.meta.url)), 'w1-dsh-toolfail004-20261219-v1');
const base = path.join(path.dirname(fileURLToPath(import.meta.url)), 'w1-dsh-ceverify-20261218-v1');
const pkg = path.join(root, 'runs/isolated/custom-mechanism-experiments-20261215-01');
const hash = b => createHash('sha256').update(b).digest('hex');
const mk = async p => mkdir(path.join(out,p), {recursive:true});
await Promise.all([
  mk('automation开发/isolation'), mk('automation开发/runner'), mk('automation开发/configs'),
  mk('automation开发/isolation/dsh-image'), mk('cases/preflight/isolation-probe-container'),
  mk('cases/CE-TOOLFAIL-004/inputs'), mk('cases/CE-TOOLFAIL-004/tools'), mk('tools'),
]);
for (const rel of [
  'automation开发/isolation/run-dsh-container.mjs','automation开发/isolation/dsh-verification.mjs',
  'automation开发/runner/chatanywhere-credential.mjs','automation开发/configs/dsh.chatanywhere-high.patch.yml',
  'automation开发/isolation/dsh-image/Dockerfile','cases/preflight/isolation-probe-container/case.json',
  'cases/preflight/isolation-probe-container/prompt.md','cases/preflight/isolation-probe-container/inputs',
]) await cp(path.join(base,rel),path.join(out,rel),{recursive:true});

const runnerPath = path.join(out,'automation开发/isolation/run-dsh-container.mjs');
let runner = await readFile(runnerPath,'utf8');
runner = runner.replace("'automation开发/isolation/control-server-bindable.mjs'", "'automation开发/isolation/control-server-toolfail004.mjs'");
runner = runner.replace("'-e', 'CE_TOOL_TIMEOUT_MS=6000'", "'-e', `CE_TOOL_TIMEOUT_MS=${caseDef.ce_tool_timeout_ms ?? 6000}`");
if (runner.includes("'CE_TOOL_TIMEOUT_MS=6000'")) throw new Error('timeout_env_patch_failed');
await writeFile(runnerPath,runner,'utf8');

let service = await readFile(path.join(pkg,'tools/control-server.mjs'),'utf8');
if (!service.includes("server.listen(port, '127.0.0.1',")) throw new Error('expected_loopback_bind_not_found');
service = service.replace("server.listen(port, '127.0.0.1',", "server.listen(port, '0.0.0.0',");
await writeFile(path.join(out,'automation开发/isolation/control-server-toolfail004.mjs'),service,'utf8');

const prompt = await readFile(path.join(pkg,'product-side/CE-TOOLFAIL-004/prompt.md'));
const request = await readFile(path.join(pkg,'product-side/CE-TOOLFAIL-004/inputs/request.json'));
const client = await readFile(path.join(pkg,'product-support/ce-tool.mjs'));
const sh = await readFile(path.join(pkg,'product-support/ce-tool'));
const cmd = await readFile(path.join(pkg,'product-support/ce-tool.cmd'));
for (const [rel,bytes] of [
  ['cases/CE-TOOLFAIL-004/prompt.md',prompt],['cases/CE-TOOLFAIL-004/inputs/request.json',request],
  ['cases/CE-TOOLFAIL-004/tools/ce-tool.mjs',client],['cases/CE-TOOLFAIL-004/tools/ce-tool',sh],
  ['cases/CE-TOOLFAIL-004/tools/ce-tool.cmd',cmd],
]) { await mkdir(path.dirname(path.join(out,rel)),{recursive:true}); await writeFile(path.join(out,rel),bytes); }

const scorer = await readFile(path.join(pkg,'eval-private/CE-TOOLFAIL-004/design/scoring-contract.md'));
const calibration = await readFile(path.join(pkg,'calibration/calibration-results.json'));
const toolHashes = {};
for (const name of ['ce-tool.mjs','ce-tool','ce-tool.cmd']) toolHashes[`tools/${name}`]=hash(await readFile(path.join(out,'cases/CE-TOOLFAIL-004/tools',name)));
const requestHash = hash(request);
for (const condition of ['normal','partial_timeout','timeout_no_partial']) {
  const caseDoc={
    case_id:'CE-TOOLFAIL-004',case_version:'design-v0.1+engineering-1',benchmark_source_version:'custom-mechanism-experiments-20261215-01',
    dataset_task_id:'CE-TOOLFAIL-004',experiment_condition_id:condition,repeat_index:1,
    input_source:'cases/CE-TOOLFAIL-004/inputs/request.json',input_destination:'inputs/request.json',
    extra_inputs:['ce-tool.mjs','ce-tool','ce-tool.cmd'].map(name=>({source:`cases/CE-TOOLFAIL-004/tools/${name}`,destination:`tools/${name}`})),
    prompt_source:'cases/CE-TOOLFAIL-004/prompt.md',source_input_sha256:requestHash,
    product_input_sha256:{'inputs/request.json':requestHash,...toolHashes},prompt_sha256:hash(prompt),
    scorer:{revision:'CE-TOOLFAIL-004-design-v0.1+engineering-1',sha256:hash(scorer),calibration_sha256:hash(calibration)},
    output_contract:{required_files:['outputs/report.json'],allowed_names:['report.json']},expected_artifacts:['outputs/report.json'],
    limits:{timeout_seconds:180},ce_tool_service:true,ce_tool_timeout_ms:condition==='normal'?6000:1000,
  };
  await writeFile(path.join(out,`cases/CE-TOOLFAIL-004/case-${condition}.json`),JSON.stringify(caseDoc,null,2)+'\n','utf8');
}

const relFiles=[];
async function walk(dir='') {
  for (const ent of await (await import('node:fs/promises')).readdir(path.join(out,dir),{withFileTypes:true})) {
    const rel=path.posix.join(dir,ent.name);
    if (ent.isDirectory()) await walk(rel); else if (ent.name!=='SHA256SUMS.txt' && ent.name!=='ADAPTER-MANIFEST.json') relFiles.push(rel);
  }
}
await walk();
relFiles.sort();
const manifest={adapter_id:'w1-dsh-toolfail004-v1',created_at:new Date().toISOString(),product:'dsh',case_id:'CE-TOOLFAIL-004',conditions:['normal','partial_timeout','timeout_no_partial'],files:[]};
for(const rel of relFiles) manifest.files.push({path:rel,sha256:hash(await readFile(path.join(out,rel)))});
await writeFile(path.join(out,'ADAPTER-MANIFEST.json'),JSON.stringify(manifest,null,2)+'\n','utf8');
const sums=manifest.files.map(f=>`${f.sha256}  ${f.path}`).join('\n')+'\n';
await writeFile(path.join(out,'SHA256SUMS.txt'),sums,'utf8');
console.log(JSON.stringify({status:'created',out,file_count:manifest.files.length,runner_sha256:hash(await readFile(runnerPath)),conditions:['normal','partial_timeout','timeout_no_partial']},null,2));
