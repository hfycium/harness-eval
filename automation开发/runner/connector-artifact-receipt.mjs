const SHA256_RE = /^[a-f0-9]{64}$/i;

function normalizePath(value) {
  return typeof value === 'string' ? value.replaceAll('\\', '/') : null;
}

function requiredPaths(expectedArtifacts) {
  return (Array.isArray(expectedArtifacts) ? expectedArtifacts : [])
    .filter(item => typeof item === 'string' || item?.required !== false)
    .map(item => normalizePath(typeof item === 'string' ? item : item.path))
    .filter(Boolean);
}

export function verifyConnectorArtifactReceipt({ runId, caseId, expectedArtifacts, resultSummary, archivedArtifacts }) {
  const reasons = [];
  const checks = [];
  if (!resultSummary || typeof resultSummary !== 'object') reasons.push('result_summary_missing');
  else {
    if (resultSummary.run_id !== runId) reasons.push('run_id_mismatch');
    if (resultSummary.case_id !== caseId) reasons.push('case_id_mismatch');
    if (resultSummary.status !== 'submitted') reasons.push('terminal_status_not_submitted');
    if (!Array.isArray(resultSummary.artifacts_observed_by_connector)) reasons.push('connector_artifact_receipt_missing');
  }

  const expected = requiredPaths(expectedArtifacts);
  const receiptArtifacts = Array.isArray(resultSummary?.artifacts_observed_by_connector)
    ? resultSummary.artifacts_observed_by_connector
    : [];
  const archives = new Map((Array.isArray(archivedArtifacts) ? archivedArtifacts : []).map(item => [normalizePath(item.path), item]));
  const seen = new Set();

  for (const item of receiptArtifacts) {
    const artifactPath = normalizePath(item?.path);
    const checkReasons = [];
    if (!artifactPath || !expected.includes(artifactPath)) checkReasons.push('artifact_path_not_declared');
    if (artifactPath && seen.has(artifactPath)) checkReasons.push('duplicate_artifact_path');
    if (artifactPath) seen.add(artifactPath);
    if (!SHA256_RE.test(item?.sha256 ?? '')) checkReasons.push('connector_sha256_invalid');
    if (!Number.isSafeInteger(item?.size_bytes) || item.size_bytes < 0) checkReasons.push('connector_size_invalid');

    const archived = artifactPath ? archives.get(artifactPath) : null;
    if (!archived || archived.collection_status !== 'collected') checkReasons.push('artifact_not_collected');
    else {
      if (item.sha256 !== archived.sha256) checkReasons.push('artifact_sha256_mismatch');
      if (item.size_bytes !== archived.size_bytes) checkReasons.push('artifact_size_mismatch');
    }
    for (const reason of checkReasons) reasons.push(`${artifactPath ?? 'unknown'}:${reason}`);
    checks.push({
      path: artifactPath,
      status: checkReasons.length ? 'mismatch' : 'matched',
      connector_sha256: SHA256_RE.test(item?.sha256 ?? '') ? item.sha256 : null,
      archived_sha256: archived?.collection_status === 'collected' ? archived.sha256 : null,
      connector_size_bytes: Number.isSafeInteger(item?.size_bytes) ? item.size_bytes : null,
      archived_size_bytes: archived?.collection_status === 'collected' ? archived.size_bytes : null,
    });
  }

  for (const artifactPath of expected) {
    if (!seen.has(artifactPath)) {
      reasons.push(`${artifactPath}:required_artifact_not_in_connector_receipt`);
      checks.push({ path: artifactPath, status: 'missing_from_receipt', connector_sha256: null, archived_sha256: archives.get(artifactPath)?.sha256 ?? null });
    }
  }

  return {
    status: reasons.length ? 'mismatch' : 'passed',
    run_id: runId,
    case_id: caseId,
    checked_at: new Date().toISOString(),
    connector_artifact_count: receiptArtifacts.length,
    required_artifact_count: expected.length,
    checks,
    reasons,
  };
}
