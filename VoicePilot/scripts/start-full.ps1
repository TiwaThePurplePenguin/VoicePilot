$ErrorActionPreference = "Stop"

$mobileRoot = (Resolve-Path (Join-Path $PSScriptRoot "..")).Path
$databaseRoot = Join-Path (Split-Path $mobileRoot -Parent) "VoicePilot-DB"

if (-not (Test-Path (Join-Path $databaseRoot "package.json"))) {
  throw "VoicePilot-DB was not found at $databaseRoot"
}

try {
  Invoke-RestMethod -Uri "http://127.0.0.1:4000/health" -TimeoutSec 2 | Out-Null
} catch {
  Start-Process -FilePath "npm.cmd" -ArgumentList "start" -WorkingDirectory $databaseRoot -WindowStyle Hidden
  Start-Sleep -Seconds 3
}

Write-Host "VoicePilot API: http://127.0.0.1:4000"
Write-Host "Starting Expo..."
Set-Location $mobileRoot
npm start
