"""Run Tab Render's tests in headless Firefox (Python standard library only).

    python3 scripts/test.py unit   # core.js unit tests (tests/run.html)
    python3 scripts/test.py e2e    # the real add-on: render, save, name clashes, empty
"""
import functools
import http.server
import json
import re
import shutil
import sys
import threading
import time
from contextlib import contextmanager
from pathlib import Path
from urllib.parse import unquote

from firefox import Firefox

ROOT = Path(__file__).resolve().parent.parent


def unit():
    with Firefox() as ff:
        ff.navigate((ROOT / 'tests/run.html').as_uri())
        results = ff.run("""
            (function wait() {
              const r = document.getElementById('results').textContent;
              r ? resolve(JSON.parse(r)) : setTimeout(wait, 50);
            })();""")
    for failure in results['failed']:
        print('FAIL', failure)
    print(f"unit: {results['passed']} passed, {len(results['failed'])} failed")
    return not results['failed']


# --- End-to-end ---------------------------------------------------------------------------

# Each step runs in the real add-on. Expected: saved path (under tab-render/), number of
# files deleted, the start of an error message, or the toolbar tooltip after a shortcut error.
SCENARIO = [
    ('render', 'README.md', 'md/README.html'),
    ('render', 'app.py', 'py/app.py.html'),
    ('render', 'a.js', 'js/a.js.html'),            # served as application/x-javascript, like local .js
    ('render', 'Dockerfile', 'other/Dockerfile.html'),
    ('render', 'demo.ex', 'ex/demo.ex.html'),      # extra language, loaded on demand
    ('render', 'page.html', 'ERROR: Not a text tab'),
    ('render', 'data.json', 'ERROR: Firefox shows this tab in a built-in viewer'),
    ('shortcut', 'page.html', 'Tab Render: Not a text tab: Firefox shows this file as a page, not as plain text.'),
    ('render', 'a/README.md', 'md/a__README.html'),  # name clash: parent folder added
    ('render', 'x/a/README.md', 'md/x__a__README.html'),  # second clash: one more folder
    ('render', 'README.md', 'md/README.html'),     # same source keeps its name
    ('index', '', 'index.html'),                   # "Open folder" writes a file list
    ('empty', '', 'Removed 7 file(s).'),           # popup: asks twice, then deletes files, index.html and names
    ('render', 'a/README.md', 'md/README.html'),   # names forgotten: plain name again
    ('render', 'extras.md', 'md/extras.html'),     # math and a diagram
    ('toggle', '', 'light, Theme: Light'),        # preview's theme button: setting changed, README.html saved again
    ('theme', 'dark', 'dark'),                     # fixed theme from here on
    ('auto', '', 'rendered once'),                 # auto-render a real file:// .md tab
    ('image', '', 'shown'),                        # a local image next to a local file
    ('live', '', 'refreshed'),                     # a real file:// tab: edit the file, preview follows
    ('index', '', 'index.html'),                   # lists only what's left
]

# A 1x1 PNG, shown by the local file of the auto-refresh step.
DOT_PNG = bytes.fromhex('89504e470d0a1a0a0000000d4948445200000001000000010806000000'
                        '1f15c4890000000d49444154789c6360f8cfc0f01f0005000201a1b2'
                        'e9a20000000049454e44ae426082')

# What Firefox reports for local files of these types.
MIME = {'.md': 'text/markdown', '.js': 'application/x-javascript', '.json': 'application/json', '.html': 'text/html'}


@contextmanager
def serve(folder):
    class Handler(http.server.SimpleHTTPRequestHandler):
        def guess_type(self, path):
            return MIME.get(Path(path).suffix, 'text/plain')

        def log_message(self, *args):
            pass

    server = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Handler, directory=folder))
    threading.Thread(target=server.serve_forever, daemon=True).start()
    try:
        yield f'http://127.0.0.1:{server.server_port}/'
    finally:
        server.shutdown()


def wait_for_json(path, timeout=180):
    end = time.time() + timeout
    while time.time() < end:
        try:
            return json.loads(path.read_text())
        except (FileNotFoundError, json.JSONDecodeError):
            time.sleep(0.5)
    raise TimeoutError(f'no {path.name} after {timeout}s')


def e2e():
    with serve(ROOT / 'tests/fixtures') as base, Firefox() as ff:
        # A copy of the add-on plus the test hook. The copy may access any http page,
        # because tests can't click the toolbar button that normally grants access.
        addon = ff.dir / 'addon'
        shutil.copytree(ROOT, addon, ignore=shutil.ignore_patterns('.*', 'dist', 'scripts', 'tests'))
        shutil.copy(ROOT / 'tests/e2e/hook.js', addon / 'e2e-hook.js')
        steps = [[action, arg] for action, arg, _ in SCENARIO]
        # Add-ons can't open file:// tabs, so open the local file for the auto-refresh step here.
        live = ff.downloads / 'live.md'
        live.write_text('# Version 1\n\n![dot](dot.png)\n')
        (ff.downloads / 'dot.png').write_bytes(DOT_PNG)
        ff.navigate(live.as_uri())
        config = {'base': base, 'live': live.as_uri(), 'steps': steps}
        (addon / 'e2e-config.js').write_text(f'const E2E = {json.dumps(config)};\n')
        manifest = json.loads((addon / 'manifest.json').read_text())
        manifest['permissions'].append('<all_urls>')
        manifest['background']['scripts'] += ['e2e-config.js', 'e2e-hook.js']
        (addon / 'manifest.json').write_text(json.dumps(manifest))

        ff.install(addon)
        report = wait_for_json(ff.downloads / 'e2e-report.json')
        out = ff.downloads / 'tab-render'
        on_disk = sorted(p.relative_to(out).as_posix() for p in out.rglob('*') if p.is_file())
        read = lambda p: (out / p).read_text() if (out / p).exists() else ''
        last_file, extras, live, index = (read(p) for p in ('md/README.html', 'md/extras.html', 'md/live.html', 'index.html'))

    passed = True
    for (action, arg, expected), got in zip(SCENARIO, report):
        good = got.startswith(expected) if str(expected).startswith('ERROR') else got == expected
        passed &= good
        print(f"{'ok  ' if good else 'FAIL'} {action} {arg}: {got}" + ('' if good else f'  (expected {expected})'))

    checks = {
        'only the last three renders and index.html are left':
            (on_disk == ['index.html', 'md/README.html', 'md/extras.html', 'md/live.html'], f'found {on_disk}'),
        'index.html links exactly those three':
            (re.findall(r'href="([^"#]+)"', index) == ['md/README.html', 'md/extras.html', 'md/live.html'], f'found {re.findall(r"href=.([^ ]+)", index)}'),
        'the saved file was refreshed too': ('Version 2' in live, 'still the old version'),
        'auto theme follows the system': ('prefers-color-scheme: dark' in extras, 'no system switch'),
        'dark theme is fixed': ('prefers-color-scheme: light' not in live and 'color-scheme: dark' in live, 'not fixed dark'),
        'it is the a/ README': ('README in a' in last_file, f'found {last_file[-200:]!r}'),
        'the theme button re-saved it in light': ('color-scheme: light;' in last_file and 'prefers-color-scheme: light' not in last_file, 'not light'),
        'math rendered, fonts inside the file': ('class="katex' in extras and 'data:font/woff2' in extras, 'no katex or fonts'),
        'diagram drawn as an image, with its labels': (re.search(r'<img src="data:image/svg\+xml,[^"]*%3E(Render|%3Ctspan)', extras) and 'Render' in unquote(extras), 'no svg image or labels'),
        'saved pages carry a CSP': ('http-equiv="Content-Security-Policy"' in extras and 'http-equiv="Content-Security-Policy"' in index, 'no CSP'),
    }
    for name, (good, detail) in checks.items():
        passed &= good
        print(f"{'ok  ' if good else 'FAIL'} {name}" + ('' if good else f'  ({detail})'))
    print(f"e2e: {'passed' if passed else 'FAILED'}")
    return passed


if __name__ == '__main__':
    suites = {'unit': unit, 'e2e': e2e}
    names = sys.argv[1:] or list(suites)
    if any(n not in suites for n in names):
        sys.exit(__doc__)
    sys.exit(0 if all([suites[n]() for n in names]) else 1)
