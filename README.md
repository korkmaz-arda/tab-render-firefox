<p align="center">
  <a href="https://addons.mozilla.org/firefox/addon/tab-render/"><img src="docs/banner.png" alt="Tab Render: Markdown and code tabs, rendered GitHub-style in Firefox" width="860"></a>
</p>

<div align="center">

[![Tests](https://github.com/korkmaz-arda/tab-render-firefox/actions/workflows/test.yml/badge.svg)](https://github.com/korkmaz-arda/tab-render-firefox/actions/workflows/test.yml)
[![Lint](https://github.com/korkmaz-arda/tab-render-firefox/actions/workflows/lint.yml/badge.svg)](https://github.com/korkmaz-arda/tab-render-firefox/actions/workflows/lint.yml)
[![Build](https://github.com/korkmaz-arda/tab-render-firefox/actions/workflows/build.yml/badge.svg)](https://github.com/korkmaz-arda/tab-render-firefox/actions/workflows/build.yml)
[![Release](https://img.shields.io/github/v/release/korkmaz-arda/tab-render-firefox)](https://github.com/korkmaz-arda/tab-render-firefox/releases/latest)
[![Firefox Add-on](https://img.shields.io/amo/v/tab-render?logo=firefoxbrowser&logoColor=white&label=Firefox%20Add-on)](https://addons.mozilla.org/firefox/addon/tab-render/)
[![License](https://img.shields.io/github/license/korkmaz-arda/tab-render-firefox)](LICENSE)
![Firefox 142+](https://img.shields.io/badge/Firefox-142%2B-FF7139?logo=firefoxbrowser&logoColor=white)

</div>

Renders the current tab GitHub-style, saves the HTML, and opens the result in a new tab to the right.

- **Markdown** (`.md`): GitHub CSS, tables, task lists, heading anchors
- **Math** (`$…$`, `$$…$$`), **Mermaid diagrams** (` ```mermaid `) and **alerts** (`> [!NOTE]`, `> [!WARNING]`, …), like GitHub
- **Copy** button on every code block
- **Auto-refresh:** edit a local file and its open preview updates within 2 seconds, scroll position kept
- **Auto-render** (optional): local Markdown files render as soon as you open them
- **Code** (`.py`, `.rs`, `Dockerfile`, …): GitHub-style file view with line numbers and `#L42` line links
- 194 code languages (all of highlight.js), light and dark themes. See [SUPPORTED_TYPES.md](SUPPORTED_TYPES.md).
- Renders locally: the add-on never contacts a server. Remote images in your Markdown (like badges) load as they would on any web page.
- Saves to `~/Downloads/tab-render/<ext>/`. Works with Snap Firefox.
- One button opens the folder, one empties it.
- Switch light and dark right in the preview.

## Install

[<img src="docs/get-the-addon.svg" alt="Get the add-on for Firefox" height="60">](https://addons.mozilla.org/firefox/addon/tab-render/)

Needs Firefox 142 or later, on desktop.

### One-time setting for local files

Firefox 153 and later block extensions from local files by default. Turn on access once:

`about:addons` → **Tab Render** → **Permissions** → turn on **Access local files on your computer**.

The popup shows a reminder while it's off.

## Use

1. Open a Markdown or code file in Firefox (`file:///…/README.md`, `…/app.py`, or a raw `https://…` URL).
2. Press <kbd>Alt</kbd> + <kbd>Shift</kbd> + <kbd>R</kbd>, or click the toolbar icon, then **Render this tab**. If that fails, the icon shows a red **!**; hover it to see why.

On a Mac, Alt is the Option key (⌥). To change the shortcut: `about:addons` → gear icon → **Manage Extension Shortcuts**.

To see every feature, open [docs/sample.md](docs/sample.md) in Firefox and render it.

Saved files are sorted by extension:

```
~/Downloads/tab-render/
├── md/     README.html
├── py/     app.py.html
└── other/  Dockerfile.html   (no extension)
```

If two different files share a name, the newer one gets its parent folder as a prefix: `md/my-project__README.html`. Rendering the same file again always overwrites its own copy. Tab Render remembers which file got which name until you empty the folder.

The popup also has:
- **Save to Downloads/…**: the base folder name.
- **Open folder**: opens it in your file manager, with `index.html` selected: a list of every saved file.
- **Empty folder** (click twice): deletes every file the add-on saved and `index.html`, and forgets the names, so the next files start with plain names again.
- **Theme**: Auto (follows the system), Light or Dark. Applies from the next render. The **Theme** button at the top right of a preview switches it too, and saves that file again in the new theme.
- **Auto-render Markdown files**: off by default. When on, a local `.md` file renders as soon as it has loaded in a tab.

## Notes

- Firefox's rule: files can only go inside **Downloads**. Absolute paths like `/tmp` aren't allowed.
- **Empty folder** deletes the files but leaves the empty subfolders. Firefox can't remove folders.
- **Empty folder** only deletes files the add-on saved and that are still in Firefox's download history.
- Raw HTML in Markdown is sanitized with DOMPurify, like GitHub: no scripts, iframes, forms or `on*` handlers, and inline styles keep layout only. Diagrams are images. Saved files carry a Content Security Policy.
- Local images (up to 5 MB each) are embedded, so they show in the preview tab and the saved file works on its own.
- Code over 1 MB is shown without colors; files over 10 MB aren't rendered.

## Privacy

Tab Render collects no data and sends nothing anywhere. It reads only the tab you render and writes only to your Downloads folder.

## Development

Needs Python 3, `make`, `zip` and Firefox.

```sh
make check   # lint, tests, build
```

See [CONTRIBUTING.md](CONTRIBUTING.md) for tests, CI and releases.

## Changes

See [CHANGELOG.md](CHANGELOG.md).

## Credits and licenses

- [marked](https://github.com/markedjs/marked) v18.3.0 (MIT), with [marked-alert](https://github.com/bent10/marked-extensions) v2.1.2 (MIT)
- [DOMPurify](https://github.com/cure53/DOMPurify) v3.5.0 (Apache-2.0 or MPL-2.0)
- [github-markdown-css](https://github.com/sindresorhus/github-markdown-css) v5.9.0 (MIT)
- [highlight.js](https://github.com/highlightjs/highlight.js) v11.12.0 (BSD-3-Clause), including all language files
- [KaTeX](https://github.com/KaTeX/KaTeX) v0.18.11 (MIT), with [marked-katex-extension](https://github.com/UziTech/marked-katex-extension) v5.1.13 (MIT)
- [Mermaid](https://github.com/mermaid-js/mermaid) v11.17.2 (MIT)
- Inspired by [MarkdownPreview](https://github.com/facelessuser/MarkdownPreview) for Sublime Text.

License texts are in `LICENSES/`. This project is [MIT](LICENSE).
