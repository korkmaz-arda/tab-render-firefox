const $ = id => document.getElementById(id);
const say = text => ($('status').textContent = text);

// Keep the folder inside Downloads: no absolute paths, no "..".
const clean = v => v.replace(/\\/g, '/').split('/').map(s => s.trim())
  .filter(s => s && s !== '.' && s !== '..').join('/') || 'tab-render';

browser.storage.local.get(['dir', 'theme']).then(({ dir, theme }) => {
  $('dir').value = dir || 'tab-render';
  $('theme').value = theme || 'auto';
});

// Firefox 153+ asks before add-ons read local files. Older versions always allow it
// (and report false there), so only show the hint on 153+.
Promise.all([browser.runtime.getBrowserInfo(), browser.extension.isAllowedFileSchemeAccess()])
  .then(([{ version }, allowed]) => ($('hint').hidden = allowed || parseInt(version) < 153));

$('theme').onchange = () => browser.storage.local.set({ theme: $('theme').value }); // used from the next render on

$('dir').onchange = () => {
  const dir = ($('dir').value = clean($('dir').value));
  browser.storage.local.set({ dir });
};

$('render').onclick = async () => {
  const [tab] = await browser.tabs.query({ active: true, currentWindow: true });
  try {
    await browser.runtime.sendMessage({ cmd: 'render', tabId: tab.id });
    window.close();
  } catch (e) { say(e.message); }
};

$('open').onclick = async () => {
  try {
    await browser.runtime.sendMessage({ cmd: 'open' });
    window.close();
  } catch (e) { say(e.message); }
};

$('empty').onclick = async () => {
  const n = await browser.runtime.sendMessage({ cmd: 'empty' });
  say(`Removed ${n} file(s).`);
};
