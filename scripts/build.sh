#!/usr/bin/env bash
# Build the AMO upload zip: dist/tab-render-<version>.zip
# Only the add-on itself goes in; dev files (dotfiles, docs, scripts, tests, dist, Makefile, ESLint config) stay out.
set -euo pipefail
cd "$(dirname "$0")/.."

version=$(python3 -c 'import json; print(json.load(open("manifest.json"))["version"])')
out="dist/tab-render-$version.zip"

mkdir -p dist
rm -f "$out"
zip -qr "$out" . -x '.*' 'docs/*' 'scripts/*' 'tests/*' 'dist/*' 'node_modules/*' 'Makefile' 'eslint.config.mjs'

if unzip -Z1 "$out" | grep -qE '^(\.|docs/|scripts/|tests/|dist/|node_modules/|Makefile$|eslint\.config\.mjs$)'; then
  echo "build: dev files leaked into $out" >&2
  exit 1
fi
echo "$out"
