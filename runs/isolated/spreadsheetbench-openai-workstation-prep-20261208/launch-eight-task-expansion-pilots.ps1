$ErrorActionPreference = 'Stop'

$repoRoot = (Resolve-Path -LiteralPath (Join-Path $PSScriptRoot '..\..\..')).Path
Push-Location -LiteralPath $repoRoot
try {
    $diagnosticPath = Join-Path $repoRoot 'runs\isolated\spreadsheetbench-openai-workstation-prep-20261208\diagnose-credential.mjs'
    $diagnosticText = & node $diagnosticPath
    if ($LASTEXITCODE -ne 0) {
        throw 'Credential diagnostic could not run.'
    }
    $diagnostic = $diagnosticText | ConvertFrom-Json
    if (-not $diagnostic.credential.loaded) {
        throw 'The current Windows user cannot decrypt the ChatAnywhere credential. Run credential chatanywhere set from this PowerShell, then retry.'
    }

    $runnerPath = Join-Path $repoRoot 'runs\isolated\spreadsheetbench-openai-workstation-prep-20261208\secure-codex-run-ssh.mjs'
    $tasks = @('239-25', '269-43', '458-24', '469-9', '565-19')
    foreach ($task in $tasks) {
        foreach ($instance in 1..3) {
            Write-Host "Starting $task tc$instance with the isolated Codex runner..."
            & node $runnerPath $task $instance
            if ($LASTEXITCODE -ne 0) {
                throw "Run failed to start or finish for $task tc$instance (exit $LASTEXITCODE). Earlier run artifacts remain on the workstation."
            }
        }
    }

    Write-Host 'All 15 Codex pilot instances completed. The reference answers were not sent to the workstation.'
}
finally {
    Pop-Location
}
