// Tab Render core: pure rendering and naming logic, no extension APIs.
// Loaded by the add-on (background page) and by the unit tests (tests/run.html).

const MD_EXT = /\.(md|markdown|mdown|mkd)$/i;
const MAX_SIZE = 10e6;      // characters; bigger files aren't rendered
const HIGHLIGHT_SIZE = 1e6; // bigger code files are shown without colors (still with line numbers)
const ROOT = new URL('.', document.currentScript.src); // folder of this file, for lib/ paths

marked.use(markedAlert()); // GitHub alerts: > [!NOTE], > [!WARNING], …

const esc = s => s.replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);
const extOf = file => (file.includes('.') ? file.split('.').pop().toLowerCase() : '');
const decode = s => { try { return decodeURIComponent(s); } catch { return s; } }; // "%zz" stays as is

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
  const parents = [url.host, ...url.pathname.split('/').slice(1, -1).map(decode)].filter(Boolean);
  for (let depth = 0; ; depth++) {
    const base = [...parents.slice(parents.length - depth), name].join('__').replace(/[\\/:*?"<>|]/g, '_');
    const path = `${folder}/${base}.html`;
    const owner = files[path]?.src;
    if (!owner || owner === src || depth === parents.length) return path;
  }
}

// ---------------------------------------------------------------------------
// Markdown

// Markdown -> safe, highlighted HTML (GitHub-like). `embed(url)` returns a data: URL for a
// local image, or null; add-on pages can't show file:// images, so they're embedded.
async function renderMarkdown(md, baseUrl, embed = async () => null) {
  if (md.includes('$')) await loadMath();
  const body = sanitize(marked.parse(md));
  await drawDiagrams(body);

  // Relative links/images -> absolute, so they work from the saved file too
  for (const [sel, attr] of [['img[src]', 'src'], ['a[href]', 'href']]) {
    for (const el of body.querySelectorAll(sel)) {
      const v = el.getAttribute(attr);
      if (!v.startsWith('#')) try { el.setAttribute(attr, new URL(v, baseUrl).href); } catch { /* not a URL: keep it */ }
    }
  }
  const local = [...body.querySelectorAll('img[src^="file:"]')];
  const data = await Promise.all(local.map(img => embed(img.getAttribute('src'))));
  local.forEach((img, i) => data[i] && img.setAttribute('src', data[i]));

  // Highlight fenced code that names a language (as GitHub does)
  const blocks = [...body.querySelectorAll('pre code[class*="language-"]')];
  const langOf = el => el.className.match(/language-(\S+)/)[1];
  if (blocks.some(el => !hljs.getLanguage(langOf(el)))) await loadAllLanguages();
  blocks.forEach(el => hljs.getLanguage(langOf(el)) && hljs.highlightElement(el));

  const seen = {};
  body.querySelectorAll('h1,h2,h3,h4,h5,h6').forEach(h => (h.id = slugify(h.textContent, seen)));

  // Copy button on each code block (copy.js does the copying)
  for (const pre of body.querySelectorAll('pre')) {
    const block = Object.assign(body.ownerDocument.createElement('div'), { className: 'code-block' });
    pre.replaceWith(block);
    block.append(copyButton(body.ownerDocument), pre);
  }

  return body.innerHTML;
}

// HTML -> <body> without active content (scripts, frames, handlers, javascript: URLs), page-wide
// styles, autoplay or form controls (task-list checkboxes stay, read-only), like GitHub. Done by
// DOMPurify. Inline styles keep only what KaTeX uses, so nothing can cover the page or load a URL.
function sanitize(html) {
  const body = DOMPurify.sanitize(html, {
    RETURN_DOM: true, FORBID_TAGS: ['style', 'form', 'button', 'textarea', 'select'], FORBID_ATTR: ['autoplay'],
  });
  body.querySelectorAll('input:not([type=checkbox])').forEach(el => el.remove());
  body.querySelectorAll('input').forEach(el => el.setAttribute('disabled', ''));
  for (const el of body.querySelectorAll('[style]')) {
    for (const prop of [...el.style]) {
      const value = el.style.getPropertyValue(prop);
      if (!SAFE_CSS.test(prop) || /\(/.test(value) || (prop === 'position' && value !== 'relative')) el.style.removeProperty(prop);
    }
    if (!el.style.length) el.removeAttribute('style');
  }
  return body;
}
const SAFE_CSS = /^(color|background-color|(min-|max-)?(width|height)|top|bottom|left|right|position|vertical-align|alignment-baseline|baseline-(shift|source)|(margin|padding)(-\w+)?|border(-\w+)*)$/;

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
  const big = text.length > HIGHLIGHT_SIZE;
  const res = lang && !big ? hljs.highlight(text, { language: lang, ignoreIllegals: true })
    : text.length < 100_000 ? hljs.highlightAuto(text) : hljs.highlight(text, { language: 'plaintext' });
  const lines = splitLines(res.value);
  if (lines.length > 1 && lines.at(-1) === '') lines.pop();
  const label = (hljs.getLanguage(lang ?? res.language)?.name || 'Plain text') + (big && lang ? ' (too big for colors)' : '');
  const rows = lines.map((l, i) =>
    `<div class="line" id="L${i + 1}"><a class="ln" href="#L${i + 1}">${i + 1}</a><span class="lc">${l}</span></div>`).join('');
  return `<div class="code-header"><strong>${esc(file)}</strong> · ${lines.length} lines · ${label}${COPY_BUTTON}</div>`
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
const loadAllLanguages = once(() => Promise.all(HLJS_LANGUAGES.map(l => loadScript(`lib/languages/${l}.min.js`))));

// ---------------------------------------------------------------------------
// Math and diagrams: big libraries, loaded once, only when a file needs them

// $…$ and $$…$$ (GitHub syntax) rendered by KaTeX. Its plugin reads `katex` when it loads.
const loadMath = once(async () => {
  await loadScript('lib/katex/katex.min.js');
  await loadScript('lib/marked-katex-extension.umd.js');
  marked.use(markedKatex({ throwOnError: false }));
});

// KaTeX's CSS with its fonts inlined, so saved files with math work on their own.
const mathCss = once(async () => {
  const get = path => fetch(new URL(`lib/katex/${path}`, ROOT));
  const css = await (await get('katex.min.css')).text();
  const names = [...new Set(css.match(/[\w-]+\.woff2/g))];
  const fonts = Object.fromEntries(await Promise.all(names.map(async n =>
    [n, `data:font/woff2;base64,${btoa(String.fromCharCode(...new Uint8Array(await (await get(`fonts/${n}`)).arrayBuffer())))}`])));
  return css
    .replace(/,url\(fonts\/[\w-]+\.(woff|ttf)\) format\("\w+"\)/g, '') // woff2 is enough for Firefox
    .replace(/url\(fonts\/([\w-]+\.woff2)\)/g, (_, n) => `url(${fonts[n]})`);
});

const loadMermaid = once(async () => {
  await loadScript('lib/mermaid.min.js');
  // strict: labels are treated as untrusted text. No HTML labels, so the SVG needs no <foreignObject>.
  mermaid.initialize({ startOnLoad: false, securityLevel: 'strict', htmlLabels: false, flowchart: { htmlLabels: false } });
});

// ```mermaid blocks -> diagrams, like GitHub. A block Mermaid can't parse stays as code.
// Each SVG is shown as an image, so nothing in it can run, restyle the page or load a URL.
let diagrams = 0;
async function drawDiagrams(body) {
  const blocks = [...body.querySelectorAll('pre > code.language-mermaid')];
  if (blocks.length) await loadMermaid();
  for (const code of blocks) {
    try {
      const { svg } = await mermaid.render(`mermaid-${++diagrams}`, code.textContent);
      const el = DOMPurify.sanitize(svg, { USE_PROFILES: { svg: true }, ADD_TAGS: ['style'], RETURN_DOM_FRAGMENT: true }).firstElementChild;
      const [, , width, height] = el.getAttribute('viewBox').split(/[\s,]+/).map(Number);
      el.setAttribute('width', width);
      el.setAttribute('height', height);
      const img = Object.assign(document.createElement('img'), {
        src: `data:image/svg+xml,${encodeURIComponent(new XMLSerializer().serializeToString(el))}`,
        alt: code.textContent, width, height,
      });
      const div = Object.assign(document.createElement('div'), { className: 'mermaid' });
      div.append(img);
      code.parentElement.replaceWith(div);
    } catch { /* invalid diagram: leave the code block */ }
  }
}

// ---------------------------------------------------------------------------
// Helpers

// Run `fn` once; later calls get the same promise.
function once(fn) {
  let result;
  return () => (result ??= fn());
}

// Load lib/… into this page (background page or test page).
const loadScript = path => new Promise(done => {
  const s = document.createElement('script');
  s.src = new URL(path, ROOT);
  s.onload = s.onerror = done;
  document.head.append(s);
});

// ---------------------------------------------------------------------------
// Page

const copyButton = doc => Object.assign(doc.createElement('button'), { className: 'copy', type: 'button', textContent: 'Copy' });
const COPY_BUTTON = copyButton(document).outerHTML;

// Self-contained page: CSS and copy.js inlined, so the saved file works on its own.
// Its CSP lets only that script run, and loads nothing but images, media and inlined fonts.
async function page(title, body, style, cls, script = '') {
  const hash = btoa(String.fromCharCode(...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(script)))));
  const csp = `default-src 'none'; img-src * data: file:; media-src * data: file:; style-src 'unsafe-inline'; font-src data:; script-src 'sha256-${hash}'; base-uri 'none'`;
  return `<!doctype html>
<html><head><meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="${csp}">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<style>${style}</style>
</head><body><article class="markdown-body ${cls}">
${body}
</article>
<script>${script}</script></body></html>`;
}
