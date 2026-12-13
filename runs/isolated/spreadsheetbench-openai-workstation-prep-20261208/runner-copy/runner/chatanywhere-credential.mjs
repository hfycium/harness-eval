export async function loadChatAnywhereCredentialForRun(args) {
  if (args[0] === 'run' && process.env.CHATANYWHERE_API_KEY) {
    process.env.HARNESS_EVAL_CHATANYWHERE_CREDENTIAL_SOURCE = 'workstation_environment';
    return {loaded: true, source: 'workstation_environment'};
  }
  return {loaded: false, source: 'none'};
}
export function clearLoadedChatAnywhereCredential(result) {
  if (result?.loaded) {
    delete process.env.CHATANYWHERE_API_KEY;
    delete process.env.HARNESS_EVAL_CHATANYWHERE_CREDENTIAL_SOURCE;
  }
}
