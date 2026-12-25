# Changelog

Notable changes to Tab Render. Format: [Keep a Changelog](https://keepachangelog.com/), versions: [SemVer](https://semver.org/).

## [Unreleased]

## [1.2.0] - 2026-12-25

### Added
- **Auto-render** (popup setting, off by default): local Markdown files render as soon as you open them.
- **Theme** button in the preview: switches Auto, Light and Dark, and saves that file again in the new theme.
- **Empty folder** asks for a second click before deleting.

### Changed
- Updated libraries: DOMPurify 3.5.2 (security fixes), marked 18.4, highlight.js 11.13 (adds Odin, now 194 languages) and Mermaid 13, which is a quarter smaller.

## [1.1.1] - 2026-11-30

### Changed
- Needs Firefox 142 or later (was 140), the first version that supports the add-on's "no data collected" declaration everywhere.

## [1.1.0] - 2026-11-30

### Added
- **Theme** picker in the popup: Auto (follows the system), Light or Dark.
- The popup says how to turn on local file access when Firefox (153 and later) blocks it.

### Changed
- **Empty folder** always forgets the remembered file names too. The "Also forget file names" option is gone.
- Big files: code over 1 MB is shown without colors (line numbers stay); files over 10 MB aren't rendered.
- Auto-refresh only checks while the preview is the tab on show, and every 10 seconds for files over 1 MB.
- Updates now come from Firefox Add-ons instead of GitHub Releases.

### Fixed
- Local images show in the preview tab: they're embedded (up to 5 MB each), so saved files work on their own too.

### Security
- Inline styles in Markdown keep only layout (sizes, margins, colors): no page overlays, no URLs.
- Form controls are removed (task-list checkboxes stay, read-only); videos don't autoplay.
- Diagrams are shown as images, so nothing inside them can run or restyle the page.
- Saved files carry a Content Security Policy: only their own copy script runs.

## [1.0.3] - 2026-11-29

### Added
- **Open folder** button: opens the save folder in your file manager, with `index.html` selected, a list of every saved file.
- Math: `$…$` and `$$…$$`, rendered with KaTeX. Saved files carry their own math fonts.
- Mermaid diagrams in ` ```mermaid ` blocks.
- GitHub alerts: `> [!NOTE]`, `> [!TIP]`, `> [!IMPORTANT]`, `> [!WARNING]`, `> [!CAUTION]`.
- **Copy** button on code blocks, in the preview tab and in saved files.
- Auto-refresh: edit a local file and its open preview updates within 2 seconds, keeping the scroll position.
- When the keyboard shortcut fails, the toolbar icon shows a red **!** with the reason as its tooltip.

### Changed
- Markdown HTML is sanitized with DOMPurify instead of a homemade filter.
- **Empty folder** also removes `index.html`.

### Fixed
- Local files didn't render on Firefox 140–152 (including ESR).

## [1.0.2] - 2026-11-29

### Added
- Automatic updates: Firefox finds new versions through GitHub Releases.

### Fixed
- **Empty folder** could miss a file that was still being saved.

## [1.0.1] - 2026-11-29

### Fixed
- Local `.js` files and any other file Firefox shows as plain text now render, whatever their file type.
- Clear error messages for built-in viewers (JSON, PDF) and for HTML pages.

## [1.0.0] - 2026-11-29

### Added
- Renders Markdown and code tabs GitHub-style, saves the HTML to `Downloads/tab-render/<ext>/` and opens it in the next tab.
- Code view with line numbers and `#L42` links, all 192 highlight.js languages, light and dark themes.
- Name clashes get the parent folder as a prefix (`proj__README.html`), only when needed.
- **Empty folder**, optionally also forgetting the remembered file names.
- Keyboard shortcut **Alt+Shift+R**.

[Unreleased]: https://github.com/korkmaz-arda/tab-render-firefox/compare/v1.2.0...HEAD
[1.2.0]: https://github.com/korkmaz-arda/tab-render-firefox/releases/tag/v1.2.0
[1.1.1]: https://github.com/korkmaz-arda/tab-render-firefox/releases/tag/v1.1.1
[1.1.0]: https://github.com/korkmaz-arda/tab-render-firefox/releases/tag/v1.1.0
[1.0.3]: https://github.com/korkmaz-arda/tab-render-firefox/releases/tag/v1.0.3
[1.0.2]: https://github.com/korkmaz-arda/tab-render-firefox/releases/tag/v1.0.2
[1.0.1]: https://github.com/korkmaz-arda/tab-render-firefox/commits/b5bff7e
[1.0.0]: https://github.com/korkmaz-arda/tab-render-firefox/commits/f3394c6
