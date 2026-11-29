const DEFAULT_DIR = 'tab-render';
const esc = s => s.replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);
const MD_EXT = /\.(md|markdown|mdown|mkd)$/i;
const pages = new Map(); // preview key -> html (last 20 kept, so reload works)

browser.runtime.onMessage.addListener(msg => {
  if (msg.cmd === 'preview') return preview(msg.tabId);
  if (msg.cmd === 'empty') return empty();
  if (msg.cmd === 'get') return Promise.resolve(pages.get(msg.key));
});

browser.commands.onCommand.addListener(async cmd => {
  const [tab] = await browser.tabs.query({ active: true, currentWindow: true });
  if (cmd === 'preview') preview(tab.id).catch(console.error);
});

async function preview(tabId) {
  const tab = await browser.tabs.get(tabId);
  if (tab.url.startsWith('file:') && !(await browser.extension.isAllowedFileSchemeAccess())) {
    throw new Error('Turn on "Access local files" in about:addons → Tab Render → Permissions.');
  }
  const [[type, text]] = await browser.tabs.executeScript(tabId, {
    code: '[document.contentType, document.body.innerText]',
  });
  if (!type.startsWith('text/') || /^text\/(html|xml)$/.test(type)) throw new Error('Not a Markdown or code tab.');

  const file = decodeURIComponent(new URL(tab.url).pathname.split('/').pop() || '');
  const isMd = type === 'text/markdown' || MD_EXT.test(file);
  const name = (isMd ? file.replace(MD_EXT, '') : file).replace(/[\\/:*?"<>|]/g, '_') || 'preview';
  const body = isMd ? await render(text, tab.url) : await renderCode(text, file);
  const html = page(name, body, await css(), isMd ? '' : 'code-view');

  // Save to Downloads/<dir>/<category>/<name>.html (category: md, py, rs, …, other)
  const category = isMd ? 'md' : (file.includes('.') && file.split('.').pop().toLowerCase().replace(/[^a-z0-9_-]/g, '')) || 'other';
  const { dir = DEFAULT_DIR, saved = [] } = await browser.storage.local.get(['dir', 'saved']);
  const url = URL.createObjectURL(new Blob([html], { type: 'text/html' }));
  const id = await browser.downloads.download({
    url, filename: `${dir}/${category}/${name}.html`, conflictAction: 'overwrite', saveAs: false,
  });
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
  await browser.storage.local.set({ saved: [...saved, id] });

  // Open the preview right of the source tab
  const key = String(id);
  pages.set(key, html);
  if (pages.size > 20) pages.delete(pages.keys().next().value);
  await browser.tabs.create({
    url: `preview.html?k=${key}`, index: tab.index + 1, openerTabId: tabId, windowId: tab.windowId,
  });
}

async function empty() {
  const { saved = [] } = await browser.storage.local.get('saved');
  for (const id of saved) {
    await browser.downloads.removeFile(id).catch(() => {}); // already gone / overwritten
    await browser.downloads.erase({ id });
  }
  await browser.storage.local.set({ saved: [] });
  return saved.length;
}

// Markdown -> safe, highlighted HTML (GitHub-like)
async function render(md, baseUrl) {
  const doc = new DOMParser().parseFromString(marked.parse(md), 'text/html');
  const body = doc.body;

  body.querySelectorAll('script,iframe,object,embed,form,style,link,meta,base').forEach(e => e.remove());
  for (const el of body.querySelectorAll('*')) {
    for (const { name, value } of [...el.attributes]) {
      if (name.startsWith('on') || /^\s*javascript:/i.test(value)) el.removeAttribute(name);
    }
  }

  // Relative links/images -> absolute (so they work from the saved file too)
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
  return `<div class="code-header"><strong>${esc(file)}</strong>`
    + ` · ${lines.length} lines · ${label}</div>`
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

// Language from file extension (or name, e.g. Dockerfile); loads all grammars on first miss.
async function findLanguage(file) {
  const f = file.toLowerCase();
  const key = f.includes('.') ? f.split('.').pop() : f;
  if (!hljs.getLanguage(key)) await loadAllLanguages();
  return hljs.getLanguage(key) ? key : null;
}

let languagesLoaded;
function loadAllLanguages() {
  const load = l => new Promise(ok => {
    const s = document.createElement('script');
    s.src = `lib/languages/${l}.min.js`;
    s.onload = s.onerror = ok;
    document.head.append(s);
  });
  return (languagesLoaded ??= Promise.all(HLJS_LANGUAGES.map(load)));
}

function page(title, body, style, cls = '') {
  return `<!doctype html>
<html><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<style>${style}</style>
</head><body><article class="markdown-body ${cls}">
${body}
</article></body></html>`;
}

async function css() {
  const get = p => fetch(browser.runtime.getURL(p)).then(r => r.text());
  const [gh, light, dark, own] = await Promise.all(
    ['lib/github-markdown.css', 'lib/hljs-github.min.css', 'lib/hljs-github-dark.min.css', 'page.css'].map(get));
  return `${gh}
@media (prefers-color-scheme: light) { ${light} }
@media (prefers-color-scheme: dark) { ${dark} }
${own}`;
}
