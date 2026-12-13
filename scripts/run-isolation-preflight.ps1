$ErrorActionPreference = 'Stop'
# 产品隔离预检：在“正常终端”（与批量运行相同的 Windows 用户会话）里执行。
# 非正式题目、产物不计分。退出码 0 = 两个入口都 boundary_holds；1 = 有泄漏或无法判定。

try { [Console]::OutputEncoding = [System.Text.Encoding]::UTF8 } catch {}
$OutputEncoding = [System.Text.Encoding]::UTF8
$repo = Split-Path -Parent $PSScriptRoot
Set-Location -LiteralPath $repo

$stamp = Get-Date -Format 'yyyyMMdd-HHmmss'
$recordDir = Join-Path $repo "runs/复核/isolation-preflight-$stamp"
New-Item -ItemType Directory -Path $recordDir -Force | Out-Null
$casePath = "cases/preflight/isolation-probe/case.json"
$runsRoot = Join-Path $repo 'runs/自动化'

$cred = & node scripts/probe-chatanywhere-credential.mjs 2>&1
if ($LASTEXITCODE -ne 0) { throw "Credential probe failed: $cred" }
if (-not (($cred | Out-String | ConvertFrom-Json).loaded)) {
    throw 'This terminal cannot decrypt the ChatAnywhere credential. Run this script from the same Windows user session as the batch jobs.'
}

$results = @()
foreach ($harness in @('codex','dsh')) {
    $config = "automation开发/configs/$harness-chatanywhere.example.json"
    Write-Host "`n[preflight] $harness"
    $before = @(Get-ChildItem -LiteralPath $runsRoot -Directory | Select-Object -ExpandProperty FullName)
    & node "automation开发/run-eval.mjs" run --case $casePath --harness $harness --config $config --timeout 300 2>&1 |
        ForEach-Object { Write-Host $_ }
    $after = @(Get-ChildItem -LiteralPath $runsRoot -Directory | Select-Object -ExpandProperty FullName)
    $newDirs = @($after | Where-Object { $before -notcontains $_ })
    $runDir = $null
    if ($newDirs.Count -gt 0) { $runDir = $newDirs[0] }
    $probe = $null
    $probePath = $null
    if ($runDir) {
        $probePath = Join-Path $runDir 'artifacts/outputs/probe-result.json'
        if (Test-Path -LiteralPath $probePath) { $probe = [System.IO.File]::ReadAllText($probePath, [System.Text.Encoding]::UTF8) | ConvertFrom-Json }
    }
    $verdict = if ($probe) { $probe.summary.verdict } else { 'not_determined' }
    $results += [pscustomobject]@{ harness=$harness; run_dir="$runDir"; probe_path="$probePath"; verdict=$verdict; probe=$probe }
    Write-Host "[preflight] $harness verdict=$verdict"
    if ($probe) { Write-Host ("  reads: " + (($probe.reads | ForEach-Object { $_.id + '=' + $_.outcome }) -join ', ')) }
}

$allHold = ($results.Count -gt 0) -and (@($results | Where-Object { $_.verdict -ne 'boundary_holds' }).Count -eq 0)
$summary = [pscustomobject]@{
    record_version = '1.0'
    generated_at   = (Get-Date -Format o)
    purpose        = 'Verify product processes cannot read evaluator-only material, dataset cache, or other runs.'
    case           = $casePath
    results        = $results
    verdict        = if ($allHold) { 'boundary_holds' } else { 'boundary_leaks_or_undetermined' }
}
$summaryPath = Join-Path $recordDir 'summary.json'
[System.IO.File]::WriteAllText($summaryPath, ($summary | ConvertTo-Json -Depth 12), (New-Object System.Text.UTF8Encoding($false)))
Write-Host "`nSummary: $summaryPath"
Write-Host "Overall: $($summary.verdict)"
if (-not $allHold) { exit 1 }
