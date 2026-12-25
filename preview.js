// Show the exact HTML that was saved to disk (its scripts stay inert; copy.js runs here instead).
// When the source file changes, the background sends a new key and the page redraws in place.
async function show(key) {
  const html = await browser.runtime.sendMessage({ cmd: 'get', key });
  if (!html) return (document.body.textContent = 'Preview expired. Run it again from the original tab.');
  const doc = new DOMParser().parseFromString(html, 'text/html');
  const y = scrollY;
  document.replaceChild(document.adoptNode(doc.documentElement), document.documentElement);
  scrollTo(0, y);
  history.replaceState(null, '', `?k=${key}`); // a reload shows the latest version
  themeButton(key);
}

// Theme switch, preview only (saved files don't get it): Auto → Light → Dark. It also changes the
// popup's setting and saves the file again in the new theme.
const NEXT = { auto: 'light', light: 'dark', dark: 'auto' };
async function themeButton(key) {
  const { theme = 'auto' } = await browser.storage.local.get('theme');
  const button = Object.assign(document.createElement('button'), {
    className: 'theme-switch', type: 'button', title: 'Switch theme (also re-saves the file)',
    textContent: `Theme: ${theme[0].toUpperCase()}${theme.slice(1)}`,
  });
  button.onclick = () => browser.runtime.sendMessage({ cmd: 'theme', key, theme: NEXT[theme] })
    .then(show, e => (button.textContent = e.message));
  document.body.append(button);
}

show(new URLSearchParams(location.search).get('k'));
browser.tabs.getCurrent().then(me => browser.runtime.onMessage.addListener(msg => {
  if (msg.cmd === 'show' && msg.tabId === me.id) show(msg.key);
}));
