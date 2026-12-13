import {loadChatAnywhereCredentialForRun,clearLoadedChatAnywhereCredential} from '../automation开发/runner/chatanywhere-credential.mjs';

const result=await loadChatAnywhereCredentialForRun([
  'run','--case','probe','--harness','codex',
  '--config','automation开发/configs/codex-chatanywhere.example.json',
]);
console.log(JSON.stringify({loaded:result.loaded,source:result.source}));
clearLoadedChatAnywhereCredential(result);
