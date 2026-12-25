// Tab Render: render the current tab (Markdown or code) GitHub-style, save it to
// Downloads/<dir>/<category>/<name>.html and open it in a new tab to the right.
// Rendering and naming live in core.js; this file is the browser glue.

const DEFAULT_DIR = 'tab-render';
const pages = new Map(); // preview key -> { html, body, … } (recent ones kept, so a reload or theme switch still works)

browser.runtime.onMessage.addListener(msg => {
  if (msg.cmd === 'render') return renderTab(msg.tabId);
  if (msg.cmd === 'empty') return serially(empty);
  if (msg.cmd === 'open') return serially(writeIndex).then(id => browser.downloads.show(id));
  if (msg.cmd === 'get') return Promise.resolve(pages.get(msg.key)?.html);
  if (msg.cmd === 'theme') return retheme(msg.key, msg.theme);
});

browser.commands.onCommand.addListener(cmd => cmd === 'render' && shortcut());
browser.browserAction.setBadgeBackgroundColor({ color: '#d1242f' });

// The shortcut has no popup to show errors in, so it flags the toolbar icon instead.
async function shortcut() {
  const [tab] = await browser.tabs.query({ active: true, currentWindow: true });
  await renderTab(tab.id).catch(e => flag(tab.id, e.message));
}

// "!" badge with the error as tooltip, for this tab only (Firefox clears it when the tab navigates).
function flag(tabId, error) {
  browser.browserAction.setBadgeText({ tabId, text: error ? '!' : '' });
  browser.browserAction.setTitle({ tabId, title: error ? `Tab Render: ${error}` : null });
}

async function renderTab(tabId) {
  flag(tabId); // clear an earlier error
  const tab = await browser.tabs.get(tabId);
  // Firefox shows any text file (whatever its MIME type) as a page with a single <pre>.
  const read = browser.tabs.executeScript(tabId, {
    code: `(() => {
      const pre = document.body?.children.length === 1 && document.body.querySelector(':scope > pre');
      return [document.contentType, pre && document.contentType !== 'text/html' ? pre.textContent : null];
    })()`,
  });
  // Unreadable: a local file without the Firefox 153+ opt-in, or a built-in viewer (JSON, PDF, Reader view).
  // Only check the opt-in now: before Firefox 153 isAllowedFileSchemeAccess() is always false.
  const [[type, text]] = await read.catch(async () => {
    throw new Error(tab.url.startsWith('file:') && !(await browser.extension.isAllowedFileSchemeAccess())
      ? 'Turn on "Access local files" in about:addons → Tab Render → Permissions.'
      : 'Firefox shows this tab in a built-in viewer, which add-ons can\'t read.');
  });
  if (text === null) throw new Error('Not a text tab: Firefox shows this file as a page, not as plain text.');

  const key = await renderAndSave(tabId, tab.url, type, text);
  const preview = await browser.tabs.create({
    url: `preview.html?k=${key}`, index: tab.index + 1, openerTabId: tab.id, windowId: tab.windowId,
  });
  if (tab.url.startsWith('file:')) watched.set(preview.id, { tabId, url: tab.url, type, text, checked: 0 });
}

// Render `text` (the content of `url`, open in `tabId`), save it, and keep it for preview tabs.
// Returns the preview key.
async function renderAndSave(tabId, url, type, text) {
  if (text.length > MAX_SIZE) throw new Error(`Too big to render: ${(text.length / 1e6).toFixed(1)} MB (the limit is ${MAX_SIZE / 1e6} MB).`);
  const file = decode(new URL(url).pathname.split('/').pop()) || 'index';
  const { isMd, name, category } = classify(file, type);
  const body = isMd ? await renderMarkdown(text, url, embedFrom(tabId)) : await renderCode(text, file);
  return compose({ url, file, name, category, body, cls: isMd ? '' : 'code-view' });
}

// Wrap a rendered body in a page with the current theme, save it and keep it for preview tabs.
// Returns the preview key.
async function compose(entry) {
  const { theme = 'auto' } = await browser.storage.local.get('theme');
  const style = (await css(theme)) + (entry.body.includes('class="katex') ? await mathCss() : '');
  const html = await page(entry.file, entry.body, style, entry.cls, await copyJs);
  const id = String(await serially(() => save(html, entry.url, entry.category, entry.name)));
  pages.set(id, { ...entry, html });
  const total = () => [...pages.values()].reduce((n, p) => n + p.html.length + p.body.length, 0);
  while (pages.size > 1 && (pages.size > 20 || total() > 100e6)) pages.delete(pages.keys().next().value);
  return id;
}

// The preview's theme button: store the theme (as the popup does) and save that page again in it,
// so the file on disk matches the preview. Returns the new preview key.
async function retheme(key, theme) {
  const entry = pages.get(key);
  if (!entry) throw new Error('Preview expired. Run it again from the original tab.');
  await browser.storage.local.set({ theme });
  return compose(entry);
}

// A local image as a data: URL (up to 5 MB), or null. Read through the source tab, because the
// add-on's own pages can't fetch file:// URLs.
const embedFrom = tabId => url => browser.tabs.executeScript(tabId, {
  code: `fetch(${JSON.stringify(url)}).then(r => r.blob()).then(b => b.size > 5e6 || !b.type.startsWith('image/') ? null
    : new Promise(done => { const f = new FileReader(); f.onload = () => done(f.result); f.readAsDataURL(b); }))`,
}).then(([data]) => data, () => null);

// ---------------------------------------------------------------------------
// Auto-render (popup setting, off by default): a local Markdown file renders as soon as it has
// loaded, unless it already has a preview (auto-refresh keeps that one current).

browser.tabs.onUpdated.addListener(async (tabId, { status }, tab) => {
  if (status !== 'complete' || !MD_EXT.test(new URL(tab.url).pathname)) return;
  if ([...watched.values()].some(w => w.tabId === tabId && w.url === tab.url)) return;
  if (!(await browser.storage.local.get('autoRender')).autoRender) return;
  renderTab(tabId).catch(e => flag(tabId, e.message));
}, { urls: ['file:///*'], properties: ['status'] });

// ---------------------------------------------------------------------------
// Auto-refresh: while a preview of a local file is the tab on show, re-read the file every 2 s
// (every 10 s over 1 MB) from its original tab and redraw the preview when it changed.
// Web URLs aren't polled.

const watched = new Map(); // preview tab id -> { tabId, url, type, text, checked } of the source tab
setInterval(() => watched.forEach(refresh), 2000);
browser.tabs.onRemoved.addListener(closed => {
  for (const [preview, w] of watched) if (preview === closed || w.tabId === closed) watched.delete(preview);
});

async function refresh(w, preview) {
  if (w.busy || (w.text.length > 1e6 && Date.now() - w.checked < 10_000)) return;
  w.busy = true;
  try {
    if (!(await browser.tabs.get(preview)).active) return; // in the background: nobody is looking
    w.checked = Date.now();
    if ((await browser.tabs.get(w.tabId)).url !== w.url) return watched.delete(preview); // tab moved on
    const [text] = await browser.tabs.executeScript(w.tabId, { code: 'fetch(location.href, { cache: "no-store" }).then(r => r.text())' });
    if (text === w.text) return;
    w.text = text;
    browser.runtime.sendMessage({ cmd: 'show', tabId: preview, key: await renderAndSave(w.tabId, w.url, w.type, text) });
  } catch { /* file gone or unreadable: try again next time */ }
  finally { w.busy = false; }
}

// ---------------------------------------------------------------------------
// Saved files. storage.local `files` records who owns each saved path:
//   { "tab-render/md/README.html": { src: "file:///…/README.md", id: 42 } }
// `id` is the Firefox download id, needed to delete the file later.

// Storage updates run one at a time, so two quick renders can't overwrite each other's records.
let queue = Promise.resolve();
const serially = fn => (queue = queue.catch(() => {}).then(fn));

async function save(html, src, category, name) {
  const { dir = DEFAULT_DIR, files = {} } = await browser.storage.local.get(['dir', 'files']);
  const path = freePath(`${dir}/${category}`, name, src, files);
  const id = await download(html, path);
  const old = files[path]?.id;
  if (old) browser.downloads.erase({ id: old }); // one history entry per file
  files[path] = { src, id };
  await browser.storage.local.set({ files });
  return id;
}

// "Open folder": Firefox can only open the folder of a file it downloaded, so write
// <dir>/index.html, a list of every saved file, for it to show. Returns its download id.
async function writeIndex() {
  const { dir = DEFAULT_DIR, files = {}, index, theme = 'auto' } = await browser.storage.local.get(['dir', 'files', 'index', 'theme']);
  const items = Object.keys(files).filter(p => files[p].id && p.startsWith(`${dir}/`)).sort().map(p => {
    const rel = p.slice(dir.length + 1);
    return `<li><a href="${esc(rel.split('/').map(encodeURIComponent).join('/'))}">${esc(rel)}</a> · ${esc(files[p].src)}</li>`;
  });
  const body = `<h1>Tab Render</h1>${items.length ? `<ul>${items.join('')}</ul>` : '<p>No saved files.</p>'}`;
  const path = `${dir}/index.html`;
  const id = await download(await page('Tab Render', body, await css(theme), ''), path);
  if (index) {
    if (index.path !== path) await browser.downloads.removeFile(index.id).catch(() => {}); // folder was changed
    browser.downloads.erase({ id: index.id });
  }
  await browser.storage.local.set({ index: { path, id } });
  return id;
}

// Write `html` to Downloads/<path> and wait until it's on disk. Returns the download id.
async function download(html, path) {
  const url = URL.createObjectURL(new Blob([html], { type: 'text/html' }));
  try {
    const id = await browser.downloads.download({ url, filename: path, conflictAction: 'overwrite', saveAs: false });
    await written(id); // only finished files can be deleted later
    return id;
  } finally {
    setTimeout(() => URL.revokeObjectURL(url), 60_000);
  }
}

// Resolves once download `id` has written its file (download() resolves when it starts).
function written(id) {
  return new Promise((done, fail) => {
    const check = async () => {
      const [d] = await browser.downloads.search({ id });
      if (d?.state === 'in_progress') return;
      browser.downloads.onChanged.removeListener(check);
      d?.state === 'complete' ? done() : fail(new Error(`Couldn't save the file (${d?.error || 'cancelled'}).`));
    };
    browser.downloads.onChanged.addListener(check);
    check();
  });
}

// Delete every saved file and index.html, and forget the names, so the next files
// start with plain names again. Returns the number of saved files deleted.
async function empty() {
  const { files = {}, index } = await browser.storage.local.get(['files', 'index']);
  const saved = Object.values(files);
  for (const f of [...saved, index].filter(Boolean)) {
    await browser.downloads.removeFile(f.id).catch(() => {}); // already deleted by hand
    await browser.downloads.erase({ id: f.id });
  }
  await browser.storage.local.remove(['files', 'index']);
  return saved.length;
}

const copyJs = fetch(browser.runtime.getURL('copy.js')).then(r => r.text());

// Page CSS for a theme, loaded once per theme. "auto" follows the system; "light" and "dark"
// use GitHub's fixed stylesheets.
const styles = {};
const css = theme => (styles[theme] ??= (async () => {
  const get = p => fetch(browser.runtime.getURL(p)).then(r => r.text());
  const own = await get('page.css');
  if (theme !== 'light' && theme !== 'dark') {
    const [gh, light, dark] = await Promise.all(['lib/github-markdown.css', 'lib/hljs-github.min.css', 'lib/hljs-github-dark.min.css'].map(get));
    return `${gh}
@media (prefers-color-scheme: light) { ${light} }
@media (prefers-color-scheme: dark) { ${dark} }
${own}`;
  }
  const dark = theme === 'dark';
  const [gh, hl] = await Promise.all([`lib/github-markdown-${theme}.css`, `lib/hljs-github${dark ? '-dark' : ''}.min.css`].map(get));
  return `${gh}\n${hl}\n${own}\n:root { color-scheme: ${theme}; } body { background: ${dark ? '#0d1117' : '#fff'}; }`;
})());
