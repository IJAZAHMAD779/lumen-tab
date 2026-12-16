# Contributing

Lumen Tab is plain HTML, CSS and JavaScript ES modules. There is **no build step, no bundler
and no runtime dependency**: `chrome://extensions` → **Load unpacked** → select this folder.
The `package.json` in the root is dev-only (Node's test runner); it is not shipped in the ZIP.

```bash
npm test                       # unit tests for pure logic
bash scripts/build-zip.sh      # reproducible LumenTab.zip
python3 tests/smoke.py         # verify the checkout (or an extracted archive)
```

CI (`.github/workflows/ci.yml`) parses every module, runs the tests, builds the archive and
runs the smoke test **against the extracted archive** — so a feature that works in a checkout
but is missing from the release ZIP fails the build.

## Before opening a PR

- Keep it dependency-free, respect the `script-src 'self' 'wasm-unsafe-eval'` CSP (no inline
  scripts, no remote code), and don't add anything that phones home.
- Prefer `optional_permissions` over new install-time permissions. Any new permission needs
  a row in the README privacy table.
- All state goes through `js/store.js` so the plain-web preview keeps working.
- Wrap new initialisation in `try`/`catch` and log with `note()` from `js/quiet-errors.js`.
  A broken widget must never leave a blank new tab.
- Add a unit test in `tests/` for every pure helper (rules, backup, parsing, versions).

## Integration checklist — easy things to forget

| When you add… | Also touch… |
|---|---|
| A widget | `WIDGET_TYPES` (via `Object.assign` in `js/widgets.js`), `isKnownWidget()`, the `+` menu (auto-generated), and `features.css` |
| A setting | `DEFAULT_SETTINGS`, the `SETTINGS` array in `js/app.js`, and `js/settings-ui.js` if a new row type is needed |
| Persisted data | `migrateState()` in `js/data.js` (bump `SCHEMA_VERSION`), the `checkBackup()` whitelist, and `backupSummary()` |
| A permission | `manifest.json` + the README privacy table |
| A background capability | `js/background.js` — remember the worker can be killed at any time; store absolute timestamps, use `chrome.alarms` |
| A top-level file or directory | **`scripts/build-zip.sh` `FILES` array** — otherwise it is absent from the release ZIP |
| A content script / service | `manifest.json` matches, a `js/watch-*.js` adapter, `WATCH_SERVICES` in `js/app.js` |
| A release | bump `manifest.json` and the README version badge, push a `vX.Y.Z` tag — the release workflow attaches the ZIP |

## Style

- `const`/`let`, arrow functions, template literals, no transpilation.
- Short comments explaining *why*, not *what*.
- Handled failures are logged with `note()` (Verbose), never `console.warn`/`console.error`,
  so `chrome://extensions` stays free of false alarms.
- Respect `prefers-reduced-motion` via `reducedMotion()` in `js/motion.js`.

## Reporting bugs

Open an [issue](https://github.com/IJAZAHMAD779/lumen-tab/issues) with your Chrome version,
the extension version (Settings → About), and the diagnostics block from Settings → About →
**Copy diagnostics** (it contains counts only — no names or links).
