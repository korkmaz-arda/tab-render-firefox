// renderMarkdown(), sanitize(), slugify()

const renderMd = async (src, base = 'file:///docs/README.md') =>
  new DOMParser().parseFromString(await renderMarkdown(src, base), 'text/html').body;

QUnit.test('markdown: removes scripts, inline handlers and javascript: links', async assert => {
  const body = await renderMd('<script>alert(1)</script>\n\n<img src="x.png" onerror="alert(1)">\n\n[x](javascript:alert(1))');
  assert.ok(!body.querySelector('script'), 'script kept');
  assert.ok(!body.querySelector('[onerror]'), 'onerror kept');
  assert.ok(!body.querySelector('[href^="javascript"]'), 'javascript: link kept');
});

QUnit.test('sanitize: drops frames, forms, styles and encoded javascript: URLs', assert => {
  const body = sanitize('<iframe src="x"></iframe><form><input></form><style>*{}</style>'
    + '<a href="jav&#x09;ascript:alert(1)">a</a><svg><a href="javascript:alert(1)"><text>b</text></a></svg>');
  assert.ok(!body.querySelector('iframe, form, style'), 'frame, form or style kept');
  assert.ok(![...body.querySelectorAll('a')].some(a => /script/i.test(a.getAttribute('href') ?? '')), 'javascript: link kept');
});

QUnit.test('markdown: relative links and images become absolute, #anchors stay', async assert => {
  const body = await renderMd('[doc](other.md) ![pic](img/a.png) [top](#intro)');
  const [doc, top] = body.querySelectorAll('a');
  assert.deepEqual(doc.getAttribute('href'), 'file:///docs/other.md');
  assert.deepEqual(body.querySelector('img').getAttribute('src'), 'file:///docs/img/a.png');
  assert.deepEqual(top.getAttribute('href'), '#intro');
});

QUnit.test('markdown: GitHub-style heading anchors, repeats numbered', async assert => {
  const body = await renderMd('# Hello, World!\n## Hello, World!');
  assert.deepEqual([...body.querySelectorAll('h1, h2')].map(h => h.id), ['hello-world', 'hello-world-1']);
});

QUnit.test('markdown: tables and task lists', async assert => {
  const body = await renderMd('| a | b |\n|---|---|\n| 1 | 2 |\n\n- [x] done\n- [ ] todo');
  assert.ok(body.querySelector('table td'), 'no table');
  assert.deepEqual(body.querySelectorAll('input[type=checkbox]').length, 2);
});

QUnit.test('markdown: fenced code in an extra language is highlighted', async assert => {
  const body = await renderMd('```haskell\nmain = putStrLn "hi"\n```');
  assert.ok(body.querySelector('code.hljs [class^="hljs-"]'), 'no highlight spans');
});

QUnit.test('slugify: keeps letters and digits in any script', assert => {
  assert.deepEqual(slugify('Ünïcode 123 — Test', {}), 'ünïcode-123--test');
});

QUnit.test('markdown: local images are embedded when readable, web images stay links', async assert => {
  const embed = async url => (url.endsWith('ok.png') ? 'data:image/png;base64,AAAA' : null);
  const body = new DOMParser().parseFromString(await renderMarkdown('![a](ok.png) ![b](big.png) ![c](https://x.test/c.png)',
    'file:///docs/README.md', embed), 'text/html').body;
  assert.deepEqual([...body.querySelectorAll('img')].map(i => i.getAttribute('src')),
    ['data:image/png;base64,AAAA', 'file:///docs/big.png', 'https://x.test/c.png']);
});
