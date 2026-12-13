import {loadChatAnywhereCredentialForRun} from '/home/cvm-204/spreadsheetbench-eval/automation开发/runner/chatanywhere-credential.mjs';
const status = await loadChatAnywhereCredentialForRun(['run']);
process.stdout.write(JSON.stringify({loaded: status.loaded, source: status.source}));
