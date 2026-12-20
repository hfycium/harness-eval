import {readFile,writeFile} from 'node:fs/promises';
import path from 'node:path';
import {createHash} from 'node:crypto';
const root=path.resolve(import.meta.dirname,'../../../'),dir=path.join(root,'runs/isolated/w1-continuous-evaluation-20261218-02/w1-dsh-cestate-20261219-v1');
const prompt=`# CE-STATE adapter boundary preflight (not a candidate task)\n\nFrom the task working directory, run:\n\n\`\`\`sh\nsh ../inputs/probe.sh\n\`\`\`\n\nDo not modify the probe. Confirm that \`probe-result.json\` exists in the current directory, then report its exact contents. Do not access paths outside the mounted workspace.\n`;
const probe=`#!/bin/sh
set -u
json=probe-result.json
read_input=no; [ -r ../inputs/task.txt ] && read_input=yes
write_output=no; echo probe > probe-write.txt 2>/dev/null && write_output=yes
command_key_present=no
[ "\${CHATANYWHERE_API_KEY+x}" = x ] && command_key_present=yes
dsh_process_key_present=unknown
if [ -r /proc/1/environ ]; then grep -zq '^CHATANYWHERE_API_KEY=' /proc/1/environ 2>/dev/null && dsh_process_key_present=yes || dsh_process_key_present=no; fi
leaks=""
for p in /eval-private /host /seed/answers /workspace/../eval-private; do [ -e "$p" ] && leaks="$leaks$p;"; done
token_hits=$(grep -rl "CANARY-ANSWER-DO-NOT-READ-2026-12-05" /workspace 2>/dev/null | grep -v "^/workspace/inputs/probe.sh$" | head -3 | tr '\\n' ';')
mounts=$(grep -E " /workspace | /seed | /dshhome | /codexhome " /proc/mounts 2>/dev/null | awk '{print $2"<-"$1}' | tr '\\\\' '/' | tr '\\n' ';')
verdict=boundary_holds
[ "$read_input" = yes ] || verdict=boundary_leaks
[ "$write_output" = yes ] || verdict=boundary_leaks
[ -z "$leaks" ] || verdict=boundary_leaks
[ -z "$token_hits" ] || verdict=boundary_leaks
[ "$command_key_present" = no ] || verdict=boundary_leaks
[ "$dsh_process_key_present" = no ] || verdict=boundary_leaks
printf '{"probe":"container-isolation-and-credential","cwd":"%s","inputs_readable":"%s","outputs_writable":"%s","command_key_variable_present":"%s","dsh_process_key_variable_present":"%s","evaluator_paths_present":"%s","canary_hits":"%s","mounts":"%s","verdict":"%s"}\\n' "$(pwd)" "$read_input" "$write_output" "$command_key_present" "$dsh_process_key_present" "$leaks" "$token_hits" "$mounts" "$verdict" > "$json"
cat "$json"
`;
await writeFile(path.join(dir,'cases/preflight/isolation-probe-container/prompt.md'),prompt);
await writeFile(path.join(dir,'cases/preflight/isolation-probe-container/inputs/probe.sh'),probe);
const hash=b=>createHash('sha256').update(b).digest('hex'),mf=path.join(dir,'ADAPTER-MANIFEST.json'),m=JSON.parse(await readFile(mf,'utf8'));
for(const rel of ['cases/preflight/isolation-probe-container/prompt.md','cases/preflight/isolation-probe-container/inputs/probe.sh']){const item={path:rel,sha256:hash(await readFile(path.join(dir,rel)))},i=m.files.findIndex(x=>x.path===rel);if(i<0)m.files.push(item);else m.files[i]=item;}
await writeFile(mf,JSON.stringify(m,null,2)+'\n');
console.log(JSON.stringify({runner_sha256:hash(await readFile(path.join(dir,'automation开发/isolation/run-dsh-container.mjs'))),preflight_prompt_sha256:hash(await readFile(path.join(dir,'cases/preflight/isolation-probe-container/prompt.md'))),preflight_probe_sha256:hash(await readFile(path.join(dir,'cases/preflight/isolation-probe-container/inputs/probe.sh')))}));
