"""List vendored libraries with a newer version on npm (Python standard library only).

Reads the pins from scripts/update-libs.sh. Prints one Markdown line per outdated
library, with the pin's comment if it has one (e.g. why it's held back). Prints nothing
when all are current.
"""
import json
import re
import urllib.request
from pathlib import Path

PACKAGES = {
    'MARKED': 'marked', 'GHCSS': 'github-markdown-css', 'HLJS': '@highlightjs/cdn-assets',
    'DOMPURIFY': 'dompurify', 'MARKED_ALERT': 'marked-alert', 'KATEX': 'katex',
    'MARKED_KATEX': 'marked-katex-extension', 'MERMAID': 'mermaid',
}
script = (Path(__file__).resolve().parent / 'update-libs.sh').read_text()
pins = re.findall(r'^([A-Z_]+)=(\S+)[ \t]*(?:#[ \t]*(.*))?$', script, re.M)
missing = PACKAGES.keys() - {var for var, *_ in pins}
if missing:
    raise SystemExit(f'not pinned in update-libs.sh: {", ".join(sorted(missing))}')

for var, pinned, note in pins:
    if var in PACKAGES:
        name = PACKAGES[var]
        with urllib.request.urlopen(f'https://registry.npmjs.org/{name}/latest', timeout=30) as r:
            latest = json.load(r)['version']
        if latest != pinned:
            print(f'- [ ] `{name}` {pinned} → {latest}' + (f' ({note})' if note else ''))
