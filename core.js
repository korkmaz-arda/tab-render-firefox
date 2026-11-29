// Tab Render core: pure rendering and naming logic, no extension APIs.
// Loaded by the add-on (background page) and by the unit tests (tests/run.html).

const MD_EXT = /\.(md|markdown|mdown|mkd)$/i;
const ROOT = new URL('.', document.currentScript.src); // folder of this file, for lib/ paths

const esc = s => s.replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);
const extOf = file => (file.includes('.') ? file.split('.').pop().toLowerCase() : '');

// What a file is and where its rendered copy goes: md/README, py/app.py, other/Dockerfile.
function classify(file, type) {
  const isMd = type === 'text/markdown' || MD_EXT.test(file);
  return {
    isMd,
    name: isMd ? file.replace(MD_EXT, '') : file,
    category: isMd ? 'md' : extOf(file).replace(/[^a-z0-9_-]/g, '') || 'other',
  };
}

// "README.html" if free (or already ours). If another source owns it, prefix
// parent folders until it's free: "proj__README.html", "dev__proj__README.html", …
// `files` maps saved path -> { src }.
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

// ---------------------------------------------------------------------------
// Markdown

// Markdown -> safe, highlighted HTML (GitHub-like)
async function renderMarkdown(md, baseUrl) {
  const body = new DOMParser().parseFromString(marked.parse(md), 'text/html').body;
  sanitize(body);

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

  const seen = {};
  body.querySelectorAll('h1,h2,h3,h4,h5,h6').forEach(h => (h.id = slugify(h.textContent, seen)));

  return body.innerHTML;
}

// Remove active content: scripts, frames, inline handlers, javascript: URLs.
function sanitize(body) {
  body.querySelectorAll('script,iframe,object,embed,form,style,link,meta,base').forEach(e => e.remove());
  for (const el of body.querySelectorAll('*')) {
    for (const { name, value } of [...el.attributes]) {
      if (name.startsWith('on') || /^\s*javascript:/i.test(value)) el.removeAttribute(name);
    }
  }
}

// GitHub-style heading anchor; `seen` numbers repeats: "intro", "intro-1", …
function slugify(text, seen) {
  const id = text.trim().toLowerCase().replace(/[^\p{L}\p{N}\p{M}\s_-]/gu, '').replace(/\s/g, '-');
  return id in seen ? `${id}-${++seen[id]}` : ((seen[id] = 0), id);
}

// ---------------------------------------------------------------------------
// Code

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
    s.src = new URL(`lib/languages/${l}.min.js`, ROOT);
    s.onload = s.onerror = done;
    document.head.append(s);
  });
  return (languagesLoaded ??= Promise.all(HLJS_LANGUAGES.map(load)));
}

// ---------------------------------------------------------------------------
// Page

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
