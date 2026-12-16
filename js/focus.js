// Focus / Do Not Disturb: a timed session that hides the dock and widgets, shows one
// countdown, and (in the service worker) redirects a user-defined site list to focus.html.
// Ambient sound is generated with Web Audio — no downloads, no network, no assets.

import * as store from './store.js';
import { cleanFocus, normalizeDomain } from './data.js';
import { withLock } from './locks.js';

const KEY = 'focus';

export async function getFocus() {
  const f = cleanFocus((await store.get(KEY))[KEY]);
  return f && f.until > Date.now() ? f : null;
}

export async function startFocus({ minutes = 25, sites = [] } = {}) {
  const duration = Math.min(240, Math.max(1, Number(minutes) || 25));
  const clean = [...new Set((Array.isArray(sites) ? sites : []).map(normalizeDomain).filter(Boolean))].slice(0, 100);
  return withLock('lumen-tab-focus', async () => {
    const startedAt = Date.now();
    const f = {
      until: startedAt + duration * 60000,
      startedAt,
      minutes: duration,
      sites: clean,
      sound: false, // audio starts only from the explicit button gesture in the focus overlay
    };
    await store.set({ [KEY]: f });
    return f;
  });
}

export async function stopFocus() { await withLock('lumen-tab-focus', () => store.set({ [KEY]: null })); }

export function onFocusChanged(fn) {
  store.onChange?.((changes) => { if (changes[KEY]) fn(); });
}

/* ---------------- the overlay on the new tab ---------------- */

let audio = null;
function setSound(on) {
  try {
    if (on && !audio) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      const ctx = new Ctx();
      const buf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
      const d = buf.getChannelData(0);
      let last = 0;
      for (let i = 0; i < d.length; i++) { const w = Math.random() * 2 - 1; last = (last + 0.02 * w) / 1.02; d[i] = last * 3.5; }
      const src = ctx.createBufferSource();
      src.buffer = buf; src.loop = true;
      const gain = ctx.createGain(); gain.gain.value = 0.1;
      src.connect(gain).connect(ctx.destination); src.start();
      audio = { ctx, src };
    } else if (!on && audio) {
      audio.src.stop(); audio.ctx.close().catch(() => {}); audio = null;
    }
  } catch { /* audio is optional */ }
}

const fmt = (ms) => {
  const s = Math.max(0, Math.round(ms / 1000));
  const p = (n) => String(n).padStart(2, '0');
  return `${p(Math.floor(s / 60))}:${p(s % 60)}`;
};

export function initFocusUI() {
  const el = document.createElement('dialog');
  el.className = 'focus-ui';
  el.hidden = true;
  el.setAttribute('aria-label', 'Focus session');
  el.innerHTML = `
    <div class="focus-card">
      <div class="focus-kicker">Focusing</div>
      <div class="focus-time" aria-live="off">25:00</div>
      <div class="focus-note">Everything else can wait.</div>
      <div class="focus-actions">
        <button type="button" class="focus-sound" aria-pressed="false">Ambient sound</button>
        <button type="button" class="focus-end">Finish early</button>
      </div>
    </div>`;
  document.body.append(el);
  const time = el.querySelector('.focus-time');
  const soundBtn = el.querySelector('.focus-sound');
  let active = null, tick = 0, request = 0;
  el.addEventListener('cancel', (e) => e.preventDefault()); // Esc does not silently end the focus session

  soundBtn.addEventListener('click', () => {
    const on = soundBtn.getAttribute('aria-pressed') !== 'true';
    soundBtn.setAttribute('aria-pressed', String(on));
    setSound(on);
  });
  el.querySelector('.focus-end').addEventListener('click', async () => { await stopFocus(); render(); });

  async function render() {
    const seq = ++request;
    const next = await getFocus();
    if (seq !== request) return;
    active = next;
    document.body.classList.toggle('focusing', !!active);
    clearInterval(tick);
    if (!active) {
      if (el.open) el.close();
      el.hidden = true;
      setSound(false);
      soundBtn.setAttribute('aria-pressed', 'false');
      return;
    }
    el.hidden = false;
    if (!el.open) el.showModal(); // the dialog traps focus and inerts the rest of the page
    const paint = () => { time.textContent = fmt(active.until - Date.now()); };
    paint();
    tick = setInterval(() => {
      if (!active || active.until <= Date.now()) { render(); return; }
      paint();
    }, 1000);
  }

  onFocusChanged(render);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) render(); });
  render();
  return { refresh: render };
}
