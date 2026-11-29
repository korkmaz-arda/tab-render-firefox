// Show the exact HTML that was saved to disk (scripts stay inert).
browser.runtime.sendMessage({ cmd: 'get', key: new URLSearchParams(location.search).get('k') }).then(html => {
  if (!html) return (document.body.textContent = 'Preview expired. Run it again from the original tab.');
  const doc = new DOMParser().parseFromString(html, 'text/html');
  document.replaceChild(document.adoptNode(doc.documentElement), document.documentElement);
});
