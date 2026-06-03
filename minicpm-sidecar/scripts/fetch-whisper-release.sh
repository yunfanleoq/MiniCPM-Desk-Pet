#!/usr/bin/env bash
# fetch-whisper-release.sh — download official whisper.cpp whisper-cli binary.
#
# Output: minicpm-sidecar/bin/<triple>/whisper-cli[.exe] (+ DLLs on Windows)
#
# Honors: WHISPER_CPP_RELEASE (default v1.8.5)

set -euo pipefail
HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT="$(cd "$HERE/.." && pwd)"
TAG="${WHISPER_CPP_RELEASE:-v1.8.5}"

case "$(uname -s)/$(uname -m)" in
  Darwin/arm64)  ASSET="whisper-bin-arm64.zip"; TRIPLE="mac-arm64" ;;
  Darwin/x86_64) ASSET="whisper-bin-x64.zip";   TRIPLE="mac-x64" ;;
  Linux/x86_64)  ASSET="whisper-bin-x64.zip";   TRIPLE="linux-x64" ;;
  Linux/aarch64) ASSET="whisper-bin-arm64.zip"; TRIPLE="linux-arm64" ;;
  *)
    echo "Unsupported platform — use fetch-whisper-release.ps1 on Windows" >&2
    exit 1
    ;;
esac

OUT="$ROOT/bin/$TRIPLE"
URL="https://github.com/ggml-org/whisper.cpp/releases/download/${TAG}/${ASSET}"
TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT

echo "==> Fetch whisper.cpp ${TAG}: ${ASSET}"
mkdir -p "$OUT"
curl -fsSL "$URL" -o "$TMP/archive.zip"
unzip -q "$TMP/archive.zip" -d "$TMP/extract"

CLI="$(find "$TMP/extract" -name 'whisper-cli' -o -name 'whisper-cli.exe' | head -n1)"
if [[ -z "$CLI" ]]; then
  echo "whisper-cli not found in archive" >&2
  exit 1
fi

cp -a "$(dirname "$CLI")/"* "$OUT/"
chmod +x "$OUT/whisper-cli" 2>/dev/null || true
echo "==> OK -> $OUT/whisper-cli"
