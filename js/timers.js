// Persistent timers. Only absolute timestamps are stored, so a killed service worker
// or a browser restart recovers correctly. js/background.js owns the actual alarms.

import * as store from './store.js';
import { cleanTimer } from './data.js';
import { withLock } from './locks.js';

const KEY = 'timers';
const uid = () => Math.random().toString(36).slice(2, 10);
const withTimerLock = (run) => withLock('lumen-tab-timers', run);

export async function listTimers() {
  const got = (await store.get(KEY))[KEY];
  const seen = new Set();
  return (Array.isArray(got) ? got : []).map(cleanTimer).filter((t) => {
    if (!t || t.at <= Date.now() - 60000 || seen.has(t.id)) return false;
    seen.add(t.id);
    return true;
  });
}

export async function addTimer({ label = 'Timer', minutes = 5 }) {
  return withTimerLock(async () => {
    const at = Date.now() + Math.min(24 * 60, Math.max(1, Number(minutes) || 5)) * 60000;
    const timers = await listTimers();
    timers.push({ id: uid(), label: String(label).slice(0, 80), at, createdAt: Date.now() });
    await store.set({ [KEY]: timers.slice(0, 50) });
    return at;
  });
}

export async function removeTimer(id) {
  return withTimerLock(async () => store.set({ [KEY]: (await listTimers()).filter((t) => t.id !== id) }));
}

export function formatLeft(at, now = Date.now()) {
  const s = Math.max(0, Math.round((at - now) / 1000));
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
  const p = (n) => String(n).padStart(2, '0');
  return h ? `${h}:${p(m)}:${p(sec)}` : `${p(m)}:${p(sec)}`;
}

export function onTimersChanged(fn) {
  store.onChange?.((changes) => { if (changes[KEY]) fn(); });
}
