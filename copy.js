// Copy buttons on code blocks. Loaded by the preview tab, and inlined into each saved file.
document.addEventListener('click', async e => {
  const button = e.target.closest?.('button.copy');
  if (!button) return;
  const pre = button.closest('.code-block, article').querySelector('pre');
  const lines = pre.querySelectorAll('.lc'); // code view: one element per line
  await navigator.clipboard.writeText(lines.length ? [...lines].map(l => l.textContent).join('\n') : pre.textContent);
  button.textContent = 'Copied!';
  setTimeout(() => (button.textContent = 'Copy'), 1500);
});
