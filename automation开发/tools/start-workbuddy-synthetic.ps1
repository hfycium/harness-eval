param(
    [string]$Case = 'cases/smoke/workbuddy-queue/case.json',
    [ValidateRange(1, 86400)][int]$Timeout = 900
)
$ErrorActionPreference = 'Stop'
$repo = (Resolve-Path -LiteralPath (Join-Path $PSScriptRoot '../..')).Path
$queueRoot = 'F:\test\workbuddy\HarnessEval-WorkBuddy-Smoke\实机预备\queue'
$workspaceRoot = 'F:\test\workbuddy\HarnessEval-WorkBuddy-Smoke\实机预备\workspace'
foreach ($dir in @($queueRoot, $workspaceRoot)) {
    if (-not (Test-Path -LiteralPath $dir -PathType Container)) { throw "Required directory missing: $dir" }
}
$pending = Join-Path $queueRoot 'queue/pending'
if (Test-Path -LiteralPath $pending -PathType Container) {
    $old = @(Get-ChildItem -LiteralPath $pending -Force)
    if ($old.Count -gt 0) { throw "Queue has $($old.Count) pending item(s); stop and inspect before publishing." }
}
$env:HARNESS_EVAL_WORKBUDDY_QUEUE_ROOT = $queueRoot
$env:HARNESS_EVAL_WORKBUDDY_ROOT = $workspaceRoot
Push-Location -LiteralPath $repo
try {
    & node 'automation开发/run-eval.mjs' run --case $Case --harness workbuddy --config 'automation开发/configs/workbuddy-queue.example.json' --timeout $Timeout
    exit $LASTEXITCODE
} finally { Pop-Location }
