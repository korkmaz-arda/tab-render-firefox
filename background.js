// Tab Render: render the current tab (Markdown or code) GitHub-style, save it to
// Downloads/<dir>/<category>/<name>.html and open it in a new tab to the right.

const DEFAULT_DIR = 'tab-render';
const MD_EXT = /\.(md|markdown|mdown|mkd)$/i;
const esc = s => s.replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);
const extOf = file => (file.includes('.') ? file.split('.').pop().toLowerCase() : '');

const pages = new Map(); // preview key -> html (last 20 kept, so a reload still works)

browser.runtime.onMessage.addListener(msg => {
  if (msg.cmd === 'render') return renderTab(msg.tabId);
  if (msg.cmd === 'empty') return serially(() => empty(msg.forget));
  if (msg.cmd === 'get') return Promise.resolve(pages.get(msg.key));
});

browser.commands.onCommand.addListener(async cmd => {
  const [tab] = await browser.tabs.query({ active: true, currentWindow: true });
  if (cmd === 'render') renderTab(tab.id).catch(console.error);
});

async function renderTab(tabId) {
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
  const isMd = type === 'text/markdown' || MD_EXT.test(file);
  const body = isMd ? await renderMarkdown(text, tab.url) : await renderCode(text, file);
  const html = page(file, body, await css, isMd ? '' : 'code-view');

  const name = isMd ? file.replace(MD_EXT, '') : file;
  const category = isMd ? 'md' : extOf(file).replace(/[^a-z0-9_-]/g, '') || 'other';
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
  const url = URL.createObjectURL(new Blob([html], { type: 'text/html' }));
  try {
    const id = await browser.downloads.download({ url, filename: path, conflictAction: 'overwrite', saveAs: false });
    const old = files[path]?.id;
    if (old) browser.downloads.erase({ id: old }); // one history entry per file
    files[path] = { src, id };
    await browser.storage.local.set({ files });
    return id;
  } finally {
    setTimeout(() => URL.revokeObjectURL(url), 60_000);
  }
}

// "README.html" if free (or already ours). If another source owns it, prefix
// parent folders until it's free: "proj__README.html", "dev__proj__README.html", …
function freePath(folder, name, src, files) {
  const url = new URL(src);
  const parents = [url.host, ...url.pathname.split('/').slice(1, -1).map(decodeURIComponent)].filter(Boolean);
  for (let depth = 0; ; depth++) {
    const base = [...parents.slice(parents.length - depth), name].join('__').replace(/[\\/:*?"<>|]/g, '_');
    const path = `${folder}/${base}.html`;
    const owner = files[path]?.src;
    if (!owner || owner === src || depth === parents.length) return path;
  }
}

// Delete every saved file. Unless `forget` is set, the records stay,
// so a file rendered again gets its old name back.
async function empty(forget) {
  const { files = {} } = await browser.storage.local.get('files');
  const saved = Object.values(files).filter(f => f.id);
  for (const f of saved) {
    await browser.downloads.removeFile(f.id).catch(() => {}); // already deleted by hand
    await browser.downloads.erase({ id: f.id });
    delete f.id;
  }
  await browser.storage.local.set({ files: forget ? {} : files });
  return saved.length;
}

// ---------------------------------------------------------------------------
// Rendering

// Markdown -> safe, highlighted HTML (GitHub-like)
async function renderMarkdown(md, baseUrl) {
  const body = new DOMParser().parseFromString(marked.parse(md), 'text/html').body;

  // Strip active content
  body.querySelectorAll('script,iframe,object,embed,form,style,link,meta,base').forEach(e => e.remove());
  for (const el of body.querySelectorAll('*')) {
    for (const { name, value } of [...el.attributes]) {
      if (name.startsWith('on') || /^\s*javascript:/i.test(value)) el.removeAttribute(name);
    }
  }

  // Relative links/images -> absolute, so they work from the saved file too
  for (const [sel, attr] of [['img[src]', 'src'], ['a[href]', 'href']]) {
    for (const el of body.querySelectorAll(sel)) {
      const v = el.getAttribute(attr);
      if (!v.startsWith('#')) try { el.setAttribute(attr, new URL(v, baseUrl).href); } catch {}
    }
  }

  // Highlight fenced code that names a language (as GitHub does)
  const blocks = [...body.querySelectorAll('pre code[class*="language-"]')];
  const langOf = el => el.className.match(/language-(\S+)/)[1];
  if (blocks.some(el => !hljs.getLanguage(langOf(el)))) await loadAllLanguages();
  blocks.forEach(el => hljs.getLanguage(langOf(el)) && hljs.highlightElement(el));

  // Heading anchors (GitHub-style slugs)
  const seen = {};
  body.querySelectorAll('h1,h2,h3,h4,h5,h6').forEach(h => {
    let id = h.textContent.trim().toLowerCase().replace(/[^\p{L}\p{N}\p{M}\s_-]/gu, '').replace(/\s/g, '-');
    id = id in seen ? `${id}-${++seen[id]}` : ((seen[id] = 0), id);
    h.id = id;
  });

  return body.innerHTML;
}

// Code file -> GitHub-style file view (header, line numbers, #L anchors)
async function renderCode(text, file) {
  const lang = await findLanguage(file);
  const res = lang ? hljs.highlight(text, { language: lang, ignoreIllegals: true })
    : text.length < 100_000 ? hljs.highlightAuto(text) : hljs.highlight(text, { language: 'plaintext' });
  const lines = splitLines(res.value);
  if (lines.length > 1 && lines.at(-1) === '') lines.pop();
  const label = hljs.getLanguage(res.language)?.name || 'Plain text';
  const rows = lines.map((l, i) =>
    `<div class="line" id="L${i + 1}"><a class="ln" href="#L${i + 1}">${i + 1}</a><span class="lc">${l}</span></div>`).join('');
  return `<div class="code-header"><strong>${esc(file)}</strong> · ${lines.length} lines · ${label}</div>`
    + `<pre class="code-lines hljs" style="--ln-width:${String(lines.length).length}ch">${rows}</pre>`;
}

// Split highlighted HTML into lines, re-opening spans that cross a newline.
function splitLines(html) {
  const lines = [], open = [];
  let cur = '';
  for (const tok of html.match(/<span[^>]*>|<\/span>|[^<\n]+|\n/g) || []) {
    if (tok === '\n') { lines.push(cur + '</span>'.repeat(open.length)); cur = open.join(''); }
    else if (tok === '</span>') { open.pop(); cur += tok; }
    else { if (tok.startsWith('<span')) open.push(tok); cur += tok; }
  }
  lines.push(cur);
  return lines;
}

// Language from the file extension, or the name for files like "Dockerfile".
async function findLanguage(file) {
  const key = extOf(file) || file.toLowerCase();
  if (!hljs.getLanguage(key)) await loadAllLanguages();
  return hljs.getLanguage(key) ? key : null;
}

// The 36 common languages ship in highlight.min.js; the rest load once, on first need.
let languagesLoaded;
function loadAllLanguages() {
  const load = l => new Promise(done => {
    const s = document.createElement('script');
    s.src = `lib/languages/${l}.min.js`;
    s.onload = s.onerror = done;
    document.head.append(s);
  });
  return (languagesLoaded ??= Promise.all(HLJS_LANGUAGES.map(load)));
}

// Self-contained page: all CSS inlined, so the saved file works on its own.
function page(title, body, style, cls) {
  return `<!doctype html>
<html><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<style>${style}</style>
</head><body><article class="markdown-body ${cls}">
${body}
</article></body></html>`;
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
