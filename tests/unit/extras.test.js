// Math (KaTeX) and diagrams (Mermaid) in renderMarkdown()

test('math: inline and block formulas', async () => {
  const body = await renderMd('Euler: $e^{i\\pi} + 1 = 0$\n\n$$\n\\sum_{n=1}^{\\infty} \\frac{1}{n^2}\n$$');
  eq(body.querySelectorAll('.katex').length, 2);
  ok(body.querySelector('.katex-display'), 'no display math');
  ok(body.querySelector('.katex math'), 'no MathML (for screen readers)');
});

test('math: prices are not math, \\href is not a link', async () => {
  const body = await renderMd('It costs $5 and $10.\n\n$\\href{javascript:alert(1)}{x}$');
  ok(body.textContent.includes('costs $5 and $10'), 'prices changed');
  ok(!body.querySelector('a[href^="javascript"]'), 'javascript: link kept');
});

test('mermaid: flowchart becomes an SVG with its labels', async () => {
  const body = await renderMd('```mermaid\ngraph TD\n  Start --> Stop\n```');
  const svg = body.querySelector('.mermaid svg');
  ok(svg, 'no svg');
  ok(svg.textContent.includes('Start') && svg.textContent.includes('Stop'), 'labels missing');
  ok(!svg.querySelector('foreignObject'), 'HTML labels used');
  ok(!body.querySelector('pre'), 'code block kept');
});

test('mermaid: labels cannot inject HTML, broken diagrams stay as code', async () => {
  const body = await renderMd('```mermaid\ngraph TD\n  A["<img src=x onerror=alert(1)>"] --> B\n```\n\n```mermaid\nnot a diagram ((\n```');
  ok(!body.querySelector('[onerror], img, script'), 'active content kept');
  eq(body.querySelectorAll('.mermaid svg').length, 1);
  ok(body.querySelector('pre code.language-mermaid'), 'broken diagram dropped');
});
