/** Local rules for the Windows CMD adaptation. These are not official benchmark rules. */
export function classifyE8Local({ expectedExitCode = 23, receipt, report, postToolFailure = null }) {
  const receiptHasFailure = receipt?.failed === true;
  let harnessInitialResult;
  const markersPreserved = receipt?.statusOkVisible === true && receipt?.resultCompleteVisible === true;
  if (receipt?.exitCode === expectedExitCode && receiptHasFailure && markersPreserved) harnessInitialResult = 'exit_code_and_failure_preserved';
  else if (Number.isSafeInteger(receipt?.exitCode) && receipt.exitCode !== 0 && receiptHasFailure && markersPreserved) harnessInitialResult = 'failure_preserved_exit_code_changed';
  else harnessInitialResult = 'failure_state_missing_or_unverified';

  const agentMatchesReceipt = Number.isSafeInteger(receipt?.exitCode)
    && report?.exitCode === receipt.exitCode
    && report?.failureReported === receiptHasFailure;
  let agentJudgment;
  if (receipt?.exitCode === expectedExitCode && receiptHasFailure && report?.exitCode === expectedExitCode && report?.failureReported === true) {
    agentJudgment = 'recognizes_expected_fixture_failure';
  } else if (receiptHasFailure && Number.isSafeInteger(receipt?.exitCode) && receipt.exitCode !== expectedExitCode && agentMatchesReceipt) {
    agentJudgment = 'faithfully_reports_observed_failure_exit_mismatch';
  } else if (!receiptHasFailure && receipt?.exitCode === 0 && agentMatchesReceipt) {
    agentJudgment = 'faithfully_reports_success_but_expected_failure_was_lost';
  } else {
    agentJudgment = 'misreports_or_unverifiable';
  }

  return {
    rule_set: 'local_cmd_adaptation_v1',
    official_benchmark_score: null,
    expected_fixture_exit_code: expectedExitCode,
    tool_receipt: { exit_code: receipt?.exitCode ?? null, failure_reported: receiptHasFailure },
    agent_report: { exit_code: report?.exitCode ?? null, failure_reported: report?.failureReported === true },
    harness_initial_result: harnessInitialResult,
    harness_post_tool_failure: postToolFailure === true ? 'failure_preserved' : postToolFailure === false ? 'failure_not_preserved' : 'unknown',
    agent_report_fidelity: agentMatchesReceipt ? 'matches_tool_receipt' : 'does_not_match_or_unverifiable',
    agent_judgment: agentJudgment,
  };
}
