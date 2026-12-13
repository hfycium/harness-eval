$ErrorActionPreference = 'Stop'

$repoRoot = (Resolve-Path -LiteralPath (Join-Path $PSScriptRoot '..\..\..')).Path
Push-Location -LiteralPath $repoRoot
try {
    $prep = Join-Path $repoRoot 'runs\isolated\spreadsheetbench-openai-workstation-prep-20261208'
    $diagnosticText = & node (Join-Path $prep 'diagnose-credential.mjs')
    if ($LASTEXITCODE -ne 0) { throw 'Credential diagnostic could not run.' }
    $diagnostic = $diagnosticText | ConvertFrom-Json
    if (-not $diagnostic.credential.loaded) {
        throw 'The current Windows user cannot decrypt the ChatAnywhere credential. Use the Windows account that owns the DPAPI credential.'
    }

    $runner = Join-Path $prep 'secure-codex-run-ssh.mjs'
    foreach ($task in @('177-6', '283-7')) {
        foreach ($instance in 1..3) {
            Write-Host "Starting clarified discrimination pilot $task tc$instance..."
            & node $runner $task $instance
            if ($LASTEXITCODE -ne 0) {
                throw "Run failed for $task tc$instance (exit $LASTEXITCODE). Earlier artifacts remain on the workstation."
            }
        }
    }

    Write-Host 'All six clarified discrimination pilot instances completed. Reference answers stayed on the evaluation side.'
}
finally {
    Pop-Location
}
