// Tab Render: render the current tab (Markdown or code) GitHub-style, save it to
// Downloads/<dir>/<category>/<name>.html and open it in a new tab to the right.
// Rendering and naming live in core.js; this file is the browser glue.

const DEFAULT_DIR = 'tab-render';
const pages = new Map(); // preview key -> html (last 20 kept, so a reload still works)

browser.runtime.onMessage.addListener(msg => {
  if (msg.cmd === 'render') return renderTab(msg.tabId);
  if (msg.cmd === 'empty') return serially(() => empty(msg.forget));
  if (msg.cmd === 'open') return serially(writeIndex).then(id => browser.downloads.show(id));
  if (msg.cmd === 'get') return Promise.resolve(pages.get(msg.key));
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
  if (tab.url.startsWith('file:') && !(await browser.extension.isAllowedFileSchemeAccess())) {
    throw new Error('Turn on "Access local files" in about:addons → Tab Render → Permissions.');
  }
  // Firefox shows any text file (whatever its MIME type) as a page with a single <pre>.
  const read = browser.tabs.executeScript(tabId, {
    code: `(() => {
      const pre = document.body?.children.length === 1 && document.body.querySelector(':scope > pre');
      return [document.contentType, pre && document.contentType !== 'text/html' ? pre.textContent : null];
    })()`,
  });
  // Built-in viewers (JSON, PDF, Reader view) can't be read by add-ons.
  const [[type, text]] = await read.catch(() => { throw new Error('Firefox shows this tab in a built-in viewer, which add-ons can\'t read.'); });
  if (text === null) throw new Error('Not a text tab: Firefox shows this file as a page, not as plain text.');

  const file = decodeURIComponent(new URL(tab.url).pathname.split('/').pop()) || 'index';
  const { isMd, name, category } = classify(file, type);
  const body = isMd ? await renderMarkdown(text, tab.url) : await renderCode(text, file);
  const style = (await css) + (body.includes('class="katex') ? await mathCss() : '');
  const html = page(file, body, style, isMd ? '' : 'code-view');
  const id = await serially(() => save(html, tab.url, category, name));

  pages.set(String(id), html);
  if (pages.size > 20) pages.delete(pages.keys().next().value);
  await browser.tabs.create({
    url: `preview.html?k=${id}`, index: tab.index + 1, openerTabId: tab.id, windowId: tab.windowId,
  });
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
  const { dir = DEFAULT_DIR, files = {}, index } = await browser.storage.local.get(['dir', 'files', 'index']);
  const items = Object.keys(files).filter(p => files[p].id && p.startsWith(`${dir}/`)).sort().map(p => {
    const rel = p.slice(dir.length + 1);
    return `<li><a href="${esc(rel.split('/').map(encodeURIComponent).join('/'))}">${esc(rel)}</a> · ${esc(files[p].src)}</li>`;
  });
  const body = `<h1>Tab Render</h1>${items.length ? `<ul>${items.join('')}</ul>` : '<p>No saved files.</p>'}`;
  const path = `${dir}/index.html`;
  const id = await download(page('Tab Render', body, await css, ''), path);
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

// Delete every saved file and index.html. Unless `forget` is set, the records stay,
// so a file rendered again gets its old name back. Returns the number of saved files deleted.
async function empty(forget) {
  const { files = {}, index } = await browser.storage.local.get(['files', 'index']);
  const saved = Object.values(files).filter(f => f.id);
  for (const f of [...saved, index].filter(Boolean)) {
    await browser.downloads.removeFile(f.id).catch(() => {}); // already deleted by hand
    await browser.downloads.erase({ id: f.id });
    delete f.id;
  }
  await browser.storage.local.set({ files: forget ? {} : files });
  await browser.storage.local.remove('index');
  return saved.length;
}

// All page CSS, loaded once at startup.
const css = (async () => {
  const get = p => fetch(browser.runtime.getURL(p)).then(r => r.text());
  const [gh, light, dark, own] = await Promise.all(
    ['lib/github-markdown.css', 'lib/hljs-github.min.css', 'lib/hljs-github-dark.min.css', 'page.css'].map(get));
  return `${gh}
@media (prefers-color-scheme: light) { ${light} }
@media (prefers-color-scheme: dark) { ${dark} }
${own}`;
})();
