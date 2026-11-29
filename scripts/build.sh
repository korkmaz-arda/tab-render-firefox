#!/usr/bin/env bash
# Build the AMO upload zip: dist/tab-render-<version>.zip
# Only the add-on itself goes in; dev files (dotfiles, scripts, tests, dist, Makefile) stay out.
set -euo pipefail
cd "$(dirname "$0")/.."

version=$(python3 -c 'import json; print(json.load(open("manifest.json"))["version"])')
out="dist/tab-render-$version.zip"

mkdir -p dist
rm -f "$out"
zip -qr "$out" . -x '.*' 'scripts/*' 'tests/*' 'dist/*' 'Makefile'

if unzip -Z1 "$out" | grep -qE '^(\.|scripts/|tests/|dist/|Makefile$)'; then
  echo "build: dev files leaked into $out" >&2
  exit 1
fi
echo "$out"
