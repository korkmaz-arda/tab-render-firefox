"""List pinned npm packages with a newer version (Python standard library only).

Reads the vendored libraries from scripts/update-libs.sh and the CI tools from the
`npm install` lines in .github/workflows/. Prints one Markdown line per outdated package,
with the pin's comment if it has one (e.g. why it's held back). Prints nothing when all are current.
"""
import json
import re
import urllib.request
from pathlib import Path

PACKAGES = {
    'MARKED': 'marked', 'GHCSS': 'github-markdown-css', 'HLJS': '@highlightjs/cdn-assets',
    'DOMPURIFY': 'dompurify', 'MARKED_ALERT': 'marked-alert', 'KATEX': 'katex',
    'MARKED_KATEX': 'marked-katex-extension', 'MERMAID': 'mermaid', 'QUNIT': 'qunit',
}
ROOT = Path(__file__).resolve().parent.parent
script = (ROOT / 'scripts/update-libs.sh').read_text()
pins = re.findall(r'^([A-Z_]+)=(\S+)[ \t]*(?:#[ \t]*(.*))?$', script, re.M)
missing = PACKAGES.keys() - {var for var, *_ in pins}
if missing:
    raise SystemExit(f'not pinned in update-libs.sh: {", ".join(sorted(missing))}')
packages = {(PACKAGES[var], pinned, note) for var, pinned, note in pins if var in PACKAGES}
for wf in (ROOT / '.github/workflows').glob('*.yml'):
    for line in re.findall(r'npm install .*', wf.read_text()):
        packages |= {(name, pinned, '') for name, pinned in re.findall(r'(@?[\w.-]+(?:/[\w.-]+)?)@(\d+\.\d+\.\d+)', line)}

for name, pinned, note in sorted(packages):
    with urllib.request.urlopen(f'https://registry.npmjs.org/{name}/latest', timeout=30) as r:
        latest = json.load(r)['version']
    if latest != pinned:
        print(f'- [ ] `{name}` {pinned} → {latest}' + (f' ({note})' if note else ''))
