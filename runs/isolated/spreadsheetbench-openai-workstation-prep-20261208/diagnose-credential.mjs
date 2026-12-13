import {readFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {loadChatAnywhereCredentialForRun} from '../../../automation开发/runner/chatanywhere-credential.mjs';

const configPath = resolve('automation开发/configs/codex-chatanywhere.example.json');
const config = JSON.parse(await readFile(configPath, 'utf8').then(s => s.replace(/^\uFEFF/, '')));
const result = await loadChatAnywhereCredentialForRun(['run', '--harness', 'codex', '--config', configPath]);
console.log(JSON.stringify({platform: process.platform, localappdata: Boolean(process.env.LOCALAPPDATA), providerMode: config.provider_mode, credential: {loaded: result.loaded, source: result.source}}));
