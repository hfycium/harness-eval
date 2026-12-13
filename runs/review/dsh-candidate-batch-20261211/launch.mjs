import {spawn} from 'node:child_process';
import {loadChatAnywhereCredentialForRun,clearLoadedChatAnywhereCredential} from '../../../automation开发/runner/chatanywhere-credential.mjs';
const [task, instance] = process.argv.slice(2);
if (!['160-6','269-43','283-7','469-9','565-19'].includes(task) || !['1','2','3'].includes(instance)) throw Error('unsupported task or instance');
const loaded=await loadChatAnywhereCredentialForRun(['run','--harness','codex','--config','automation开发/configs/codex-chatanywhere.example.json']);
if (!loaded.loaded) {console.error('blocked: credential unavailable');process.exit(3);}
let secret=process.env.CHATANYWHERE_API_KEY; clearLoadedChatAnywhereCredential(loaded);
const command=`read -r CHATANYWHERE_API_KEY || exit 3; export CHATANYWHERE_API_KEY; export USERPROFILE=/home/cvm-204/tac-ds-stock-run-20261210/userprofile; cd /home/cvm-204/tac-ds-stock-run-20261210; exec node automation开发/isolation/run-dsh-task-with-preflight.mjs --case cases/dsh-candidate-batch-20261211-v2/${task}/tc${instance}/case.json --model-patch cases/public/theagentcompany-ds-stock-analysis-slides-local/dsh.chatanywhere-v4.1-flash-1017-high.patch.yml --timeout 900`;
const child=spawn('ssh',['-T','-o','BatchMode=yes','cvm-204@10.108.2.65',command],{stdio:['pipe','inherit','inherit'],windowsHide:true});
child.on('error',()=>{console.error('blocked: ssh spawn failed');process.exitCode=4});
child.on('close',code=>{process.exitCode=code??4}); child.stdin.end(secret+'\n'); secret='';
