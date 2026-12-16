// Browser-level APIs, all local to this Chrome install.
//
// tabs / sessions / bookmarks are OPTIONAL permissions: nothing is asked for at install
// time; the Browser widget requests them only after the user clicks its access button.
// Nothing here sends data anywhere.

import * as store from './store.js';
import { cleanSession } from './data.js';
import { withLock } from './locks.js';

export const INBOX_KEY = 'lumen:inbox';
export const SESSIONS_KEY = 'sessions';
const OPTIONAL = ['tabs', 'sessions', 'bookmarks'];
const has = (api) => typeof chrome !== 'undefined' && !!chrome[api];
const uid = () => Math.random().toString(36).slice(2, 10);
const safe = (u) => {
  try {
    const parsed = new URL(u);
    return /^https?:$/.test(parsed.protocol) && parsed.hostname && !parsed.username && !parsed.password && parsed.href.length <= 2000 ? u : '';
  } catch { return ''; }
};

export async function browserAllowed() {
  if (!has('permissions')) return false;
  try { return !!(await chrome.permissions.contains({ permissions: OPTIONAL })); } catch { return false; }
}

/** Must be called from a user gesture (a button click). */
export async function requestBrowserAccess() {
  if (!has('permissions')) return false;
  try { return !!(await chrome.permissions.request({ permissions: OPTIONAL })); } catch { return false; }
}

export async function getTabs() {
  if (!has('tabs')) return [];
  try {
    const tabs = await chrome.tabs.query({});
    return tabs.filter((t) => safe(t.url)).map((t) => ({
      id: t.id, windowId: t.windowId, title: t.title || t.url, url: t.url,
      favIconUrl: safe(t.favIconUrl) ? t.favIconUrl : '', active: !!t.active,
    }));
  } catch { return []; }
}

export async function getRecentlyClosed() {
  if (!has('sessions')) return [];
  try {
    const list = await chrome.sessions.getRecentlyClosed({ maxResults: 15 });
    return list.filter((s) => s.tab && safe(s.tab.url)).map((s) => ({
      title: s.tab.title || s.tab.url, url: s.tab.url, sessionId: s.tab.sessionId,
    }));
  } catch { return []; }
}

export async function getBookmarks(query = '') {
  if (!has('bookmarks')) return [];
  try {
    const list = query ? await chrome.bookmarks.search(query) : await chrome.bookmarks.getRecent(40);
    return list.filter((b) => safe(b.url)).slice(0, 40).map((b) => ({ id: b.id, title: b.title || b.url, url: b.url }));
  } catch { return []; }
}

export async function activateTab(id, windowId) {
  if (!has('tabs')) return;
  try {
    await chrome.tabs.update(id, { active: true });
    if (windowId != null && has('windows')) await chrome.windows.update(windowId, { focused: true });
  } catch { /* tab closed in the meantime */ }
}

export async function closeTab(id) {
  if (!has('tabs')) return;
  try { await chrome.tabs.remove(id); } catch { /* already closed */ }
}

export async function closeDuplicates(tabs) {
  const seen = new Set();
  const ids = [];
  for (const t of tabs) {
    if (seen.has(t.url)) ids.push(t.id); else seen.add(t.url);
  }
  if (ids.length && has('tabs')) { try { await chrome.tabs.remove(ids); } catch { /* noop */ } }
  return ids.length;
}

export async function listSessions() {
  const got = (await store.get(SESSIONS_KEY))[SESSIONS_KEY];
  const seen = new Set();
  return (Array.isArray(got) ? got : []).map(cleanSession).filter((s) => {
    if (!s || seen.has(s.id)) return false;
    seen.add(s.id);
    return true;
  });
}

export async function saveSession(name, tabs = null) {
  const open = tabs || await getTabs();
  return withLock('lumen-tab-sessions', async () => {
    const sessions = await listSessions();
    sessions.unshift({ id: uid(), name: String(name || 'Session').slice(0, 60), at: Date.now(), tabs: open.map((t) => ({ title: t.title, url: t.url })) });
    await store.set({ [SESSIONS_KEY]: sessions.slice(0, 30) });
    return sessions.length;
  });
}

export async function deleteSession(id) {
  return withLock('lumen-tab-sessions', async () => {
    await store.set({ [SESSIONS_KEY]: (await listSessions()).filter((s) => s.id !== id) });
  });
}

export async function restoreSession(id) {
  const s = (await listSessions()).find((x) => x.id === id);
  if (!s || !has('tabs')) return 0;
  for (const t of s.tabs) { try { await chrome.tabs.create({ url: t.url, active: false }); } catch { /* noop */ } }
  return s.tabs.length;
}

/**
 * The service worker can't safely edit `state` while a new tab has it open (the page's
 * debounced save would overwrite it). Context-menu actions therefore land in a small
 * inbox that the page drains on boot and whenever it changes.
 */
export async function drainInbox(handler) {
  const drain = async () => {
    const items = (await store.get(INBOX_KEY))[INBOX_KEY];
    if (!Array.isArray(items) || !items.length) return 0;
    await store.set({ [INBOX_KEY]: [] });
    let done = 0;
    for (const item of items.slice(0, 50)) {
      try { await handler(item); done++; } catch { /* one bad item must not block the rest */ }
    }
    return done;
  };
  // Multiple new-tab pages receive the same storage event. A Web Lock makes only one of
  // them consume the queue, so a single right-click cannot create duplicate notes/apps.
  return withLock('lumen-tab-inbox', drain);
}
