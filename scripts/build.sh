#!/usr/bin/env bash
# Build the AMO upload zip next to the repo: ../tab-render-<version>.zip
# Dev-only files (git, scripts) are left out.
set -euo pipefail
cd "$(dirname "$0")/.."

version=$(grep -oP '"version":\s*"\K[^"]+' manifest.json)
out="../tab-render-$version.zip"

rm -f "$out"
zip -qr "$out" . -x '.git/*' '.gitignore' 'scripts/*'
echo "$out"
