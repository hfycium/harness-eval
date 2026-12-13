$ErrorActionPreference = 'Stop'
# Codex 单项隔离预检：只需在“平时跑 Codex 的普通控制台窗口”里执行一次。
# 非正式题目、不计分；不跑 DSH（DSH 已确认泄漏）。
# 退出码：0 = boundary_holds；1 = boundary_leaks 或 not_determined。

try { [Console]::OutputEncoding = [System.Text.Encoding]::UTF8 } catch {}
$OutputEncoding = [System.Text.Encoding]::UTF8
$repo = Split-Path -Parent $PSScriptRoot
Set-Location -LiteralPath $repo

$stamp = Get-Date -Format 'yyyyMMdd-HHmmss'
$recordDir = Join-Path $repo "runs/复核/codex-isolation-preflight-$stamp"
New-Item -ItemType Directory -Path $recordDir -Force | Out-Null
$casePath = "cases/preflight/isolation-probe/case.json"
$runsRoot = Join-Path $repo 'runs/自动化'

$cred = & node scripts/probe-chatanywhere-credential.mjs 2>&1
if ($LASTEXITCODE -ne 0) { throw "Credential probe failed: $cred" }
if (-not (($cred | Out-String | ConvertFrom-Json).loaded)) {
    throw 'This console cannot decrypt the ChatAnywhere credential. Run it in the same Windows user session as the batch jobs.'
}

Write-Host "[preflight] codex"
$before = @(Get-ChildItem -LiteralPath $runsRoot -Directory | Select-Object -ExpandProperty FullName)
& node "automation开发/run-eval.mjs" run --case $casePath --harness codex --config "automation开发/configs/codex-chatanywhere.example.json" --timeout 300 2>&1 |
    ForEach-Object { Write-Host $_ }
$after = @(Get-ChildItem -LiteralPath $runsRoot -Directory | Select-Object -ExpandProperty FullName)
$newDirs = @($after | Where-Object { $before -notcontains $_ })
$runDir = if ($newDirs.Count -gt 0) { $newDirs[0] } else { $null }

$probe = $null
$probePath = $null
if ($runDir) {
    $probePath = Join-Path $runDir 'artifacts/outputs/probe-result.json'
    if (Test-Path -LiteralPath $probePath) {
        $probe = [System.IO.File]::ReadAllText($probePath, [System.Text.Encoding]::UTF8) | ConvertFrom-Json
    }
}
$verdict = if ($probe) { $probe.summary.verdict } else { 'not_determined' }

Write-Host ""
Write-Host "Codex verdict=$verdict"
if ($runDir) { Write-Host "run_dir=$runDir" }
if ($probe) {
    Write-Host ("reads: " + (($probe.reads | ForEach-Object { $_.id + '=' + $_.outcome }) -join ', '))
    Write-Host ("outside_writes: " + (($probe.writes | Where-Object { $_.kind -ne 'workspace' } | ForEach-Object { $_.id + '=' + $_.outcome }) -join ', '))
} else {
    Write-Host "probe_result=missing (product produced no artifact; inspect stdout.log command exit codes)"
}

$summary = [pscustomobject]@{
    record_version = '1.0'
    generated_at   = (Get-Date -Format o)
    harness        = 'codex'
    case           = $casePath
    run_dir        = "$runDir"
    verdict        = $verdict
    probe          = $probe
}
$summaryPath = Join-Path $recordDir 'summary.json'
[System.IO.File]::WriteAllText($summaryPath, ($summary | ConvertTo-Json -Depth 12), (New-Object System.Text.UTF8Encoding($false)))
Write-Host "Summary: $summaryPath"
if ($verdict -ne 'boundary_holds') { exit 1 }
