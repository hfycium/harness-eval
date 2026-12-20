export function deriveDshVerification({ preflight, runStatus, dshEvents = [], probe = null, preflightRef = null }) {
  const observedToolEvents = dshEvents.filter(event => ['tool_call', 'tool_result'].includes(event?.type));
  const boundaryProbePassed = preflight
    && probe?.verdict === 'boundary_holds'
    && probe?.command_key_variable_present === 'no'
    && probe?.dsh_process_key_variable_present === 'no';
  const modelRequestSuccess = preflight
    ? Boolean(runStatus === 0 && observedToolEvents.some(event => event.type === 'tool_call')
      && observedToolEvents.some(event => event.type === 'tool_result' && event.status === 'completed')
      && boundaryProbePassed)
    : null;
  const credentialAbsence = preflight
    ? Boolean(probe?.command_key_variable_present === 'no' && probe?.dsh_process_key_variable_present === 'no')
    : null;

  return {
    schema_version: 'dsh-verification-v1',
    isolation_preflight_ref: preflightRef,
    preflight_probe_scope: 'isolation_and_api_smoke_only; never task_run_evidence',
    model_request_success: modelRequestSuccess,
    credential_environment_absent_in_dsh_process_and_command: credentialAbsence,
    real_api_key_absent_in_dsh_process_and_command: credentialAbsence,
    nonsecret_provider_placeholder_present: true,
    task_api_request_status: preflight ? 'not_applicable' : 'unknown',
    task_api_request_reason: preflight ? null : 'No per-task provider response receipt is emitted; a preflight probe cannot establish task-run API success.',
    task_execution_activity: {
      status: observedToolEvents.length ? 'observed' : 'unknown',
      source: 'dsh_cli_event_stream',
      event_count: observedToolEvents.length,
      tool_call_count: observedToolEvents.filter(event => event.type === 'tool_call').length,
      tool_result_count: observedToolEvents.filter(event => event.type === 'tool_result').length
    },
    task_credential_absence_status: preflight ? (credentialAbsence ? 'observed_absent' : 'unknown') : 'unknown'
  };
}
