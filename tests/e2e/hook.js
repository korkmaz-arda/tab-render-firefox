// Test-only background script, added to a copy of the add-on by scripts/test.py (never shipped).
// Runs E2E.steps (from e2e-config.js) with the real add-on code, then saves a JSON report to Downloads.

(async () => {
  const report = [];
  for (const [action, arg] of E2E.steps) {
    try {
      report.push(action === 'render' ? await renderUrl(E2E.base + arg) : await serially(() => empty(arg)));
    } catch (e) {
      report.push(`ERROR: ${e.message}`);
    }
  }
  const url = URL.createObjectURL(new Blob([JSON.stringify(report)], { type: 'application/json' }));
  await browser.downloads.download({ url, filename: 'e2e-report.json', saveAs: false });
})();

// Open the URL, render it like the toolbar button would, and return where it was saved.
async function renderUrl(url) {
  const tab = await browser.tabs.create({ url });
  // A new tab is briefly "complete" on about:blank, so also wait for the real URL.
  const loaded = t => t.id === tab.id && t.status === 'complete' && t.url === url;
  await new Promise(done => {
    browser.tabs.onUpdated.addListener((id, info, t) => loaded(t) && done());
    browser.tabs.get(tab.id).then(t => loaded(t) && done()); // in case it already loaded
  });
  await renderTab(tab.id);
  const { files } = await browser.storage.local.get('files');
  const path = Object.keys(files).find(p => files[p].src === url && files[p].id);
  return path.replace(`${DEFAULT_DIR}/`, '');
}
