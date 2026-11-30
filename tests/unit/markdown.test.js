// renderMarkdown(), sanitize(), slugify()

const renderMd = async (src, base = 'file:///docs/README.md') =>
  new DOMParser().parseFromString(await renderMarkdown(src, base), 'text/html').body;

test('markdown: removes scripts, inline handlers and javascript: links', async () => {
  const body = await renderMd('<script>alert(1)</script>\n\n<img src="x.png" onerror="alert(1)">\n\n[x](javascript:alert(1))');
  ok(!body.querySelector('script'), 'script kept');
  ok(!body.querySelector('[onerror]'), 'onerror kept');
  ok(!body.querySelector('[href^="javascript"]'), 'javascript: link kept');
});

test('sanitize: drops frames, forms, styles and encoded javascript: URLs', () => {
  const body = sanitize('<iframe src="x"></iframe><form><input></form><style>*{}</style>'
    + '<a href="jav&#x09;ascript:alert(1)">a</a><svg><a href="javascript:alert(1)"><text>b</text></a></svg>');
  ok(!body.querySelector('iframe, form, style'), 'frame, form or style kept');
  ok(![...body.querySelectorAll('a')].some(a => /script/i.test(a.getAttribute('href') ?? '')), 'javascript: link kept');
});

test('markdown: relative links and images become absolute, #anchors stay', async () => {
  const body = await renderMd('[doc](other.md) ![pic](img/a.png) [top](#intro)');
  const [doc, top] = body.querySelectorAll('a');
  eq(doc.getAttribute('href'), 'file:///docs/other.md');
  eq(body.querySelector('img').getAttribute('src'), 'file:///docs/img/a.png');
  eq(top.getAttribute('href'), '#intro');
});

test('markdown: GitHub-style heading anchors, repeats numbered', async () => {
  const body = await renderMd('# Hello, World!\n## Hello, World!');
  eq([...body.querySelectorAll('h1, h2')].map(h => h.id), ['hello-world', 'hello-world-1']);
});

test('markdown: tables and task lists', async () => {
  const body = await renderMd('| a | b |\n|---|---|\n| 1 | 2 |\n\n- [x] done\n- [ ] todo');
  ok(body.querySelector('table td'), 'no table');
  eq(body.querySelectorAll('input[type=checkbox]').length, 2);
});

test('markdown: fenced code in an extra language is highlighted', async () => {
  const body = await renderMd('```haskell\nmain = putStrLn "hi"\n```');
  ok(body.querySelector('code.hljs [class^="hljs-"]'), 'no highlight spans');
});

test('slugify: keeps letters and digits in any script', () => {
  eq(slugify('Ünïcode 123 — Test', {}), 'ünïcode-123--test');
});

test('markdown: local images are embedded when readable, web images stay links', async () => {
  const embed = async url => (url.endsWith('ok.png') ? 'data:image/png;base64,AAAA' : null);
  const body = new DOMParser().parseFromString(await renderMarkdown('![a](ok.png) ![b](big.png) ![c](https://x.test/c.png)',
    'file:///docs/README.md', embed), 'text/html').body;
  eq([...body.querySelectorAll('img')].map(i => i.getAttribute('src')),
    ['data:image/png;base64,AAAA', 'file:///docs/big.png', 'https://x.test/c.png']);
});
