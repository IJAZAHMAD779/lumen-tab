// Schema versions, safe parsers, and the backup file format.
// Pure JavaScript: no DOM and no chrome.*, so all of this is unit-testable.

import { cleanRule } from './rules.js';

export const SCHEMA_VERSION = 3;
export const BACKUP_VERSION = 2;

const obj = (v) => v && typeof v === 'object' && !Array.isArray(v);
const arr = (v) => (Array.isArray(v) ? v : []);
const uid = () => Math.random().toString(36).slice(2, 10);
const text = (v, max = 2000) => (typeof v === 'string' ? v.slice(0, max) : '');
const time = (v) => (Number.isFinite(v) && v > 0 && v < 1e13 ? v : null);
const uniqueIds = (list) => {
  const seen = new Set();
  return list.filter((item) => {
    if (!item || seen.has(item.id)) return false;
    seen.add(item.id);
    return true;
  });
};
const safeId = (v) => typeof v === 'string' && /^[\w-]{1,60}$/.test(v) && !['__proto__', 'prototype', 'constructor'].includes(v);
const repairId = (value, prefix, seed = '') => {
  if (safeId(value)) return value;
  const source = `${prefix}:${typeof value === 'string' ? value : ''}:${seed}`;
  let hash = 2166136261;
  for (let i = 0; i < source.length; i++) hash = Math.imul(hash ^ source.charCodeAt(i), 16777619);
  return `${prefix}_${(hash >>> 0).toString(36)}`;
};
const httpUrl = (value) => {
  if (typeof value !== 'string') return '';
  try {
    const u = new URL(value);
    return ['http:', 'https:'].includes(u.protocol) && u.hostname && !u.username && !u.password && u.href.length <= 2000 ? u.href : '';
  } catch { return ''; }
};

/** Imported links are later assigned to anchors in the extension page. */
function cleanApp(a) {
  if (!obj(a) || typeof a.id !== 'string' || typeof a.url !== 'string') return null;
  const builtinNotes = a.builtin === 'notes';
  const url = builtinNotes ? '' : httpUrl(a.url);
  if (!builtinNotes && !url) return null;
  const id = safeId(a.id) ? a.id : uid();
  const icon = obj(a.icon) ? a.icon : null;
  let safeIcon = null;
  if (builtinNotes) safeIcon = { kind: 'builtin', source: 'custom' };
  else if (icon?.kind === 'remote' && httpUrl(icon.url)) {
    safeIcon = { kind: 'remote', url: httpUrl(icon.url), source: text(icon.source, 40), at: time(icon.at) || 0, pv: Number.isInteger(icon.pv) ? icon.pv : 1 };
  } else if (icon?.kind === 'data') {
    safeIcon = { kind: 'data', source: text(icon.source, 40), at: time(icon.at) || 0, pv: Number.isInteger(icon.pv) ? icon.pv : 1 };
  }
  const out = { id, name: text(a.name, 28) || 'App', url, icon: safeIcon };
  if (builtinNotes) out.builtin = 'notes';
  return out;
}

function cleanApps(list) {
  const ids = new Set();
  return arr(list).map(cleanApp).filter((a) => {
    if (!a || ids.has(a.id)) return false;
    ids.add(a.id);
    return true;
  });
}

function cleanNotes(data) {
  if (!obj(data) || !Array.isArray(data.list)) return null;
  const ids = new Set();
  const list = data.list.slice(0, 2000).filter(obj).map((n) => {
    const id = safeId(n.id) && !ids.has(n.id) ? n.id : uid();
    ids.add(id);
    return { id, title: text(n.title, 120), body: text(n.body, 10000), at: time(n.at) || Date.now(), star: n.star === true };
  });
  return { list, current: list.some((n) => n.id === data.current) ? data.current : list[0]?.id || null };
}

/** Clean profile/app/widget identifiers before they become DOM selectors or storage keys. */
function cleanProfiles(st) {
  const remap = new Map(), used = new Set();
  for (const p of st.profiles) {
    const old = p.id;
    let id = safeId(old) && !used.has(old) ? old : `mode_${uid()}`;
    while (used.has(id)) id = `mode_${uid()}`;
    p.id = id;
    if (!remap.has(old)) remap.set(old, id);
    used.add(id);
    p.name = text(p.name, 16) || id;
    p.apps = cleanApps(p.apps);
    const widgetIds = new Set();
    p.widgets = (p.widgets || []).map((w) => {
      const wid = safeId(w.id) ? w.id : uid();
      return { ...w, id: wid };
    }).filter((w) => {
      if (widgetIds.has(w.id)) return false;
      widgetIds.add(w.id);
      return true;
    });
  }
  const ids = new Set(st.profiles.map((p) => p.id));
  if (remap.has(st.activeProfile)) st.activeProfile = remap.get(st.activeProfile);
  else if (!ids.has(st.activeProfile)) st.activeProfile = st.profiles[0].id;
  if (remap.has(st.settingsMode)) st.settingsMode = remap.get(st.settingsMode);
  else if (!ids.has(st.settingsMode)) delete st.settingsMode;
  const oldSettings = obj(st.modeSettings) ? st.modeSettings : {};
  const modeSettings = {};
  for (const [old, settings] of Object.entries(oldSettings)) {
    const id = remap.get(old);
    if (id && obj(settings)) modeSettings[id] = { ...settings };
  }
  st.modeSettings = modeSettings;
}

/** Accept a domain or URL, returning a safe hostname for a DNR requestDomains rule. */
export function normalizeDomain(value) {
  const raw = text(value, 500).trim().toLowerCase();
  if (!raw) return '';
  try {
    const u = new URL(raw.includes('://') ? raw : `https://${raw}`);
    if (!['http:', 'https:'].includes(u.protocol) || !u.hostname || /\s/.test(u.hostname)) return '';
    return u.hostname.replace(/^www\./, '').replace(/\.$/, '');
  } catch { return ''; }
}

/** A persistent timer. `at` is an absolute timestamp, so a killed service worker can recover. */
export function cleanTimer(t) {
  if (!obj(t) || !time(t.at)) return null;
  return {
    id: repairId(t.id, 'timer', `${t.at}:${t.createdAt}:${t.label}`),
    label: text(t.label, 80) || 'Timer',
    at: t.at,
    createdAt: time(t.createdAt) || Date.now(),
  };
}

/** A saved window of tabs. URLs are checked so a damaged file can't inject javascript:. */
export function cleanSession(s) {
  if (!obj(s)) return null;
  const safeUrl = (u) => httpUrl(u) || null;
  return {
    id: repairId(s.id, 'session', `${s.at}:${s.name}:${JSON.stringify(arr(s.tabs).map((t) => t?.url || ''))}`),
    name: text(s.name, 60) || 'Session',
    at: time(s.at) || Date.now(),
    tabs: arr(s.tabs).slice(0, 100).map((t) => ({ title: text(t?.title, 200), url: safeUrl(t?.url) })).filter((t) => t.url),
  };
}

export const cleanFocus = (f) => (!obj(f) || !time(f.until) ? null : {
  until: f.until,
  startedAt: time(f.startedAt) || Date.now(),
  minutes: Number.isFinite(f.minutes) ? Math.min(240, Math.max(1, f.minutes)) : 25,
  sites: [...new Set(arr(f.sites).map(normalizeDomain).filter(Boolean))].slice(0, 100),
  sound: !!f.sound,
});

/**
 * Bring stored state up to the current schema. Called from normalize() on every load and
 * on every cross-tab storage change, so it must be cheap and idempotent.
 * app.js's older migrate() runs first and handles pre-v2 ("Person 1/2") profiles.
 */
export function migrateState(st) {
  if (!obj(st) || Number(st.v) < 2) return st;
  st.automations = arr(st.automations).map(cleanRule).filter(Boolean).slice(0, 50);
  st.settings = obj(st.settings) ? st.settings : {};
  if (st.settings.palette === undefined) st.settings.palette = true;
  if (st.settings.focusMinutes === undefined) st.settings.focusMinutes = 25;
  if (st.settings.focusSites === undefined) st.settings.focusSites = [];
  if (!Array.isArray(st.settings.focusSites)) st.settings.focusSites = [];
  st.settings.focusSites = st.settings.focusSites.slice(0, 100).map((s) => text(s, 200));
  st.v = SCHEMA_VERSION;
  return st;
}

/**
 * Validate and reduce a backup file before anything is saved.
 * Only known domains come in: state, notes, app icons, timers, sessions.
 * Everything else (update records, sign-ins, caches, focus state) is dropped — a file
 * from someone else must never be able to set where updates download from, for example.
 * `isKnownWidget` is injected so this stays free of any DOM dependency.
 */
export function checkBackup(data, isKnownWidget = () => true) {
  if (!obj(data) || !obj(data.state)) throw new Error('not a backup');
  const st = data.state;
  if (!Array.isArray(st.profiles) || !st.profiles.length || st.profiles.length > 20) throw new Error('no modes');
  for (const p of st.profiles) {
    if (!obj(p) || typeof p.id !== 'string' || !p.id || p.id.length > 60) throw new Error('bad mode');
    if (p.apps != null && !Array.isArray(p.apps)) throw new Error('bad apps');
    if (p.widgets != null && !Array.isArray(p.widgets)) throw new Error('bad widgets');
    p.apps = cleanApps(p.apps);
    p.widgets = (p.widgets || []).filter((w) => obj(w) && typeof w.type === 'string' && isKnownWidget(w.type));
    if (typeof p.name !== 'string') p.name = p.id;
  }
  if (st.settings != null && !obj(st.settings)) throw new Error('bad settings');
  cleanProfiles(st);
  const profileIds = new Set(st.profiles.map((p) => p.id));
  st.automations = arr(st.automations).map(cleanRule).filter((r) => r && (r.action !== 'mode' || profileIds.has(r.value))).slice(0, 50);
  st.v = SCHEMA_VERSION;

  const out = { state: st };
  const notes = cleanNotes(data.notes);
  if (notes) out.notes = notes;
  for (const [k, v] of Object.entries(data)) {
    if (/^icon:[\w-]{1,60}$/.test(k) && typeof v === 'string' && v.startsWith('data:image/') && v.length < 3e6) out[k] = v;
  }
  out.timers = uniqueIds(arr(data.timers).map(cleanTimer).filter(Boolean)).slice(0, 50);
  out.sessions = uniqueIds(arr(data.sessions).map(cleanSession).filter(Boolean)).slice(0, 50);
  return out;
}

/** A short, human-readable summary used by the restore confirmation dialog. */
export function backupSummary(data) {
  const apps = (data.state?.profiles || []).reduce((n, p) => n + (p.apps?.length || 0), 0);
  const widgets = (data.state?.profiles || []).reduce((n, p) => n + (p.widgets?.length || 0), 0);
  return [
    `${data.state?.profiles?.length || 0} modes`, `${apps} apps`, `${widgets} widgets`,
    `${data.notes?.list?.length || 0} notes`, `${data.timers?.length || 0} timers`, `${data.sessions?.length || 0} sessions`,
  ].join(' · ');
}
