export async function loadChatAnywhereCredentialForRun(args) {
  if (!['run', 'batch'].includes(args[0]) || !process.env.CHATANYWHERE_API_KEY) {
    return {loaded: false, source: 'none'};
  }
  process.env.HARNESS_EVAL_CHATANYWHERE_CREDENTIAL_SOURCE = 'workstation_environment';
  return {loaded: true, source: 'workstation_environment'};
}

export function clearLoadedChatAnywhereCredential(result) {
  if (result?.loaded) {
    delete process.env.CHATANYWHERE_API_KEY;
    delete process.env.HARNESS_EVAL_CHATANYWHERE_CREDENTIAL_SOURCE;
  }
}
