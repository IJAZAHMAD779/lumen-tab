# Lumen Tab

A Chrome Manifest V3 new-tab page that replaces the default new-tab with a calm, TV‑style screen: a large clock tucked behind rolling hills and a dock of your favorite apps. No framework, no build step, and all processing happens on‑device.

![Lumen Tab logo](assets/logo.png =112x112)
*Lumen Tab – a large clock behind the mountains, a search bar, and a dock of apps below*

## Quick install

1. **Download** the latest release: <a href="https://github.com/rahul-codes-insta/better-tab/releases/latest/download/LumenTab.zip">LumenTab.zip</a>  
   (the asset name stays `LumenTab.zip` for existing installs; new installs use this file).
2. **Enable Developer mode** in `chrome://extensions` (top‑right toggle).
3. Click **Load unpacked** and select the `Lumen Tab` folder that contains `manifest.json`.
4. Open a new tab and choose **Keep it** if Chrome prompts.

## Why Lumen Tab

You open a new tab dozens of times a day. Most of the time it's for a split second, on the way to somewhere else. But that split second sets the mood.

- **Calm first.** The page feels like looking out a window, not at a dashboard. Everything that isn't the picture and the time stays small, soft and out of the way until you need it.
- **Yours, not ours.** Your apps, your wallpapers, your layout. Chill and Work modes let the same browser feel different at 11 pm on a Sunday and 10 am on a Monday.
- **Private by default.** No account, no server, no tracking. Your settings, notes and watch history live in your browser and never leave it. Even the 3D wallpaper engine runs entirely on your own computer.
- **Fast and light.** Plain HTML, CSS and JavaScript with no framework and no build step, so a new tab opens instantly.

## Features

### The home screen

- A large clock that sits behind hills, trees and mountains, with a date above it.
- Four built‑in wallpapers (Dusk, Glen, Mist and Mountains), each with its own clock position and fade.
- Clock colours picked from your wallpaper, plus Default, Dark and a colour picker of your own.
- Clock size, weight, fade and position, wallpaper blur, small clock in the top bar, 12/24‑hour time.
- Text turns dark automatically on light wallpapers so it stays readable.
- Night mode that dims everything for late evenings.

### 3D Wallpaper Engine

- Turn any photo into a wallpaper with the clock behind the subject.
- Uses an on‑device depth model (optional ~27 MB download); your photo never leaves your computer.
- Fine‑tune the depth, edge softness and clock height, or paint the cut‑out by hand.

## Technical overview

- **Manifest V3** extension with a service worker (`js/background.js`) and a new‑tab page (`newtab.html`).
- Content scripts inject on `*.primevideo.com`, `*.amazon.in/gp/video`, `*.amazon.com/gp/video`, Netflix and Hotstar domains.
- Storage: `chrome.storage.local` with IndexedDB fallback (`bettertab` / `bettertab-engine-v2` keys).
- On‑device depth model: ONNX Runtime WebAssembly bundle in `vendor/ort/`.
- Streaming adapters: `watch-netflix.js`, `watch-hotstar.js`, `watch-prime.js` – each remembers the last‑watched title and artwork.
- Update mechanism: once‑a‑day check against GitHub Releases; the release zip is named `BetterTab.zip` (backward‑compatible) and `LumenTab.zip` for new releases.

## Contributing

Contributions of every size are welcome: a bug report, a typo fix, a new widget, a wallpaper, or a whole new idea.

- Open an [issue](https://github.com/rahul-codes-insta/better-tab/issues) to report a bug or suggest a feature.
- Fork the repo, add your change, and submit a pull request.
- Follow the coding style in the existing files (plain JS, no transpilation).

## License

MIT. See the `LICENSE` file for details.

<p align="center">Made with care by <a href="https://github.com/rahul-codes-insta">Rahul</a>. If Lumen Tab makes your new tab a little nicer, a ⭐ on GitHub means a lot.</p>