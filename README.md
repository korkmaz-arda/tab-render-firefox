# Tab Render for Firefox

[![Tests](https://github.com/korkmaz-arda/tab-render-firefox/actions/workflows/test.yml/badge.svg)](https://github.com/korkmaz-arda/tab-render-firefox/actions/workflows/test.yml)
[![Lint](https://github.com/korkmaz-arda/tab-render-firefox/actions/workflows/lint.yml/badge.svg)](https://github.com/korkmaz-arda/tab-render-firefox/actions/workflows/lint.yml)
[![Build](https://github.com/korkmaz-arda/tab-render-firefox/actions/workflows/build.yml/badge.svg)](https://github.com/korkmaz-arda/tab-render-firefox/actions/workflows/build.yml)
[![Release](https://img.shields.io/github/v/release/korkmaz-arda/tab-render-firefox)](https://github.com/korkmaz-arda/tab-render-firefox/releases/latest)
[![License](https://img.shields.io/github/license/korkmaz-arda/tab-render-firefox)](LICENSE)
![Firefox 140+](https://img.shields.io/badge/Firefox-140%2B-FF7139?logo=firefoxbrowser&logoColor=white)

Renders the current tab GitHub-style, saves the HTML, and opens the result in a new tab to the right.

- **Markdown** (`.md`): GitHub CSS, tables, task lists, heading anchors
- **Code** (`.py`, `.rs`, `Dockerfile`, …): GitHub-style file view with line numbers and `#L42` line links
- 192 code languages (all of highlight.js), light and dark themes. See [SUPPORTED_TYPES.md](SUPPORTED_TYPES.md).
- Local rendering. No network calls.
- Saves to `~/Downloads/tab-render/<ext>/`. Works with Snap Firefox.
- One button empties it all.

## Use

1. Open a Markdown or code file in Firefox (`file:///…/README.md`, `…/app.py`, or a raw `https://…` URL).
2. Click the toolbar icon, then **Render this tab**. Or press **Alt+Shift+R**.

Saved files are sorted by extension:

```
~/Downloads/tab-render/
├── md/     README.html
├── py/     app.py.html
└── other/  Dockerfile.html   (no extension)
```

If two different files share a name, the newer one gets its parent folder as a prefix: `md/my-project__README.html`. Rendering the same file again always overwrites its own copy. Tab Render remembers which file got which name.

The popup also has:
- **Save to Downloads/…**: the base folder name.
- **Empty folder**: deletes every file the add-on saved.
- **Also forget file names**: when ticked, Empty also clears the name records, so the next files start with plain names again.

## Install

### Quick (temporary, removed when Firefox restarts)

1. Go to `about:debugging#/runtime/this-firefox`.
2. Click **Load Temporary Add-on…**.
3. Pick `manifest.json` in this folder.

### Permanent

Release Firefox only installs signed add-ons. Pick one:

- **Signed release:** download the `.xpi` from the [latest release](https://github.com/korkmaz-arda/tab-render-firefox/releases/latest) and open it in Firefox. It then updates itself when a new release comes out.
- **Self-sign (free, private):** build the zip with `make build` and upload it to [addons.mozilla.org](https://addons.mozilla.org/developers/) as *"On your own"* (unlisted). You get back a signed `.xpi`. Open it in Firefox to install.
- **Developer Edition / Nightly / ESR:** set `xpinstall.signatures.required` to `false` in `about:config`, then install the zip made by `make build`.

### One-time setting for local files

Firefox 153 and later block extensions from local files by default. Turn on access once:

`about:addons` → **Tab Render** → **Permissions** → turn on **Access local files on your computer**.

## Notes

- Firefox's rule: files can only go inside **Downloads**. Absolute paths like `/tmp` aren't allowed.
- **Empty folder** deletes the files but leaves the empty subfolders. Firefox can't remove folders.
- **Empty folder** only deletes files the add-on saved and that are still in Firefox's download history.
- Raw HTML in Markdown is sanitized with DOMPurify: no scripts, iframes, forms or `on*` handlers.
- Relative image paths are made absolute. Local (`file://`) images may not load in the preview tab. Open the saved `.html` to see them.

## Development

Needs Python 3, `make`, `zip` and Firefox.

```sh
make check   # lint, tests, build
```

See [CONTRIBUTING.md](CONTRIBUTING.md) for tests, CI and releases.

## Credits and licenses

- [marked](https://github.com/markedjs/marked) v18.3.0 (MIT)
- [DOMPurify](https://github.com/cure53/DOMPurify) v3.5.0 (Apache-2.0 or MPL-2.0)
- [github-markdown-css](https://github.com/sindresorhus/github-markdown-css) v5.9.0 (MIT)
- [highlight.js](https://github.com/highlightjs/highlight.js) v11.12.0 (BSD-3-Clause), including all language files
- Inspired by [MarkdownPreview](https://github.com/facelessuser/MarkdownPreview) for Sublime Text.

License texts are in `LICENSES/`. This project is [MIT](LICENSE).
