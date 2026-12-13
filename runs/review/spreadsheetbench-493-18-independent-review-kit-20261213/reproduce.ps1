<#
.SYNOPSIS
    Recompute the pinned official SpreadsheetBench score for task 493-18 from this review kit,
    in a clean temporary directory, and optionally compare against expected-results.json.

.DESCRIPTION
    What this script does:
      1. Resolves a Python interpreter and checks that openpyxl / numpy / tqdm are importable.
      2. Creates a fresh directory under $env:TEMP (never the repository) and copies the kit's
         evaluator/, inputs/ and outputs/ into it.
      3. Runs evaluator/reproduce_scores.py against that clean copy. The script imports the
         pinned official evaluation.py and calls its compare_workbooks() once per artifact.
      4. Writes reproduce-results.json and reproduce-console.log into the temp directory.

    What this script does NOT do:
      - It does not modify the kit, the repository, the comparator, or any historical score.
      - It does not rerun any product.
      - It does not decide the report-level adjustment (doubao-work tc3 = 0). That is a human
        reporting decision recorded in expected-results.json and cannot come out of a comparator.

    Run it twice:
      Pass 1 (default)      -> your independent recomputation, before you look at expected results.
      Pass 2 (-Compare)     -> the same recomputation plus a per-instance diff against
                               expected-results.json. Only do this after you have written down
                               your own per-instance findings in review-form.md.

.PARAMETER Python
    Explicit interpreter, e.g. "C:\Python312\python.exe". Omit to auto-detect.

.PARAMETER WorkDir
    Directory to recompute in. Defaults to "$env:TEMP\sb49318-reproduce-<UTC timestamp>".
    It must not exist yet, so a rerun never reuses stale files.

.PARAMETER Compare
    Also diff the recomputed per-instance results against expected-results.json.

.PARAMETER VerifyOnly
    Only verify SHA-256 of the kit files against manifest.json. Runs no comparator.

.EXAMPLE
    powershell -NoProfile -ExecutionPolicy Bypass -File .\reproduce.ps1

.EXAMPLE
    powershell -NoProfile -ExecutionPolicy Bypass -File .\reproduce.ps1 -Compare

.NOTES
    Exit codes: 0 ok | 1 environment/comparator error | 2 kit hash mismatch | 3 result mismatch
#>
[CmdletBinding()]
param(
    [string]$Python = "",
    [string]$WorkDir = "",
    [switch]$Compare,
    [switch]$VerifyOnly
)

$ErrorActionPreference = "Stop"

# Keep non-ASCII paths readable in the captured console log.
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
$OutputEncoding = [System.Text.Encoding]::UTF8

$KitRoot = Split-Path -Parent $MyInvocation.MyCommand.Definition
$KitRoot = (Resolve-Path -LiteralPath $KitRoot).Path

$stamp = (Get-Date).ToUniversalTime().ToString("yyyyMMddTHHmmssZ")
if ($VerifyOnly) {
    $WorkDir = Join-Path $env:TEMP "sb49318-verify-$stamp"
} elseif ([string]::IsNullOrWhiteSpace($WorkDir)) {
    $WorkDir = Join-Path $env:TEMP "sb49318-reproduce-$stamp"
}

if (Test-Path -LiteralPath $WorkDir) {
    Write-Host "Refusing to reuse an existing directory: $WorkDir" -ForegroundColor Red
    Write-Host "Remove it or pass -WorkDir with a new path." -ForegroundColor Red
    exit 1
}
New-Item -ItemType Directory -Path $WorkDir -Force | Out-Null

$logPath = Join-Path $WorkDir "reproduce-console.log"
$errorPath = Join-Path $WorkDir "reproduce-error.log"

function Write-Log {
    param([string]$Message, [string]$Color = "Gray")
    Write-Host $Message -ForegroundColor $Color
    Add-Content -LiteralPath $logPath -Value $Message -Encoding UTF8
}

function Save-Error {
    param([string]$Title, [string]$Detail)
    $block = @()
    $block += "time_utc      : $((Get-Date).ToUniversalTime().ToString('o'))"
    $block += "title         : $Title"
    $block += "kit_root      : $KitRoot"
    $block += "work_dir      : $WorkDir"
    $block += "powershell    : $($PSVersionTable.PSVersion)"
    $block += "os            : $([System.Environment]::OSVersion.VersionString)"
    $block += "detail        :"
    $block += $Detail
    $block | Set-Content -LiteralPath $errorPath -Encoding UTF8
    Write-Log "" 
    Write-Log "复算未完成，已记录错误：$errorPath" "Red"
    Write-Log "这不能算作「复算通过」。请把该文件原样交给复核组织者，不要手改。" "Red"
}

Write-Log "==============================================================" "Cyan"
Write-Log "SpreadsheetBench 493-18 independent review kit - recompute" "Cyan"
Write-Log "==============================================================" "Cyan"
Write-Log "kit root : $KitRoot"
Write-Log "work dir : $WorkDir"
Write-Log "mode     : $(if ($VerifyOnly) {'verify-only'} elseif ($Compare) {'recompute + compare'} else {'recompute only'})"
Write-Log ""

# ---------------------------------------------------------------- interpreter
$candidates = @()
if (-not [string]::IsNullOrWhiteSpace($Python)) {
    $candidates += ,@($Python)
} else {
    $candidates += ,@("py", "-3.12")
    $candidates += ,@("py", "-3")
    $candidates += ,@("python")
    $repoVenv = Join-Path $KitRoot "..\..\..\.cache\spreadsheetbench\e2758ac01c6c52efc746bf0d53b2fd01dbc42dd2\evaluator-py312-venv\Scripts\python.exe"
    if (Test-Path -LiteralPath $repoVenv) {
        $candidates += ,@((Resolve-Path -LiteralPath $repoVenv).Path)
    }
}

$pyExe = $null
$pyPre = @()
$probeReport = @()
foreach ($cand in $candidates) {
    $exe = $cand[0]
    $pre = @()
    if ($cand.Count -gt 1) { $pre = $cand[1..($cand.Count - 1)] }
    try {
        $probe = & $exe @pre -c "import sys, openpyxl, numpy, tqdm; print(sys.version.split()[0] + ' openpyxl=' + openpyxl.__version__)" 2>&1
        $code = $LASTEXITCODE
    } catch {
        $probe = $_.Exception.Message
        $code = 1
    }
    $probeText = ($probe | Out-String).Trim()
    $probeReport += "candidate: $($cand -join ' ') -> exit $code :: $probeText"
    if ($code -eq 0) {
        $pyExe = $exe
        $pyPre = $pre
        break
    }
}

if (-not $pyExe) {
    $detail = @(
        "No usable Python interpreter with openpyxl, numpy and tqdm was found.",
        "",
        "Probes:"
    ) + $probeReport + @(
        "",
        "Remedies (record which one you used):",
        "  1) Install the three packages into a Python 3.8+ interpreter:",
        "       <python.exe> -m pip install openpyxl==3.1.3 numpy==1.22.2 tqdm==4.66.3",
        "     then rerun with -Python <python.exe>",
        "  2) Use the repository reference venv (same machine, same drive layout):",
        "       .cache\spreadsheetbench\e2758ac01c6c52efc746bf0d53b2fd01dbc42dd2\evaluator-py312-venv\Scripts\python.exe",
        "     reproduce.ps1 already tries it automatically when it exists.",
        "  3) If neither is possible on this machine, do NOT claim a recompute:",
        "     record this file verbatim, and fall back to manual verification",
        "     (open each workbook in Excel/LibreOffice, compare A1:F7 against",
        "     evaluator/reference-answers\<n>_493-18_answer.xlsx, fill review-form.md)."
    )
    Save-Error -Title "python_or_dependency_missing" -Detail ($detail -join "`n")
    exit 1
}

Write-Log "python   : $pyExe $($pyPre -join ' ') ($probeText)" "Green"

# ---------------------------------------------------------------- stage files
try {
    if ($VerifyOnly) {
        $rootForScript = $KitRoot
        $outJson = Join-Path $WorkDir "verify-only-result.json"
    } else {
        $rootForScript = $WorkDir
        # Copy the whole kit so the hash check inside the clean directory covers
        # every file listed in manifest.json, not just the three data folders.
        Get-ChildItem -LiteralPath $KitRoot -Force | ForEach-Object {
            Copy-Item -LiteralPath $_.FullName -Destination $WorkDir -Recurse -Force
        }
        $outJson = Join-Path $WorkDir "reproduce-results.json"
        Write-Log "staged   : whole kit copied into the clean work dir (source kit left untouched)" "Green"
    }
} catch {
    Save-Error -Title "staging_failed" -Detail $_.Exception.ToString()
    exit 1
}

# ---------------------------------------------------------------- run
$scriptPath = Join-Path $rootForScript "evaluator\reproduce_scores.py"
$argList = @($scriptPath, "--root", $rootForScript, "--out", $outJson)
if ($VerifyOnly) { $argList += "--verify-only" }
if ($Compare -and -not $VerifyOnly) { $argList += @("--compare", (Join-Path $WorkDir "expected-results.json")) }

Write-Log ""
Write-Log "running  : $pyExe $($pyPre -join ' ') $($argList -join ' ')"
Write-Log "--------------------------------------------------------------"

$captured = @()
try {
    $captured = & $pyExe @pyPre @argList 2>&1 | Tee-Object -Variable capturedStream
    $exitCode = $LASTEXITCODE
} catch {
    $captured = @($_.Exception.ToString())
    $exitCode = 1
}
$captured | ForEach-Object { Add-Content -LiteralPath $logPath -Value $_ -Encoding UTF8 }

Write-Log "--------------------------------------------------------------"
if ($exitCode -eq 0) {
    Write-Log "EXIT 0 - recompute completed and every material hash matched$([string]::Empty)" "Green"
    if ($Compare -and -not $VerifyOnly) {
        Write-Log "         and every instance matched expected-results.json" "Green"
    }
} elseif ($exitCode -eq 2) {
    Write-Log "EXIT 2 - a kit file hash does not match manifest.json. Do not trust this run." "Red"
} elseif ($exitCode -eq 3) {
    Write-Log "EXIT 3 - recomputed results differ from expected-results.json. Record the difference; do not edit either file." "Red"
} else {
    Write-Log "EXIT 1 - environment / comparator / I/O error. See reproduce-error.log and reproduce-results.json." "Red"
}
Write-Log ""
Write-Log "result json : $outJson"
Write-Log "console log : $logPath"
Write-Log "work dir    : $WorkDir"
Write-Log ""
Write-Log "答复口径：只有 EXIT 0 才可写「复算通过」。EXIT 1/2/3 一律写「未复算通过」，"
Write-Log "并附 reproduce-error.log 或 reproduce-results.json 的实际输出。"
Write-Log "==============================================================" "Cyan"

if ($exitCode -ne 0 -and -not (Test-Path -LiteralPath $errorPath)) {
    $detail = @("reproduce_scores.py exited with $exitCode", "", "console output:") + $captured
    Save-Error -Title "recompute_failed" -Detail ($detail -join "`n")
}

exit $exitCode
