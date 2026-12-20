<#
  run-58296-review-kit.ps1 - reproducible launcher for the 58296 blind-review kit

  Diagnosis (2026-12-15)
  ----------------------
  The two errors codex (W1-20261215-01) reported are NOT missing software:

  1) "python" / "py" not found
     Python 3.12.3 (with openpyxl 3.1.5) IS installed at
       C:\Users\21157\AppData\Local\Programs\Python\Python312\python.exe
     but codex runs under a managed/restricted elevated Windows sandbox:
       - only F:\大学\大三上 and tmp are allowed; C:\Users is hidden
       - that Python is not on the sandbox PATH, and no py.exe launcher exists
     so both commands raise CommandNotFoundException. Session evidence:
       where.exe python.exe / py.exe -> "Could not find files for the given pattern(s)".

  2) "soffice.bin" access denied
     The pinned soffice.bin is healthy: version 25.8.7.3, SHA-256 matches the
     sealed manifest, and it runs in a normal context. The restricted token
     simply cannot execute it. In the codex session the same command with
     sandbox_permissions:"require_escalated" returned exit_code=0.

  3) Hidden third bug (would still fail after fixing 1+2)
     The sealed setup/*.py resolve the repo via parents[4] (calibrate: parents[3]),
     assuming they sit directly under runs/review/2026-12-14-worker2-anomaly-review/.
     The kit nests them one level deeper under independent-review-kit/setup/,
     so REPO resolves to .../runs and the engine path becomes a non-existent
     .../runs/.cache/tools/.../soffice.bin ("engine missing").

  What this launcher does
  -----------------------
  - calls Python by absolute path (no dependence on sandbox PATH)
  - copies the sealed scripts, hash-verified, to the correct depth (_kit_runtime)
  - points TEMP/TMP to a writable in-workspace directory
  - when called from codex, run exec with sandbox_permissions:"require_escalated"

  Usage
  -----
    powershell -NoProfile -ExecutionPolicy Bypass -File run-58296-review-kit.ps1 engine info
    powershell -NoProfile -ExecutionPolicy Bypass -File run-58296-review-kit.ps1 engine selftest --src materials/answers/1_58296_answer.xlsx --cells G4,G5,G6,G7,G8,G9,G10,G11 --workdir .cache/tools/selftest-runner
    powershell -NoProfile -ExecutionPolicy Bypass -File run-58296-review-kit.ps1 score --case NAME --input IN.xlsx --answer REF.xlsx --output OUT.xlsx --out REC.json
    powershell -NoProfile -ExecutionPolicy Bypass -File run-58296-review-kit.ps1 calibrate [args...]

  Read-only tooling: writes no score/artifact/input, fills no review form,
  and does not read the author's conclusions.
#>
$ErrorActionPreference = 'Stop'
try { [Console]::OutputEncoding = [System.Text.Encoding]::UTF8 } catch {}
$OutputEncoding = [System.Text.Encoding]::UTF8

$repo       = Split-Path -Parent $PSScriptRoot
$reviewRoot = Join-Path $repo 'runs\review\2026-12-14-worker2-anomaly-review'
$kit        = Join-Path $reviewRoot 'independent-review-kit'
$stage      = Join-Path $reviewRoot '_kit_runtime'
$tmp        = Join-Path $repo '.cache\tools\runner-tmp'

if (-not (Test-Path -LiteralPath $kit)) { throw "Kit not found: $kit" }
New-Item -ItemType Directory -Path $stage -Force | Out-Null
New-Item -ItemType Directory -Path $tmp   -Force | Out-Null
$env:TEMP = $tmp
$env:TMP  = $tmp

# Absolute-path Python: prefer 3.12 (verified, has openpyxl), fall back to WorkBuddy 3.13
$py = $null
foreach ($c in @(
    (Join-Path $env:LOCALAPPDATA 'Programs\Python\Python312\python.exe'),
    (Join-Path $env:USERPROFILE '.workbuddy\binaries\python\versions\3.13.12\python.exe')
)) {
    if (Test-Path -LiteralPath $c) { $py = $c; break }
}
if (-not $py) { throw "No python.exe found; Python lives under C:\Users - run with require_escalated." }

# Sealed scripts -> expected hashes (from SHA256SUMS.txt); copy to correct depth after hash check
$scripts = @{
    'engine'    = @{ file = 'recalc_engine.py';          hash = '0e21e2094f292d524ddc677456609effbd97148912c04577f1a199e8add0a5f8' }
    'score'     = @{ file = 'score_58296_recalc.py';     hash = 'f7af82eddaf41723b4b651ebbba62eb36fb76a865bf0502994640ef5eb8a8a34' }
    'calibrate' = @{ file = 'calibrate_58296_recalc.py'; hash = 'f1139c738a6544cac2a46d2da051c662173f0239d60aa7166bd124623682f12e' }
}
foreach ($k in $scripts.Keys) {
    $src = Join-Path $kit (Join-Path 'setup' $scripts[$k].file)
    $got = (Get-FileHash -Algorithm SHA256 -LiteralPath $src).Hash.ToLowerInvariant()
    if ($got -ne $scripts[$k].hash) { throw "Sealed script hash mismatch, refusing to run: $src" }
    $dst = Join-Path $stage $scripts[$k].file
    if (-not (Test-Path -LiteralPath $dst) -or
        (Get-FileHash -Algorithm SHA256 -LiteralPath $dst).Hash.ToLowerInvariant() -ne $got) {
        Copy-Item -LiteralPath $src -Destination $dst -Force
    }
}

$action = 'help'
$rest   = @()
if ($args.Count -ge 1) { $action = [string]$args[0] }
if ($args.Count -ge 2) { $rest = @($args[1..($args.Count-1)]) }

if ($action -eq 'help' -or -not $scripts.ContainsKey($action)) {
    Write-Host "python = $py"
    Write-Host "Usage:"
    Write-Host "  engine     [info|recalc|selftest ...]"
    Write-Host "  score      --case NAME --input IN.xlsx --answer REF.xlsx --output OUT.xlsx --out REC.json"
    Write-Host "  calibrate  [args...]"
    exit 2
}

Push-Location -LiteralPath $kit
try {
    & $py (Join-Path $stage $scripts[$action].file) @rest
    $code = $LASTEXITCODE
} finally {
    Pop-Location
}
exit $code
