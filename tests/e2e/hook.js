// Test-only background script, added to a copy of the add-on by scripts/test.py (never shipped).
// Runs E2E.steps (from e2e-config.js) with the real add-on code, then saves a JSON report to Downloads.

(async () => {
  const report = [];
  for (const [action, arg] of E2E.steps) {
    try {
      const run = { render: renderUrl, shortcut: shortcutUrl, index: indexPath, live: liveFile, image: localImage, theme: setTheme,
        auto: autoRender, toggle: toggleTheme, empty: emptyTwice }[action];
      report.push(await run(['render', 'shortcut'].includes(action) ? E2E.base + arg : arg));
    } catch (e) {
      report.push(`ERROR: ${e.message}`);
    }
  }
  const url = URL.createObjectURL(new Blob([JSON.stringify(report)], { type: 'application/json' }));
  await browser.downloads.download({ url, filename: 'e2e-report.json', saveAs: false });
})();

// Open the URL in a new active tab and wait until it has loaded.
async function openTab(url) {
  const tab = await browser.tabs.create({ url });
  // A new tab is briefly "complete" on about:blank, so also wait for the real URL.
  const loaded = t => t.id === tab.id && t.status === 'complete' && t.url === url;
  await new Promise(done => {
    browser.tabs.onUpdated.addListener((id, info, t) => loaded(t) && done());
    browser.tabs.get(tab.id).then(t => loaded(t) && done()); // in case it already loaded
  });
  return tab;
}

// Render like the keyboard shortcut would; return the toolbar tooltip if the icon got a "!".
async function shortcutUrl(url) {
  const tab = await openTab(url);
  await shortcut();
  const badge = await browser.browserAction.getBadgeText({ tabId: tab.id });
  return badge === '!' ? browser.browserAction.getTitle({ tabId: tab.id }) : 'no badge';
}

// Write index.html like "Open folder" does (without opening a file manager); return its path.
async function indexPath() {
  await serially(writeIndex);
  const { index } = await browser.storage.local.get('index');
  return index.path.replace(`${DEFAULT_DIR}/`, '');
}

// Auto-refresh on a real local file: render the file:// tab test.py opened (Downloads/live.md),
// overwrite the file and wait for the preview tab to show the new version.
async function liveFile() {
  const tab = (await browser.tabs.query({})).find(t => t.url === E2E.live);
  await renderTab(tab.id);
  if (![...watched.values()].some(w => w.tabId === tab.id)) return 'not watched';
  await download('# Version 2\n', 'live.md');
  const heading = () => browser.extension.getViews({ type: 'tab' }).map(v => v.document.querySelector('h1')?.textContent);
  for (let i = 0; i < 40; i++) {
    if (heading().includes('Version 2')) return 'refreshed';
    await new Promise(r => setTimeout(r, 250));
  }
  return `preview still shows ${heading()}`;
}

// Render the local file test.py opened (it shows ./dot.png); return whether the preview shows the image.
async function localImage() {
  const tab = (await browser.tabs.query({})).find(t => t.url === E2E.live);
  await renderTab(tab.id);
  const img = () => browser.extension.getViews({ type: 'tab' }).find(v => v.document.title === 'live.md')?.document.querySelector('img');
  for (let i = 0; i < 40; i++) {
    if (img()?.complete) return img().naturalWidth ? 'shown' : `not shown: ${img().src.slice(0, 80)}`;
    await new Promise(r => setTimeout(r, 250));
  }
  return 'no image';
}

// Pick a theme like the popup does; return the stored value.
async function setTheme(theme) {
  await browser.storage.local.set({ theme });
  return (await browser.storage.local.get('theme')).theme;
}

// Render like the toolbar button would, and return where it was saved.
async function renderUrl(url) {
  const tab = await openTab(url);
  await renderTab(tab.id);
  const { files } = await browser.storage.local.get('files');
  const path = Object.keys(files).find(p => files[p].src === url && files[p].id);
  return path.replace(`${DEFAULT_DIR}/`, '');
}

const sleep = ms => new Promise(r => setTimeout(r, ms));
const views = () => browser.extension.getViews({ type: 'tab' });
async function until(fn, tries = 40) {
  for (let i = 0; i < tries && !(await fn()); i++) await sleep(250);
  return fn();
}

// Auto-render on the file:// tab test.py opened: off → no preview; on → one preview, and a reload
// of the source doesn't open a second one.
async function autoRender() {
  const tab = (await browser.tabs.query({})).find(t => t.url === E2E.live);
  const previews = () => views().filter(v => v.document.title === 'live.md').length;
  const reload = async () => { await browser.tabs.reload(tab.id); await sleep(1500); };
  await browser.storage.local.set({ autoRender: false });
  await reload();
  if (previews()) return 'rendered while off';
  await browser.storage.local.set({ autoRender: true });
  await browser.tabs.reload(tab.id);
  if (!(await until(previews))) return 'not rendered';
  await reload();
  const n = previews();
  await browser.storage.local.set({ autoRender: false });
  return n === 1 ? 'rendered once' : `${n} previews`;
}

// Click the theme button in the preview of md/README.html; return the stored theme and the new label.
async function toggleTheme() {
  const { files } = await browser.storage.local.get('files');
  const key = String(files[`${DEFAULT_DIR}/md/README.html`].id);
  const view = views().find(v => v.location.search === `?k=${key}`);
  const button = await until(() => view.document.querySelector('.theme-switch'));
  button.click();
  await until(() => view.location.search !== `?k=${key}` && view.document.querySelector('.theme-switch'));
  const { theme } = await browser.storage.local.get('theme');
  return `${theme}, ${view.document.querySelector('.theme-switch').textContent}`;
}

// Empty from the real popup (opened as a tab): one click must keep the files, a second one deletes them.
async function emptyTwice() {
  const tab = await browser.tabs.create({ url: browser.runtime.getURL('popup.html') });
  const popup = await until(() => views().find(v => v.location.pathname.endsWith('/popup.html') && v.document.getElementById('empty')));
  popup.document.getElementById('empty').click();
  await sleep(500);
  if (!Object.keys((await browser.storage.local.get('files')).files ?? {}).length) return 'emptied on the first click';
  popup.document.getElementById('empty').click();
  const status = await until(() => popup.document.getElementById('status').textContent);
  await browser.tabs.remove(tab.id);
  return status;
}
