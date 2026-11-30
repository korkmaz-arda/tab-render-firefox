// Math (KaTeX) and diagrams (Mermaid) in renderMarkdown()

QUnit.test('math: inline and block formulas', async assert => {
  const body = await renderMd('Euler: $e^{i\\pi} + 1 = 0$\n\n$$\n\\sum_{n=1}^{\\infty} \\frac{1}{n^2}\n$$');
  assert.deepEqual(body.querySelectorAll('.katex').length, 2);
  assert.ok(body.querySelector('.katex-display'), 'no display math');
  assert.ok(body.querySelector('.katex math'), 'no MathML (for screen readers)');
});

QUnit.test('math: prices are not math, \\href is not a link', async assert => {
  const body = await renderMd('It costs $5 and $10.\n\n$\\href{javascript:alert(1)}{x}$');
  assert.ok(body.textContent.includes('costs $5 and $10'), 'prices changed');
  assert.ok(!body.querySelector('a[href^="javascript"]'), 'javascript: link kept');
});

// The SVG inside a diagram's <img>
const diagramSvg = img => new DOMParser().parseFromString(
  decodeURIComponent(img.getAttribute('src').replace('data:image/svg+xml,', '')), 'image/svg+xml').documentElement;

QUnit.test('mermaid: flowchart becomes an SVG image with its labels', async assert => {
  const body = await renderMd('```mermaid\ngraph TD\n  Start --> Stop\n```');
  const img = body.querySelector('.mermaid img');
  assert.ok(img?.getAttribute('src').startsWith('data:image/svg+xml,'), 'no svg image');
  const svg = diagramSvg(img);
  assert.deepEqual(svg.localName, 'svg');
  assert.ok(svg.textContent.includes('Start') && svg.textContent.includes('Stop'), 'labels missing');
  assert.ok(!svg.querySelector('foreignObject'), 'HTML labels used');
  assert.ok(img.width > 0 && img.height > 0, 'no size');
  assert.ok(!body.querySelector('pre, svg'), 'code block or inline svg kept');
});

QUnit.test('mermaid: labels cannot inject HTML, broken diagrams stay as code', async assert => {
  const body = await renderMd('```mermaid\ngraph TD\n  A["<img src=x onerror=alert(1)>"] --> B\n```\n\n```mermaid\nnot a diagram ((\n```');
  const imgs = body.querySelectorAll('.mermaid img');
  assert.deepEqual(imgs.length, 1);
  assert.ok(!diagramSvg(imgs[0]).querySelector('[onerror], img, script'), 'active content kept');
  assert.ok(body.querySelector('pre code.language-mermaid'), 'broken diagram dropped');
});
