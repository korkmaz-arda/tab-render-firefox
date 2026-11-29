// renderCode(): GitHub-style file view.

const renderFile = async (src, file) =>
  new DOMParser().parseFromString(await renderCode(src, file), 'text/html').body;

test('code: HTML in the source stays escaped', async () => {
  const html = await renderCode('x = "<script>alert(1)</script>"\n', 'a.py');
  ok(!html.includes('<script>'), 'raw <script> in output');
  ok(html.includes('&lt;script&gt;'), 'not escaped');
});

test('code: header, line count and #L anchors', async () => {
  const body = await renderFile('a = 1\nb = 2\nc = 3\n', 'app.py');
  const header = body.querySelector('.code-header');
  eq(header.textContent.replace(header.querySelector('.copy').textContent, ''), 'app.py · 3 lines · Python');
  eq([...body.querySelectorAll('.line')].map(l => l.id), ['L1', 'L2', 'L3']);
  eq(body.querySelector('#L2 .ln').getAttribute('href'), '#L2');
});

test('code: a multi-line string keeps its color on every line', async () => {
  const body = await renderFile('s = """a\nb"""\n', 'x.py');
  ok(body.querySelector('#L2 .lc .hljs-string'), 'line 2 lost the string color');
});

test('code: unknown type still renders', async () => {
  const body = await renderFile('hello', 'notes.nosuchlang');
  eq(body.querySelectorAll('.line').length, 1);
});
