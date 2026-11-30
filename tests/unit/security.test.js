// Hostile Markdown: nothing may run, cover the page, fake a form or load something unasked.

test('security: inline styles keep layout only (no overlay, no URLs)', async () => {
  const body = await renderMd('<div style="position:fixed;inset:0;z-index:9;background:url(https://evil.test/x);color:red">x</div>'
    + '<p style="background-image:image-set(&quot;https://evil.test/y&quot; 1x);margin-left:1em">y</p>');
  const [div, p] = body.querySelectorAll('div, p');
  ok(div.style.color === 'red' && !div.style.position && !div.style.zIndex && !div.style.background, div.getAttribute('style'));
  eq(p.getAttribute('style'), 'margin-left: 1em;');
  ok(!body.innerHTML.includes('evil.test'), 'URL kept');
});

test('security: no form controls; task-list checkboxes are read-only', async () => {
  const body = await renderMd('<input type="password"><input type="text"><button>OK</button><textarea></textarea><select></select>\n\n- [x] done');
  ok(!body.querySelector('button, textarea, select, input:not([type=checkbox])'), 'form control kept');
  ok(body.querySelector('input[type=checkbox][disabled]'), 'checkbox missing or editable');
});

test('security: no autoplay, meta, base, data: links or nested-markup tricks', async () => {
  const body = await renderMd('<video src="v.mp4" autoplay></video><meta http-equiv="refresh" content="0;url=https://evil.test">'
    + '<base href="https://evil.test/"><a href="data:text/html,<script>alert(1)</script>">d</a>'
    + '<math><mtext><table><mglyph><style><img src=x onerror=alert(1)>');
  ok(!body.querySelector('[autoplay], meta, base, [onerror], style, a[href^="data:"]'), body.innerHTML);
});

test('security: KaTeX commands that style or link are refused', async () => {
  const body = await renderMd('$\\htmlStyle{position:fixed}{x}$ $\\href{https://evil.test}{y}$ $\\includegraphics{https://evil.test/i.png}$');
  ok(!body.innerHTML.includes('position: fixed') && !body.querySelector('a[href], img'), body.innerHTML);
});

test('security: Mermaid can\'t lower its security level or add click actions', async () => {
  const body = await renderMd('```mermaid\n%%{init: {"securityLevel": "loose"}}%%\ngraph TD\n A --> B\n click A href "javascript:alert(1)"\n```');
  const img = body.querySelector('.mermaid img');
  ok(img, 'no diagram');
  ok(!decodeURIComponent(img.src).includes('javascript:'), 'javascript: link in the SVG');
});

test('security: saved pages carry a CSP that allows only their own script', async () => {
  const html = await page('t', '<p>x</p>', '', '', 'console.log(1)');
  const csp = new DOMParser().parseFromString(html, 'text/html').querySelector('meta[http-equiv="Content-Security-Policy"]').content;
  ok(/default-src 'none'/.test(csp) && /script-src 'sha256-[\w+/=]+'/.test(csp) && !/unsafe-eval|script-src[^;]*unsafe-inline/.test(csp), csp);
});
