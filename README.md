<div align="center">
  <img src="assets/logo.png" alt="Lumen Tab logo" width="96">
  <h1>Lumen Tab</h1>
  <p><strong>A calmer new tab.</strong> A large clock tucked behind rolling hills, a dock of your own apps, and nothing else asking for your attention.</p>

  [![Version 1.0.2](https://img.shields.io/badge/version-1.0.2-blue.svg)](https://github.com/IJAZAHMAD779/lumen-tab/releases)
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

> ### [⬇ &nbsp;Download LumenTab.zip](https://github.com/IJAZAHMAD779/lumen-tab/releases/latest/download/LumenTab.zip)
> The latest release, served directly from GitHub Releases. A [raw direct-download copy](https://raw.githubusercontent.com/IJAZAHMAD779/lumen-tab/refs/tags/v1.0.2/LumenTab.zip) is also kept at the root of this repository, pinned to the v1.0.2 tag.

| # | Step | Detail |
|---|------|--------|
| 1 | **Unzip** into a permanent folder | e.g. `Documents/Lumen Tab`. Chrome reads from that folder on every new tab, so don't delete or move it. |
| 2 | Open **`chrome://extensions`** | Turn on **Developer mode** (top-right toggle). |
| 3 | Click **Load unpacked** | Select the folder that contains `manifest.json`. |
| 4 | Open a new tab | Choose **Keep it** if Chrome asks about the change. |

**Requirements:** Chrome, Edge, Brave, Vivaldi or another Chromium browser with Manifest V3 support (Chrome 88+). No account, no sign-in, no server. Installation takes about 30 seconds.

> Unpacked extensions are not auto-updated by the browser. Lumen Tab includes its own updater: it checks [releases](https://github.com/IJAZAHMAD779/lumen-tab/releases) once a day and can install a new version in place with one click. See [Updates](#updates).

---

## Why Lumen Tab

You open a new tab dozens of times a day — usually for a split second on the way somewhere else. That split second still sets the mood.

- **Calm by default.** The page feels like looking out a window, not at a dashboard. Everything that isn't the picture and the time stays small, soft and out of the way until you need it.
- **Yours, not ours.** Your apps, your wallpapers, your layout. Chill and Work modes let the same browser feel different at 11 pm on a Sunday and 10 am on a Monday.
- **Private by default.** No account, no analytics, no telemetry, no remote code. Settings, notes and watch history live in your browser and never leave it. Even the 3D wallpaper engine runs on your own machine.
- **Fast and light.** Plain HTML, CSS and ES modules. No framework, no bundler, no build step, so a new tab opens instantly.

## Feature tour

### The home screen

| Control | What it does |
|---|---|
| Clock & date | Large type behind the hills; 12/24-hour time, size, weight, fade, position and colour all adjustable. A small clock can live in the top bar instead. |
| Wallpapers | Four built-in scenes, each with its own clock position, fade and palette. Custom photos supported. |
| Readability | Clock colours are picked from the wallpaper; text turns dark automatically on light images. |
| Night mode | Dims the whole screen for late evenings. |
| Blur | Adjustable wallpaper blur, independent per mode. |

<p align="center">
  <img src="assets/wallpaper-dusk-thumb.jpg" alt="Dusk" width="160">
  <img src="assets/wallpaper-glen-thumb.jpg" alt="Glen" width="160">
  <img src="assets/wallpaper-mist-thumb.jpg" alt="Mist" width="160">
  <img src="assets/wallpaper-thumb.jpg" alt="Mountains" width="160">
</p>
<p align="center"><sub>Built-in wallpapers: Dusk · Glen · Mist · Mountains</sub></p>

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

Floating widgets drag anywhere and snap to a shared grid along the left and right edges (or move freely). Four sizes: 2×2, 2×4, 4×4 and 6×4.

**Productivity:** To-do · Notes · Sticky note · Pomodoro · Calendar · Events · World clock · App folder
**Information:** Weather (Open-Meteo, no API key) · GitHub contributions · Pinterest · Gmail accounts
**Teams:** GitLab · Jira · Keep watching (Netflix, Prime Video, Hotstar / JioHotstar)

Each widget has its own gear menu, and every widget can be resized or removed independently.

### Modes

**Chill** and **Work** each keep their own dock, wallpaper, widgets and clock style. Turn on *Separate setups* in Settings → Modes to give each mode a full copy of the settings, then switch from the top bar. Settings → Backup exports or imports apps, modes and settings as JSON; *Reset everything* starts over cleanly.

---

## Privacy & permissions

No analytics, telemetry, crash reporting, user accounts or remote code. All state is stored locally in `chrome.storage.local` with an IndexedDB fallback for large blobs. The extension asks for these permissions:

| Permission | Why |
|---|---|
| `storage`, `unlimitedStorage` | Settings, apps, notes, widgets and custom wallpapers on this device. |
| `favicon` | Dock icons from Chrome's own favicon cache. |
| `geolocation` | Optional "use my location" for the Weather widget. |
| `identity` | Optional OAuth sign-in for connected widgets (Pinterest). |
| `declarativeNetRequestWithHostAccess` | Removes a `WWW-Authenticate` header from Gmail feed replies so the browser can't show a sign-in dialog over the new tab. |
| `<all_urls>` host access | Fetching dock icons, weather data and the release check, plus the widgets you explicitly enable. Content scripts run only on the streaming domains listed in `manifest.json`. |

**Network requests are limited to:** the once-a-day GitHub Releases check, the optional depth-model download (Hugging Face, ~27 MB), weather from Open-Meteo, favicon lookups, and data for third-party widgets you choose to connect. The new tab itself sends nothing about you.

---

## Project structure

```
lumen-tab/
├── manifest.json              # MV3 manifest, permissions, content-script matches
├── newtab.html                # the new-tab page
├── engine.html                # 3D Wallpaper Engine (separate page)
├── styles.css / engine.css    # all styling
├── js/
│   ├── app.js                 # clock, dock, modes, settings, wallpaper, updates UI
│   ├── widgets*.js           # widget framework and built-in widgets
│   ├── engine.js             # depth inference, cut-out editing, wallpaper saving
│   ├── updater.js            # in-place updater (File System Access API)
│   ├── updates.js           # once-a-day release check
│   ├── watch-*.js            # streaming-site content scripts
│   └── ...                   # store, icons, weather, search, palette, dialogs
├── assets/                    # wallpapers, icons, logo, webfonts
├── vendor/ort/                # ONNX Runtime Web 1.31.1 (MIT, see notices)
├── scripts/build-zip.sh       # reproducible release archive builder
├── LICENSE                    # MIT
└── THIRD_PARTY_NOTICES.md     # third-party license notices
```

### Architecture

- **Manifest V3** extension: a service worker (`js/background.js`) plus a `chrome_url_overrides.newtab` page.
- **Content scripts** on Prime Video / Amazon Video, Netflix and Hotstar domains remember the last-watched title and artwork for the *Keep watching* widget.
- **Storage:** `chrome.storage.local` for settings; IndexedDB for wallpapers, the depth model and the saved install-folder handle.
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

**Conventions:** plain JavaScript ES modules, no framework, no build step, no generated files committed. New widgets are registered in `js/widgets.js` — the header comment there documents the widget API. Settings are declared in the `SETTINGS` sections of `js/app.js`.

---

## Updates

The new tab checks `https://api.github.com/repos/IJAZAHMAD779/lumen-tab/releases/latest` at most once a day (public API, no sign-in) and shows a small notice when a newer version exists. Settings → About has **Check now** and a link to the release notes.

- A release must attach an asset named exactly **`LumenTab.zip`**, with `manifest.json` at the archive root and a version that matches the tag.
- **Update now** uses the File System Access API to write into the folder the extension was loaded from. Files go to a staging folder first, `manifest.json` is swapped last, and a failed update leaves the installed files untouched. Settings, notes and wallpapers are stored in the browser, so they survive.
- Browsers without that API can use **Download** and unzip the archive over the existing folder, then press ↻ on the extensions page.
- In-place updating works for unpacked installs only; a store-published extension is updated by the store.

---

## Troubleshooting

| Symptom | Fix |
|---|---|
| Chrome offers to restore the old new tab | Choose **Keep it** when prompted, or re-check the extension is enabled at `chrome://extensions`. |
| New tab is blank after unzipping | Make sure `manifest.json` is directly inside the folder you selected (not nested in a second folder). |
| Clock is hard to read | Settings → Clock → colour → **Dark**, or lower the fade / raise the wallpaper blur. |
| 3D Engine says "Not installed" | Open the engine from Settings → Wallpaper and download the ~27 MB model once; it is cached locally. |
| Weather doesn't show | Settings → Weather → pick a city, or allow location access when prompted. |
| Update now fails | Confirm the folder you picked is the one shown under **Loaded from** on the extension's Details page, and that its `manifest.json` version matches the running version. |
| Want a clean slate | Settings → Backup → **Reset everything**. Export first if you want a backup. |

---

## Contributing

Bug reports, feature ideas, new widgets, wallpapers and documentation improvements are welcome.

- [Open an issue](https://github.com/IJAZAHMAD779/lumen-tab/issues) for bugs and suggestions.
- Fork the repository and submit a [pull request](https://github.com/IJAZAHMAD779/lumen-tab/pulls) against `main`.
- Keep changes dependency-free and consistent with the existing plain-JS style; test with **Load unpacked** before opening a PR.

---

## Release notes

- **1.0.2** — Update checks, release links and in-app download URLs now point to this repository; documentation, licensing and release packaging refreshed.
- **1.0.1** — Initial codebase: home screen, modes, widgets, streaming adapters and the 3D Wallpaper Engine.

## License

[MIT](LICENSE) · Third-party components and their required notices: [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).

Lumen Tab is an independent browser extension. It is not affiliated with or endorsed by Google, Chrome, or any of the third-party services its widgets can connect to.
