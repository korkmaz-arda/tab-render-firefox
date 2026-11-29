"""Print the Firefox update manifest for the current version (published with each release).

    python3 scripts/updates_json.py owner/repo > dist/updates.json

Installed copies fetch it through `update_url` in manifest.json and update themselves.
"""
import json
import sys
from pathlib import Path

manifest = json.loads((Path(__file__).resolve().parent.parent / 'manifest.json').read_text())
version, addon_id = manifest['version'], manifest['browser_specific_settings']['gecko']['id']
link = f'https://github.com/{sys.argv[1]}/releases/download/v{version}/tab-render-{version}.xpi'
print(json.dumps({'addons': {addon_id: {'updates': [{'version': version, 'update_link': link}]}}}, indent=2))
