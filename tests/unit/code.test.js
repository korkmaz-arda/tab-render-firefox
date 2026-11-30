// renderCode(): GitHub-style file view.

const renderFile = async (src, file) =>
  new DOMParser().parseFromString(await renderCode(src, file), 'text/html').body;

QUnit.test('code: HTML in the source stays escaped', async assert => {
  const html = await renderCode('x = "<script>alert(1)</script>"\n', 'a.py');
  assert.ok(!html.includes('<script>'), 'raw <script> in output');
  assert.ok(html.includes('&lt;script&gt;'), 'not escaped');
});

QUnit.test('code: header, line count and #L anchors', async assert => {
  const body = await renderFile('a = 1\nb = 2\nc = 3\n', 'app.py');
  const header = body.querySelector('.code-header');
  assert.deepEqual(header.textContent.replace(header.querySelector('.copy').textContent, ''), 'app.py · 3 lines · Python');
  assert.deepEqual([...body.querySelectorAll('.line')].map(l => l.id), ['L1', 'L2', 'L3']);
  assert.deepEqual(body.querySelector('#L2 .ln').getAttribute('href'), '#L2');
});

QUnit.test('code: a multi-line string keeps its color on every line', async assert => {
  const body = await renderFile('s = """a\nb"""\n', 'x.py');
  assert.ok(body.querySelector('#L2 .lc .hljs-string'), 'line 2 lost the string color');
});

QUnit.test('code: unknown type still renders', async assert => {
  const body = await renderFile('hello', 'notes.nosuchlang');
  assert.deepEqual(body.querySelectorAll('.line').length, 1);
});

QUnit.test('code: files over 1 MB keep line numbers but skip colors', async assert => {
  const body = await renderFile('x = 1  # a comment\n'.repeat(60_000), 'big.py');
  assert.ok(body.querySelector('.code-header').textContent.includes('Python (too big for colors)'), 'label');
  assert.deepEqual(body.querySelectorAll('.line').length, 60_000);
  assert.ok(!body.querySelector('.lc [class^="hljs-"]'), 'highlighted anyway');
});
