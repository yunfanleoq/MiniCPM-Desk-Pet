# MiniCPM Desk Pet — Windows dev launcher (data on D: or I:, not C: AppData)
#
# Usage:
#   .\scripts\go.ps1              # default: I: drive (repo sibling paths)
#   .\scripts\go.ps1 -Drive D     # use D:\MiniCPM-Desk-Pet\...
#   .\scripts\go.ps1 setup          # install deps only
#   .\scripts\go.ps1 start          # skip setup, just launch

param(
  [ValidateSet("I", "D")]
  [string] $Drive = "I",
  [Parameter(Position = 0)]
  [ValidateSet("run", "setup", "start", "doctor")]
  [string] $Command = "run"
)

$ErrorActionPreference = "Stop"
$Root = Resolve-Path (Join-Path $PSScriptRoot "..")
$Sidecar = Join-Path $Root "minicpm-sidecar"
$App = Join-Path $Root "clawd-on-desk"

if ($Drive -eq "I") {
  $DataRoot = Join-Path $Root "userData"
  $ModelsDir = Join-Path $Root "models"
} else {
  $DataRoot = "D:\MiniCPM-Desk-Pet\userData"
  $ModelsDir = "D:\MiniCPM-Desk-Pet\models"
}

New-Item -ItemType Directory -Force -Path $DataRoot, $ModelsDir | Out-Null

$env:MINICPM_SIDECAR_DIR = $Sidecar
$env:MINICPM_PYTHON = Join-Path $Sidecar ".venv\Scripts\python.exe"
$env:MINICPM_MODEL_DIR = $ModelsDir

function Test-Tool($name) {
  if (-not (Get-Command $name -ErrorAction SilentlyContinue)) {
    throw "$name not found. Install Node 18+ and uv first."
  }
}

function Ensure-Llama {
  $bin = Join-Path $Sidecar "bin\win-x64\llama-server.exe"
  if (Test-Path $bin) { return }
  Write-Host "==> Downloading llama-server..." -ForegroundColor Cyan
  & (Join-Path $Sidecar "scripts\fetch-llama-release.ps1")
}

function Ensure-Deps {
  Test-Tool node
  Test-Tool npm
  Test-Tool uv
  if (-not (Test-Path $env:MINICPM_PYTHON)) {
    Write-Host "==> uv sync (gateway)..." -ForegroundColor Cyan
    Push-Location $Sidecar; uv sync; Pop-Location
  }
  if (-not (Test-Path (Join-Path $App "node_modules\electron"))) {
    Write-Host "==> npm install (electron mirror)..." -ForegroundColor Cyan
    $env:ELECTRON_MIRROR = "https://registry.npmmirror.com/-/binary/electron/"
    Push-Location $App
    npm install --no-audit --no-fund --registry=https://registry.npmmirror.com
    Pop-Location
  }
  Ensure-Llama
}

function Start-Pet {
  Write-Host ""
  Write-Host "Data root (prefs/logs/onboarding): $DataRoot" -ForegroundColor Green
  Write-Host "Models dir:                        $ModelsDir" -ForegroundColor Green
  Write-Host ""
  Push-Location $App
  npm start -- "--user-data-dir=$DataRoot"
}

switch ($Command) {
  "doctor" {
    Test-Tool node; Test-Tool npm; Test-Tool uv
    Write-Host "OK: Node $(node -v), data on ${Drive}: drive" -ForegroundColor Green
  }
  "setup" { Ensure-Deps; Write-Host "Setup done. Run: .\scripts\go.ps1 start" -ForegroundColor Green }
  "start" { Start-Pet }
  default { Ensure-Deps; Start-Pet }
}
