# Security

Please report security problems privately: **[open a security advisory](https://github.com/korkmaz-arda/tab-render-firefox/security/advisories/new)** (Security tab → Report a vulnerability), not as a public issue.

Useful to include: the Markdown or file that triggers it, what it can do, and your Firefox version. You'll get an answer within a week.

Only the latest version gets fixes.

## What Tab Render does to stay safe

- Markdown HTML is sanitized with DOMPurify, like GitHub's: no scripts, frames, forms or event handlers; inline styles keep layout only.
- Math (KaTeX) can't add links or styles; diagrams (Mermaid, strict mode) are shown as images.
- The preview tab runs under Firefox's extension Content Security Policy; saved files carry their own, which lets only their copy-button script run.
- Vendored libraries are unmodified releases, checked against a fresh download in CI.
