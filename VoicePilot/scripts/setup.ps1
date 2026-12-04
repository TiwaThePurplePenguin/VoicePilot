$ErrorActionPreference = "Stop"

$mobileRoot = (Resolve-Path (Join-Path $PSScriptRoot "..")).Path
$databaseRoot = Join-Path (Split-Path $mobileRoot -Parent) "VoicePilot-DB"

if (-not (Test-Path (Join-Path $databaseRoot "package.json"))) {
  throw "VoicePilot-DB must be beside VoicePilot at: $databaseRoot"
}

Write-Host "Setting up VoicePilot-DB..."
Push-Location $databaseRoot
try {
  if (-not (Test-Path ".env")) {
    Copy-Item ".env.example" ".env"
  }
  npm install
  npm exec -- prisma migrate deploy
  npm run db:seed
  npm test
} finally {
  Pop-Location
}

Write-Host "Setting up the VoicePilot mobile app..."
Push-Location $mobileRoot
try {
  if (-not (Test-Path ".env")) {
    Copy-Item ".env.example" ".env"
  }
  npm install
  npm run typecheck
} finally {
  Pop-Location
}

Write-Host "VoicePilot setup is complete. Run: npm run start:full"
