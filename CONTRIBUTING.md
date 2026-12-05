# Contributing

## Setup

Needs Python 3 (standard library only), `make`, `zip` and Firefox (regular or Snap).

```sh
make check    # lint, test, e2e, build (CI also runs ESLint, web-ext lint and other OSes)
make lint     # manifest, language list, repo rules
make test     # core.js unit tests (also: open tests/run.html in Firefox, ?filter=word runs some)
make e2e      # the real add-on: render, save, name clashes, empty
make build    # dist/tab-render-<version>.zip
make libs     # re-download the vendored libraries
make outdated # vendored libraries and CI tools with a newer version on npm
```

To try your changes: `about:debugging#/runtime/this-firefox` → **Load Temporary Add-on…** → pick `manifest.json`. It stays until Firefox restarts.

## Layout

- `core.js`: rendering and naming logic, no extension APIs (unit-tested)
- `background.js`: browser glue: tabs, downloads, storage
- `tests/unit/`: unit tests ([QUnit](https://qunitjs.com/), vendored in `tests/lib/`), run in `tests/run.html`
- `tests/e2e/`, `tests/fixtures/`: end-to-end test hook and sample files
- `scripts/`: test runner, linter, build and library update scripts
- `docs/`: `sample.md` (every feature in one file) the README banner and the "Get the add-on" button; not part of the add-on
- `lib/`: vendored libraries, unmodified. Update them with `make libs`, never edit by hand.

## How the tests work

Tests run in headless Firefox, driven through Marionette, Firefox's built-in remote control. Set `FIREFOX=/path/to/firefox` to choose a binary; Snap Firefox is detected automatically.

End-to-end tests install a copy of the add-on with a test hook and serve `tests/fixtures/` over local HTTP. The local-image and auto-refresh steps use a real `file://` tab: the test profile turns off Firefox's per-add-on opt-in for local files.

`tests/unit/security.test.js` holds hostile inputs (overlays, fake forms, script tricks). Add one whenever a new way in is found.

## CI

GitHub Actions runs `make` on every push and pull request:

| Workflow | Runs |
|---|---|
| Tests | unit and end-to-end tests on Firefox release, ESR and Snap (Linux), and on Windows and macOS |
| Lint | `make lint`, AMO's linter (`web-ext lint`) and ESLint (`eslint.config.mjs`) |
| Build | the zip, kept as a download on the run page |
| Libraries | when `lib/` or `tests/lib/` changes, and monthly: checks they match a fresh `make libs`; monthly: opens a "Library updates" issue when there are newer versions on npm |

Actions are pinned to commit SHAs and CI tools (web-ext, ESLint) to exact versions. Dependabot opens a pull request each month for newer actions; the monthly issue lists newer CI tools.

## Releases

Add each notable change to the **Unreleased** section of `CHANGELOG.md` as you go.

1. In `CHANGELOG.md`, turn **Unreleased** into the new version with today's date. Bump `version` in `manifest.json`. Commit.
2. Push a matching tag:

   ```sh
   git tag v1.1.0 && git push origin v1.1.0
   ```

The Release workflow tests the tag and publishes a GitHub Release with the zip. When the repo variable `AMO_SUBMIT` is `true`, it also submits the version to Firefox Add-ons, with `.github/amo-reviewer-notes.txt` as notes to the reviewer (lint checks their library versions match the pins). Mozilla reviews it, then updates every installed copy.
