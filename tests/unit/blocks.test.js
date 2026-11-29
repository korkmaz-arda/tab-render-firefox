// GitHub alerts and copy buttons (renderMarkdown, renderCode, copy.js)

test('alerts: > [!WARNING] becomes a GitHub alert box', async () => {
  const body = await renderMd('> [!WARNING]\n> Careful.\n\n> [!NOTE]\n> Fyi.\n\n> Plain quote.');
  const alert = body.querySelector('.markdown-alert-warning');
  ok(alert, 'no warning alert');
  eq(alert.querySelector('.markdown-alert-title').textContent.trim(), 'Warning');
  ok(alert.querySelector('.markdown-alert-title svg path'), 'icon removed');
  ok(body.querySelector('.markdown-alert-note'), 'no note alert');
  eq(body.querySelectorAll('blockquote').length, 1);
});

// Click a copy button inside `html` (in an <article>, like a saved page) and return what was copied.
function copyFrom(html) {
  const article = document.createElement('article');
  article.innerHTML = html;
  document.body.append(article);
  const real = navigator.clipboard.writeText;
  let copied;
  navigator.clipboard.writeText = async text => { copied = text; };
  try {
    article.querySelector('button.copy').click();
  } finally {
    navigator.clipboard.writeText = real;
    article.remove();
  }
  return copied;
}

test('copy: each Markdown code block gets a button that copies its code', async () => {
  const html = await renderMarkdown('```python\nprint("hi")\n```\n\n    indented', 'file:///a.md');
  eq((html.match(/class="copy"/g) || []).length, 2);
  eq(copyFrom(html), 'print("hi")\n');
});

test('copy: the code view header copies the whole file, without line numbers', async () => {
  eq(copyFrom(await renderCode('a = 1\nb = <2>\n', 'x.py')), 'a = 1\nb = <2>');
});
