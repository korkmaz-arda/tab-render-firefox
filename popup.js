const $ = id => document.getElementById(id);
const say = text => ($('status').textContent = text);

// Keep the folder inside Downloads: no absolute paths, no "..".
const clean = v => v.replace(/\\/g, '/').split('/').map(s => s.trim())
  .filter(s => s && s !== '.' && s !== '..').join('/') || 'tab-render';

browser.storage.local.get(['dir', 'theme']).then(({ dir, theme }) => {
  $('dir').value = dir || 'tab-render';
  $('theme').value = theme || 'auto';
});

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
