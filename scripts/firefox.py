"""Headless Firefox driven over Marionette, using only the Python standard library.

    with Firefox() as ff:
        ff.navigate('file:///…/page.html')
        value = ff.run('resolve(document.title)')

Works with regular and Snap Firefox. Snap can't see /tmp, so its scratch folder lives
under ~/snap/firefox/common. Set FIREFOX to use a specific binary.
"""
import json
import os
import shutil
import socket
import subprocess
import sys
import tempfile
import time
from pathlib import Path


def find_firefox():
    exe = os.environ.get('FIREFOX') or shutil.which('firefox')
    if not exe:
        sys.exit('Firefox not found. Install it or set FIREFOX=/path/to/firefox.')
    return exe


def is_snap(exe):
    path = Path(exe).resolve()  # /snap/bin/firefox resolves to snapd itself, so check both
    return '/snap/' in f'{exe} {path}' or b'snap' in path.read_bytes()[:4096]  # Ubuntu's wrapper script


def free_port():
    with socket.socket() as s:
        s.bind(('127.0.0.1', 0))
        return s.getsockname()[1]


class Firefox:
    def __init__(self):
        exe = find_firefox()
        base = Path.home() / 'snap/firefox/common' if is_snap(exe) else Path(tempfile.gettempdir())
        base.mkdir(parents=True, exist_ok=True)
        self.dir = Path(tempfile.mkdtemp(prefix='tab-render-test-', dir=base))
        self.downloads = self.dir / 'downloads'
        profile = self.dir / 'profile'
        self.downloads.mkdir()
        profile.mkdir()

        port = free_port()
        prefs = {
            'marionette.port': port,
            'browser.download.dir': str(self.downloads),
            'browser.download.folderList': 2,
            'browser.download.useDownloadDir': True,
            'browser.shell.checkDefaultBrowser': False,
            'datareporting.policy.dataSubmissionEnabled': False,
            'extensions.webextensions.fileSchemeAccess.requireOptIn': False,  # file:// without the per-add-on toggle
        }
        (profile / 'user.js').write_text(''.join(f'user_pref("{k}", {json.dumps(v)});\n' for k, v in prefs.items()))

        self.log = open(self.dir / 'firefox.log', 'w')
        self.proc = subprocess.Popen([exe, '--headless', '--marionette', '--no-remote', '--profile', str(profile)],
                                     stdout=self.log, stderr=subprocess.STDOUT)
        self.buf = b''
        self.last_id = 0
        try:
            self.sock = self._connect(port)
            self._read()  # server hello
            self.cmd('WebDriver:NewSession')
        except Exception:
            self.close(failed=True)
            raise

    # --- Marionette protocol: messages are "<length>:<json>" over TCP -------------------

    def _connect(self, port, timeout=90):
        end = time.time() + timeout
        while time.time() < end:
            try:
                return socket.create_connection(('127.0.0.1', port), timeout=180)
            except OSError:
                time.sleep(0.3)
        raise RuntimeError('Firefox did not start')

    def _fill(self, condition):
        while not condition():
            chunk = self.sock.recv(65536)
            if not chunk:
                raise ConnectionError('Firefox closed the connection')
            self.buf += chunk

    def _read(self):
        self._fill(lambda: b':' in self.buf)
        size, rest = self.buf.split(b':', 1)
        self.buf = rest
        self._fill(lambda: len(self.buf) >= int(size))
        message, self.buf = self.buf[:int(size)], self.buf[int(size):]
        return json.loads(message)

    def cmd(self, name, params=None):
        self.last_id += 1
        data = json.dumps([0, self.last_id, name, params or {}]).encode()
        self.sock.sendall(b'%d:%s' % (len(data), data))
        _, _, error, result = self._read()
        if error:
            raise RuntimeError(f'{name}: {error.get("message") or error}')
        return result

    # --- Helpers --------------------------------------------------------------------------

    def install(self, path):
        """Install an unpacked add-on until Firefox closes."""
        return self.cmd('Addon:Install', {'path': str(path), 'temporary': True})

    def navigate(self, url):
        self.cmd('WebDriver:Navigate', {'url': url})

    def run(self, js, timeout=60):
        """Run JS in the current page. It must call resolve(value)."""
        self.cmd('WebDriver:SetTimeouts', {'script': timeout * 1000})
        return self.cmd('WebDriver:ExecuteAsyncScript', {'script': f'const resolve = arguments[0];\n{js}'})['value']

    def close(self, failed=False):
        try:
            self.cmd('Marionette:Quit', {'flags': ['eForceQuit']})
        except Exception:
            pass
        try:
            self.proc.wait(15)
        except subprocess.TimeoutExpired:
            self.proc.kill()
        self.log.close()
        if failed:  # show Firefox's own output, mostly for CI
            print((self.dir / 'firefox.log').read_text()[-4000:], file=sys.stderr)
        shutil.rmtree(self.dir, ignore_errors=True)

    def __enter__(self):
        return self

    def __exit__(self, exc_type, *_):
        self.close(failed=exc_type is not None)
