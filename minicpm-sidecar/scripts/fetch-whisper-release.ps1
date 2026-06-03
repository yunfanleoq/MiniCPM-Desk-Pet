# Download the official whisper.cpp whisper-cli binary for Windows.
#
# Output:
#   bin\win-x64\whisper-cli.exe
#   bin\win-x64\*.dll
#
# Honors:
#   $env:WHISPER_CPP_RELEASE = v1.8.5 by default

param(
  [string] $Target = "win-x64",
  [string] $Tag = $(if ($env:WHISPER_CPP_RELEASE) { $env:WHISPER_CPP_RELEASE } else { "v1.8.5" }),
  [string] $OutDir = ""
)

$ErrorActionPreference = "Stop"

$here = Split-Path -Parent $MyInvocation.MyCommand.Path
$root = Resolve-Path (Join-Path $here "..")

switch ($Target) {
  "win-x64" { $asset = "whisper-bin-x64.zip" }
  "win-arm64" { throw "win-arm64 whisper release not wired yet — use win-x64" }
  default { throw "Unsupported Target: $Target" }
}

if (-not $OutDir) {
  $OutDir = Join-Path $root "bin\$Target"
}

$url = "https://github.com/ggml-org/whisper.cpp/releases/download/$Tag/$asset"
$tmp = Join-Path ([System.IO.Path]::GetTempPath()) ("minicpm-whisper-" + [System.Guid]::NewGuid().ToString("N"))
$archive = Join-Path $tmp $asset
$extract = Join-Path $tmp "extract"

Write-Host "==> Fetch official whisper.cpp ${Tag}: $asset" -ForegroundColor Cyan
New-Item -ItemType Directory -Force -Path $tmp, $extract, $OutDir | Out-Null

try {
  Invoke-WebRequest -Uri $url -OutFile $archive
  Expand-Archive -Path $archive -DestinationPath $extract -Force

  $cli = Get-ChildItem -Path $extract -Recurse -Filter "whisper-cli.exe" | Select-Object -First 1
  if (-not $cli) {
    throw "whisper-cli.exe not found in $asset"
  }

  $releaseRoot = $cli.Directory.FullName
  Copy-Item -Path (Join-Path $releaseRoot "*") -Destination $OutDir -Recurse -Force
  $outCli = Join-Path $OutDir "whisper-cli.exe"
  if (-not (Test-Path $outCli)) {
    throw "copy failed: $outCli missing"
  }

  Write-Host "==> OK -> $outCli" -ForegroundColor Green
  & $outCli -h 2>&1 | Select-Object -First 3
} finally {
  Remove-Item -Recurse -Force $tmp -ErrorAction SilentlyContinue
}
