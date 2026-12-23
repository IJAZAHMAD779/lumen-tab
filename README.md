<div align="center">
  <img src="assets/logo.png" alt="Lumen Tab logo" width="96">
  <h1>Lumen Tab</h1>
  <p><strong>A calmer new tab.</strong> A large clock tucked behind rolling hills, a dock of your own apps, and nothing else asking for your attention.</p>

  [![Version 1.1.2](https://img.shields.io/badge/version-1.1.2-blue.svg)](https://github.com/IJAZAHMAD779/lumen-tab/releases)
  [![Chrome Extension · Manifest V3](https://img.shields.io/badge/Chrome-MV3-4285F4.svg)](https://developer.chrome.com/docs/extensions/develop/migrate/what-is-mv3)
  [![License: MIT](https://img.shields.io/badge/license-MIT-green.svg)](LICENSE)
  [![No build step](https://img.shields.io/badge/build-none-brightgreen.svg)](#development)
  [![On-device only](https://img.shields.io/badge/privacy-on--device-8A2BE2.svg)](#privacy--permissions)
</div>

<p align="center">
  <img src="assets/screenshot.jpg" alt="Lumen Tab home screen: a clock behind the mountains, a search bar and a dock of apps" width="760">
</p>

---

## Download & install

> ### [⬇ &nbsp;Download the v1.1.2 package](LumenTab.zip)
> The installable ZIP is included in the repository. For the latest published package, use the [GitHub Releases page](https://github.com/IJAZAHMAD779/lumen-tab/releases).

| # | Step | Detail |
|---|------|--------|
| 1 | **Unzip** into a permanent folder | e.g. `Documents/Lumen Tab`. Chrome reads from that folder on every new tab, so don't delete or move it. |
| 2 | Open **`chrome://extensions`** | Turn on **Developer mode** (top-right toggle). |
| 3 | Click **Load unpacked** | Select the folder that contains `manifest.json`. |
| 4 | Open a new tab | Choose **Keep it** if Chrome asks about the change. |

**Requirements:** Google Chrome with Manifest V3 support (Chrome 108 or newer). This project targets Chrome APIs and is not packaged for Firefox or other browsers. No Lumen Tab account or server is required. Installation takes about 30 seconds.

> Unpacked extensions are not auto-updated by the browser. Lumen Tab can check [GitHub Releases](https://github.com/IJAZAHMAD779/lumen-tab/releases) once a day and link you to the official ZIP; updates are installed manually in Chrome. See [Updates](#updates).

---

## Why Lumen Tab

You open a new tab dozens of times a day — usually for a split second on the way somewhere else. That split second still sets the mood.

- **Calm by default.** The page feels like looking out a window, not at a dashboard. Everything that isn't the picture and the time stays small, soft and out of the way until you need it.
- **Yours, not ours.** Your apps, your wallpapers, your layout. Chill and Work modes let the same browser feel different at 11 pm on a Sunday and 10 am on a Monday.
- **Private by default.** No account, no analytics, no telemetry, no remote code. Your settings, notes, timers and other local data stay in your browser and never leave it. Even the 3D wallpaper engine runs on your own machine.
- **Fast and light.** Plain HTML, CSS and ES modules. No framework, no bundler, no build step, so a new tab opens instantly.

## Feature tour

### The home screen

| Control | What it does |
|---|---|
| Clock & date | Large type behind the hills; 12/24-hour time, size, weight, fade, position and colour all adjustable. A small clock can live in the top bar instead. |
| Wallpapers | Fourteen built-in depth scenes with foreground cut-outs and thumbnails; clock placement and fade are tuned per scene where needed. Custom photos supported. |
| Readability | Clock colours are picked from the wallpaper; text turns dark automatically on light images. |
| Night mode | Dims the whole screen for late evenings. |
| Blur | Adjustable wallpaper blur, independent per mode. |

<table align="center">
  <tr>
    <td align="center"><img src="assets/wallpaper-aurora-thumb.jpg" alt="Aurora" width="150"><br>Aurora</td>
    <td align="center"><img src="assets/wallpaper-alpenglow-thumb.jpg" alt="Alpenglow" width="150"><br>Alpenglow</td>
    <td align="center"><img src="assets/wallpaper-redwood-thumb.jpg" alt="Redwood" width="150"><br>Redwood</td>
    <td align="center"><img src="assets/wallpaper-canyon-thumb.jpg" alt="Canyon" width="150"><br>Canyon</td>
    <td align="center"><img src="assets/wallpaper-coast-thumb.jpg" alt="Sea Glass" width="150"><br>Sea Glass</td>
  </tr>
  <tr>
    <td align="center"><img src="assets/wallpaper-sakura-thumb.jpg" alt="Sakura" width="150"><br>Sakura</td>
    <td align="center"><img src="assets/wallpaper-lavender-thumb.jpg" alt="Lavender" width="150"><br>Lavender</td>
    <td align="center"><img src="assets/wallpaper-fjord-thumb.jpg" alt="Fjord" width="150"><br>Fjord</td>
    <td align="center"><img src="assets/wallpaper-winter-thumb.jpg" alt="Winter" width="150"><br>Winter</td>
    <td align="center"><img src="assets/wallpaper-solstice-thumb.jpg" alt="Solstice" width="150"><br>Solstice</td>
  </tr>
  <tr>
    <td align="center"><img src="assets/wallpaper-dusk-thumb.jpg" alt="Dusk" width="150"><br>Dusk</td>
    <td align="center"><img src="assets/wallpaper-glen-thumb.jpg" alt="Glen" width="150"><br>Glen</td>
    <td align="center"><img src="assets/wallpaper-mist-thumb.jpg" alt="Mist" width="150"><br>Mist</td>
    <td align="center"><img src="assets/wallpaper-thumb.jpg" alt="Mountains" width="150"><br>Mountains</td>
  </tr>
</table>

### 3D Wallpaper Engine

Turn any JPG, PNG or WebP photo into a wallpaper with the clock **behind the subject**. A depth model estimates the scene, the foreground is cut out, and the clock is sandwiched between the two layers.

- Runs entirely on-device with ONNX Runtime WebAssembly; the photo never leaves the computer.
- The model is an optional one-time ~27 MB download, cached locally, removable at any time.
- Fine-tune depth threshold, edge softness and clock height, or paint the cut-out by hand with a brush.
- Saved wallpapers stay in local storage even if the engine is removed.

### Dock, apps & search

- TV-style dock with left/right keyboard navigation, drag-to-reorder, tooltips and a right-click context menu.
- Add links by URL, pick from popular apps with automatic icon discovery (site manifest → favicon → Chrome's cache), or group apps into folders.
- One search box for apps and the web: type to filter the dock, press Enter to open the top match, or pick from 15 search providers including Google, DuckDuckGo, Brave, Perplexity, YouTube and GitHub.

### Widgets

Floating widgets drag anywhere and snap to a shared grid along the left and right edges (or move freely). Four sizes: 2×2, 2×4, 4×2 and 4×4.

**Productivity:** To-do · Notes · Sticky note · Pomodoro · Calendar · Events · World clock · App folder
**Information:** Weather (Open-Meteo, no API key) · GitHub contributions · Pinterest · Gmail accounts
**Teams:** GitLab · Jira

Each widget has its own gear menu, and every widget can be resized or removed independently.

### Modes

**Chill** and **Work** each keep their own dock, wallpaper, widgets and clock style. Turn on *Separate setups* in Settings → Modes to give each mode a full copy of the settings, then switch from the top bar. Settings → Backup exports or imports apps, modes and settings as JSON; *Reset everything* starts over cleanly.

---

## Command palette & browser tools

The new tab is also a **local command centre**. Its notes, tabs, bookmarks, timers and rules
stay on this computer. Web search only opens the search engine you choose when you submit a query.

### One box for everything

Press **Ctrl/⌘ + K** (or **Alt+Shift+L** from anywhere in Chrome) to open the command palette.
It searches dock apps, actions, notes, open tabs and bookmarks at once, with fuzzy matching,
arrow keys and Enter to open the selected result.

Typing something with no match turns it into **quick capture**: save it as a note, add a URL to
the dock, or search the web. The address bar has an `lt` keyword too — type `lt <query>`, and
right-clicking a link or a selection offers **Add link to Lumen Tab** / **Save selection as a note**.

| Shortcut | Action |
|---|---|
| `Ctrl/⌘ + K` | Open / close the command palette |
| `Alt+Shift+L` | Open a new Lumen Tab with the palette ready |
| `↑ ↓` / `Enter` | Navigate / run the selected result |
| `Esc` | Close the palette, notes, settings or the engine |
| `/` | Focus the search bar (existing behaviour) |

### Browser widget

One widget with three views — **open tabs**, **recently closed** and **bookmarks** — plus a filter,
"close duplicates" and named **sessions** you can save and reopen. `tabs`, `sessions` and
`bookmarks` are **optional permissions**: nothing is requested at install time; the Browser
widget asks only if you click **Allow browser access**. A separate **Snippets** widget keeps text handy and copies it
with one click.

### Persistent timers, focus mode & automation

- **Timers** — backed by `chrome.alarms`, so they finish with a Chrome notification even after
  the new tab is closed. Quick 5/15/25/60-minute buttons or a custom duration.
- **Focus / DND** — hides the dock and widgets, shows one countdown, optionally plays rain-like
  sound generated with Web Audio (no download), and redirects a domain list you choose to a
  gentle local "You're focusing" page. Blocking uses *session* `declarativeNetRequest` rules
  that are removed the moment the session ends. Start it from Settings → Focus or the palette.
- **Automations** — plain-language rules in Settings → Automations: "on weekdays at 09:00 →
  Work", "at sunset → night mode on", "at sunrise → widgets on". Chrome's service worker
  evaluates rules even when no new tab is open. Sunrise/sunset use the Weather location and its
  timezone; calculations stay on-device. Every rule has a **Run now** button.

### Foundations

Versioned state migrations (`v3`), a versioned backup with a restore preview that now also
covers timers and sessions, a **local diagnostics panel** (Settings → About, counts only),
a Node unit-test suite, and CI that builds the ZIP and smoke-tests the **extracted archive**.

---

## Privacy & permissions

No analytics, telemetry, crash reporting, user accounts or remote code. All state is stored locally in `chrome.storage.local` with an IndexedDB fallback for large blobs. The extension asks for these permissions:

| Permission | Why |
|---|---|
| `storage`, `unlimitedStorage` | Settings, apps, notes, widgets and custom wallpapers on this device. |
| `favicon` | Dock icons from Chrome's own favicon cache. |
| `geolocation` | Optional "use my location" for the Weather widget. |
| `identity` | Optional OAuth sign-in for connected widgets (Pinterest). |
| `declarativeNetRequestWithHostAccess` | Removes a `WWW-Authenticate` header from Gmail feed replies, and redirects the sites you choose to a local page during a focus session. |
| `alarms`, `notifications` | Timers and focus sessions keep running after the new tab closes, and tell you when they finish. |
| `contextMenus` | "Add link to Lumen Tab" and "Save selection as a note" on any page. |
| `<all_urls>` host access | Fetching dock icons, weather data and the release check, plus the widgets you explicitly enable. Content scripts run only on the streaming domains listed in `manifest.json`. |
| `omnibox` keyword `lt`, `commands` | Address-bar search and the global `Alt+Shift+L` hotkey. Neither is a permission. |
| `tabs`, `sessions`, `bookmarks` | **Optional.** Requested only when you click **Allow browser access** in the Browser widget; never at install time. All tab data stays on this computer. |

**Network requests are limited to:** the once-a-day GitHub Releases check, the optional depth-model download (Hugging Face, ~27 MB), weather from Open-Meteo, favicon lookups, web searches you explicitly submit, and data for third-party widgets you choose to connect. The extension sends no analytics or activity history. Command palette results, tab/bookmark lists, timers, focus rules, automation rules and the diagnostics panel are all processed locally.

---

## Project structure

```
lumen-tab/
├── manifest.json              # MV3 manifest, permissions, content-script matches
├── newtab.html                # the new-tab page
├── engine.html                # 3D Wallpaper Engine (separate page)
├── focus.html                 # gentle page shown for sites paused during focus
├── styles.css / engine.css    # core styling
├── features.css               # command palette, focus, new widgets, rules, diagnostics
├── js/
│   ├── app.js                 # clock, dock, modes, settings, wallpaper, updates UI
│   ├── widgets*.js           # widget framework and built-in widgets
│   ├── widgets-browser.js    # tabs / recently closed / bookmarks / sessions / snippets
│   ├── widgets-productivity.js # persistent timers widget
│   ├── command-palette.js    # Ctrl/⌘K palette + quick capture
│   ├── background.js         # alarms, focus rules, omnibox, context menus, hotkey
│   ├── data.js / rules.js    # schema migrations, backups, rule evaluation, solar times
│   ├── timers.js / focus.js  # persistent timers and focus/DND state + overlay
│   ├── automations.js / health.js # rule runner/editor and local diagnostics
│   ├── engine.js             # depth inference, cut-out editing, wallpaper saving
│   ├── updates.js           # once-a-day release check + official ZIP link
│   └── ...                   # store, icons, weather, search, palette, dialogs
├── assets/                    # wallpapers, icons, logo, webfonts
├── vendor/ort/                # ONNX Runtime Web 1.31.1 (MIT, see notices)
├── scripts/build-zip.sh       # reproducible release archive builder
├── tests/                     # Node unit tests + archive smoke test (dev-only)
├── package.json               # dev-only test scripts; not shipped in the ZIP
├── CONTRIBUTING.md            # integration checklist
├── LICENSE                    # MIT
└── THIRD_PARTY_NOTICES.md     # third-party license notices
```

### Architecture

- **Manifest V3** extension: a service worker (`js/background.js`, owning alarms, focus rules, the omnibox, context menus and the global hotkey) plus a `chrome_url_overrides.newtab` page.
- **Storage:** `chrome.storage.local` for settings, timers, focus state, notes and sessions; IndexedDB for wallpapers, the depth model and the saved install-folder handle. Web Locks serialize page/worker writes to shared keys, and state/note updates merge independent edits. The worker stores absolute timestamps, so it can be killed and restarted safely.
- **Rendering:** vanilla ES modules loaded directly by the browser. No transpilation, no dependencies to install.
- **CSP:** `script-src 'self' 'wasm-unsafe-eval'` — no inline or remote scripts.

---

## Development

```bash
git clone https://github.com/IJAZAHMAD779/lumen-tab.git
cd lumen-tab
# Open chrome://extensions → Developer mode → Load unpacked → select this folder
```

To produce the distributable archive:

```bash
bash scripts/build-zip.sh                 # writes LumenTab.zip
bash scripts/build-zip.sh /tmp/test.zip  # or a custom path
```

The script packages only runtime files, puts `manifest.json` at the archive root, validates the JSON and prints the packaged version. Builds are byte-for-byte reproducible.

```bash
npm test                  # unit tests for versions, ZIP safety, rules, backups, state merges and widgets
python3 tests/smoke.py    # verify the checkout or an extracted archive
```

`package.json` is dev-only — it is not included in `LumenTab.zip`, and the extension still has
no runtime dependencies. CI parses every module, runs the tests, builds the archive and runs
the smoke test against the **extracted** archive.

**Conventions:** plain JavaScript ES modules, no framework, no build step, no generated files committed. New widgets are registered in `js/widgets.js` — the header comment there documents the widget API. Settings are declared in the `SETTINGS` sections of `js/app.js`. See [CONTRIBUTING.md](CONTRIBUTING.md) for the full integration checklist (especially the build script's file list, backup whitelist and schema version).

---

## Updates

The new tab checks `https://api.github.com/repos/IJAZAHMAD779/lumen-tab/releases/latest` at most once a day (public API, no sign-in) and shows a small notice when a newer version exists. Settings → About has **Check now** and a link to the release notes. The notice's **Download** button points only to the `LumenTab.zip` asset on this repository's official HTTPS GitHub release URL.

- A release must attach an asset named exactly **`LumenTab.zip`**, with `manifest.json` at the archive root and a version that matches the tag.
- Updates are deliberately manual: download the archive, extract it over the same folder shown as **Loaded from**, replace existing files, then press ↻ on `chrome://extensions`. The 1.1.1 package includes inert compatibility files that overwrite the old updater helpers from 1.1.0; keep the install path unchanged so Chrome retains the extension's local data.
- Lumen Tab does not download, unpack, or write executable files into its own install folder. Chrome Web Store installs are updated by the store.

---

## Troubleshooting

| Symptom | Fix |
|---|---|
| Chrome offers to restore the old new tab | Choose **Keep it** when prompted, or re-check the extension is enabled at `chrome://extensions`. |
| New tab is blank after unzipping | Make sure `manifest.json` is directly inside the folder you selected (not nested in a second folder). |
| Clock is hard to read | Settings → Clock → colour → **Dark**, or lower the fade / raise the wallpaper blur. |
| 3D Engine says "Not installed" | Open the engine from Settings → Wallpaper and download the ~27 MB model once; it is cached locally. |
| Weather doesn't show | Settings → Weather → pick a city, or allow location access when prompted. |
| Windows Security flags a downloaded ZIP | Do not bypass or exclude the warning. Check Protection history for the detection name and verify the file came from the official GitHub release; report a suspected false positive to Microsoft. |
| Want a clean slate | Settings → Backup → **Reset everything**. Export first if you want a backup. |
| Ctrl/⌘K does nothing | Check **Command palette** in Settings → Search, or see whether another extension has claimed the shortcut. |
| Focus blocking doesn't work | Enter bare domains (one per line, e.g. `example.com`) in Settings → Focus, then start a new session. Blocking rules are session-only and expire with it. |
| Solar rules never fire | Set a city in Settings → Weather first — sunrise/sunset are computed from that saved location, with no network lookup. |
| Browser widget is empty | Click **Allow browser access** inside the widget to grant the optional permissions. |

---

## Contributing

Bug reports, feature ideas, new widgets, wallpapers and documentation improvements are welcome.

- [Open an issue](https://github.com/IJAZAHMAD779/lumen-tab/issues) for bugs and suggestions.
- Fork the repository and submit a [pull request](https://github.com/IJAZAHMAD779/lumen-tab/pulls) against `main`.
- Keep changes dependency-free and consistent with the existing plain-JS style; test with **Load unpacked** before opening a PR.
- Run `npm test` and `bash scripts/build-zip.sh`. See [CONTRIBUTING.md](CONTRIBUTING.md) for the integration checklist.

---

## Release notes

- **1.1.2** — Fix widget dragging snapping back after saves by preserving unchanged state references and resolving drag occupancy and commits by widget ID.
- **1.1.1** — Remove the in-place self-updater; updates now download the official release ZIP for manual installation. Tighten release-asset URL validation and add a Windows Defender scan of the built archive in CI.
- **1.1.0** — Command palette + quick capture, `lt` omnibox keyword, right-click actions and global hotkey; Browser / Snippets / Timers widgets with optional permissions and saved sessions; persistent alarms and notifications; Focus/DND with local site blocking and generated ambient sound; automation rules with on-device sunrise/sunset; versioned migrations, richer backups with restore preview, local diagnostics, unit tests and archive-smoke CI.
- **1.0.2** — Update checks, release links and in-app download URLs now point to this repository; documentation, licensing and release packaging refreshed.
- **1.0.1** — Initial codebase: home screen, modes, widgets, streaming adapters and the 3D Wallpaper Engine.

## License

[MIT](LICENSE) · Third-party components and their required notices: [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).

Lumen Tab is an independent browser extension. It is not affiliated with or endorsed by Google, Chrome, or any of the third-party services its widgets can connect to.
