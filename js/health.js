// Local, telemetry-free diagnostics for Settings → About. Counts only: no app names,
// URLs, note text or wallpaper data are ever displayed or copied.

import * as store from './store.js';
import { browserAllowed } from './browser-api.js';
import { listTimers } from './timers.js';
import { getFocus } from './focus.js';

async function collect(ctx) {
  const st = ctx.getState?.() || {};
  const bytes = (typeof chrome !== 'undefined' && chrome.storage?.local?.getBytesInUse)
    ? await chrome.storage.local.getBytesInUse(null).catch(() => null) : null;
  const upd = (await store.get('upd:last').catch(() => ({})))['upd:last'];
  let version = 'preview';
  try { version = chrome.runtime.getManifest().version; } catch { /* plain web preview */ }
  const profiles = st.profiles || [];
  return [
    ['Version', version],
    ['Storage used', bytes == null ? 'unavailable' : `${(bytes / 1048576).toFixed(1)} MB`],
    ['Modes / apps / widgets', `${profiles.length} / ${profiles.reduce((n, p) => n + (p.apps?.length || 0), 0)} / ${profiles.reduce((n, p) => n + (p.widgets?.length || 0), 0)}`],
    ['Automation rules', `${st.automations?.length || 0}`],
    ['Persistent timers', `${(await listTimers().catch(() => [])).length}`],
    ['Focus session', (await getFocus().catch(() => null)) ? 'active' : 'off'],
    ['Browser permissions', (await browserAllowed().catch(() => false)) ? 'granted' : 'not granted (optional)'],
    ['Last update check', upd?.at ? new Date(upd.at).toLocaleString() : 'never'],
  ];
}

export function mountHealth(el, ctx) {
  el.innerHTML = `<div class="health">
      <div class="health-grid"></div>
      <div class="health-actions"><button type="button" class="btn sm ghost">Copy diagnostics</button></div>
      <p class="health-note">Counts only. Nothing is uploaded, and no names or links are included.</p>
    </div>`;
  el.querySelector('button').addEventListener('click', async () => {
    const rows = await collect(ctx);
    const text = ['Lumen Tab diagnostics', ...rows.map(([k, v]) => `${k}: ${v}`)].join('\n');
    try { await navigator.clipboard.writeText(text); } catch { /* clipboard blocked */ }
    const b = el.querySelector('button');
    b.textContent = 'Copied';
    setTimeout(() => { b.textContent = 'Copy diagnostics'; }, 1600);
  });
}

export async function refreshHealth(el, ctx) {
  const grid = el.querySelector('.health-grid');
  if (!grid) return;
  const rows = await collect(ctx);
  grid.replaceChildren(...rows.flatMap(([k, v]) => {
    const a = document.createElement('span'); a.className = 'health-k'; a.textContent = k;
    const b = document.createElement('span'); b.className = 'health-v'; b.textContent = v;
    return [a, b];
  }));
}
