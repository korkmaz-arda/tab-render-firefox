# Tab Render for Firefox

Renders the current tab GitHub-style, saves the HTML, and opens the result in a new tab to the right.

- 📝 **Markdown** (`.md`): GitHub CSS, tables, task lists, heading anchors
- 🧑‍💻 **Code** (`.py`, `.rs`, `Dockerfile`, …): GitHub-style file view with line numbers and `#L42` line links
- 🎨 All 193 highlight.js languages, light and dark themes
- 🖥️ Local rendering. No network calls.
- 📁 Saves to `~/Downloads/tab-render/<ext>/`. Works with Snap Firefox.
- 🧹 One button empties it all.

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

The popup also has:
- **Save to Downloads/…**: the base folder name.
- **Empty folder**: deletes every file the add-on saved.

## Install

### Quick (temporary, removed when Firefox restarts)

1. Go to `about:debugging#/runtime/this-firefox`.
2. Click **Load Temporary Add-on…**.
3. Pick `manifest.json` in this folder.

### Permanent

Release Firefox only installs signed add-ons. Pick one:

- **Self-sign (free, private):** upload to [addons.mozilla.org](https://addons.mozilla.org/developers/) as *"On your own"* (unlisted). You get back a signed `.xpi`. Open it in Firefox to install.
- **Developer Edition / Nightly / ESR:** set `xpinstall.signatures.required` to `false` in `about:config`, then install the zip:
  ```sh
  zip -r ../tab-render.xpi . -x '.git/*'
  ```

### ⚠️ One-time setting for local files

Firefox 153 and later block extensions from local files by default. Turn on access once:

`about:addons` → **Tab Render** → **Permissions** → turn on **Access local files on your computer**.

## Notes

- Firefox's rule: files can only go inside **Downloads**. Absolute paths like `/tmp` aren't allowed.
- **Empty folder** deletes the files but leaves the empty subfolders. Firefox can't remove folders.
- **Empty folder** only deletes files the add-on saved and that are still in Firefox's download history.
- The language comes from the file extension or name. If that fails, highlight.js guesses from the content.
- Raw HTML in Markdown is sanitized: no scripts, iframes, or `on*` handlers.
- Some local files aren't shown by Firefox at all (it offers to download them, e.g. `.sh`), so they can't be rendered.
- Relative image paths are made absolute. Local (`file://`) images may not load in the preview tab. Open the saved `.html` to see them.

## Files

```
manifest.json            permissions, popup, shortcut
background.js            render → save → open tab, empty folder
popup.html/js            the small UI
preview.html/js          shows the rendered page
page.css                 page and code-view layout
languages.js             list of extra languages (generated)
lib/                     vendored, unmodified libraries
scripts/update-libs.sh   re-downloads lib/ at pinned versions
```

## Credits and licenses

- [marked](https://github.com/markedjs/marked) v18.3.0 (MIT)
- [github-markdown-css](https://github.com/sindresorhus/github-markdown-css) v5.9.0 (MIT)
- [highlight.js](https://github.com/highlightjs/highlight.js) v11.12.0 (BSD-3-Clause), including all language files
- Inspired by [MarkdownPreview](https://github.com/facelessuser/MarkdownPreview) for Sublime Text.

License texts are in `LICENSES/`. This project is [MIT](LICENSE).
