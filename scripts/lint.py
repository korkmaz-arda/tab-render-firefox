"""Local checks (Python standard library only). AMO's own linter runs in CI (web-ext lint)."""
import json
import re
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
errors = []


def check(condition, message):
    if not condition:
        errors.append(message)


# manifest.json: valid, X.Y.Z version, every referenced file exists
manifest = json.loads((ROOT / 'manifest.json').read_text())
check(re.fullmatch(r'\d+\.\d+\.\d+', manifest['version']), 'manifest.json: version must be X.Y.Z')
action = manifest['browser_action']
for ref in [*manifest['background']['scripts'], action['default_popup'], action['default_icon'], *manifest['icons'].values()]:
    check((ROOT / ref).is_file(), f'manifest.json refers to a missing file: {ref}')

# languages.js lists exactly the files in lib/languages/
listed = sorted(re.findall(r"'([\w-]+)'", (ROOT / 'languages.js').read_text()))
on_disk = sorted(p.name.removesuffix('.min.js') for p in (ROOT / 'lib/languages').glob('*.min.js'))
check(listed == on_disk, 'languages.js is out of sync with lib/languages/ (run: make libs)')

# AMO reviewer notes name every shipped library at its pinned version
notes = (ROOT / '.github/amo-reviewer-notes.txt').read_text()
for var, version in re.findall(r'^([A-Z_]+)=(\d+\.\d+\.\d+)', (ROOT / 'scripts/update-libs.sh').read_text(), re.M):
    check(var == 'QUNIT' or f'@{version}/' in notes, f'.github/amo-reviewer-notes.txt: {var} is not at {version}')

# Repo rule: no AI attribution in tracked files or commit messages (human co-authors are fine)
AI = r'(claude|anthropic|chatgpt|openai|copilot|gemini|codex|aider|devin)'
FORBIDDEN = re.compile(rf'co-authored-by:.*{AI}|(generated|written|created) (with|by) .*{AI}|\bai[- ](generated|assisted)|written by ai', re.I)
git = lambda *args: subprocess.run(['git', '-C', str(ROOT), *args], capture_output=True, text=True).stdout
for name in git('ls-files').split('\n'):
    if name and not name.startswith(('lib/', 'tests/lib/', 'LICENSES/')) and name != 'scripts/lint.py':
        check(not FORBIDDEN.search((ROOT / name).read_text(errors='ignore')), f'attribution text in {name}')
check(not FORBIDDEN.search(git('log', '--format=%B')), 'attribution text in a commit message')

for e in errors:
    print('lint:', e)
print(f"lint: {'FAILED' if errors else 'ok'}")
sys.exit(1 if errors else 0)
