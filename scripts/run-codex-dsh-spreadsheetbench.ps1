$ErrorActionPreference = 'Stop'
$repo = Split-Path -Parent $PSScriptRoot
Set-Location -LiteralPath $repo

$probeOutput = & node scripts/probe-chatanywhere-credential.mjs 2>&1
if ($LASTEXITCODE -ne 0) { throw "Credential probe failed: $probeOutput" }
$probe = ($probeOutput | Out-String | ConvertFrom-Json)
if (-not $probe.loaded) {
    throw 'This PowerShell account cannot decrypt the ChatAnywhere DPAPI credential. No tasks were started.'
}

foreach ($command in @('codex.cmd','dsh.cmd')) {
    if (-not (Get-Command $command -ErrorAction SilentlyContinue)) {
        throw "Required command not found: $command. No tasks were started."
    }
}

$jobs = @()
foreach ($harness in @('codex','dsh')) {
    foreach ($task in @('52292','99-24')) {
        foreach ($index in 1..3) {
            $case = "cases/generated/spreadsheetbench-sample-data-200/spreadsheetbench-${task}-tc${index}/case.json"
            $jobs += [pscustomobject]@{ Harness=$harness; Task=$task; Index=$index; Case=$case }
        }
    }
}

$stamp = Get-Date -Format 'yyyyMMdd-HHmmss'
$log = Join-Path $repo "runs/review/codex-dsh-spreadsheetbench-$stamp.log"
New-Item -ItemType Directory -Path (Split-Path -Parent $log) -Force | Out-Null
"Started: $(Get-Date -Format o)" | Set-Content -LiteralPath $log -Encoding utf8
"Model request: deepseek-v4.1-flash-1017 / high" | Add-Content -LiteralPath $log -Encoding utf8

foreach ($job in $jobs) {
    if (-not (Test-Path -LiteralPath $job.Case -PathType Leaf)) {
        throw "Case not found: $($job.Case)"
    }
    $heading = "[$($job.Harness)] SpreadsheetBench $($job.Task) tc$($job.Index)"
    Write-Host "`n$heading"
    Add-Content -LiteralPath $log -Value "`n$heading" -Encoding utf8
    & node scripts/start-spreadsheetbench-run.mjs $job.Harness $job.Case 2>&1 |
        Tee-Object -FilePath $log -Append
    $code = $LASTEXITCODE
    Add-Content -LiteralPath $log -Value "runner_exit_code=$code" -Encoding utf8
    Write-Host "runner_exit_code=$code"
}

Write-Host "`nCompleted. Log: $log"
