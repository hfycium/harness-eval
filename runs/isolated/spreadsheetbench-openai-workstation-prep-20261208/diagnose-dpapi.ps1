$ErrorActionPreference = 'Stop'
$storePath = Join-Path $env:LOCALAPPDATA 'HarnessEval\chatanywhere-api-key.xml'
try {
    $credential = Import-Clixml -LiteralPath $storePath
    if ($credential.Password.Length -gt 0) { Write-Output 'dpapi-import=ok' }
    else { Write-Output 'dpapi-import=empty' }
} catch {
    Write-Output "dpapi-import=failed type=$($_.Exception.GetType().Name) hr=$($_.Exception.HResult)"
    exit 1
}
