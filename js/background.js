// Lumen Tab's Manifest V3 service worker.
//
// It owns everything that must work when no new tab is open: persistent timer alarms,
// focus-session site blocking, the omnibox keyword, right-click actions and the global
// hotkey. All state lives in chrome.storage.local — the worker can be killed at any moment.
//
// Gmail accounts (js/google-widget.js) asks Gmail's inbox feed which email is signed in at
// /u/0, /u/1, … For the first empty slot Gmail answers with an old-style "sign in required"
// (HTTP Basic auth) header. Requests made here never show a browser sign-in box, and the
// rule below removes that header as a second safeguard.

import { cleanRule, contextFor, dueRules } from './rules.js';
import { cleanTimer, normalizeDomain } from './data.js';
import { ENGINES } from './search.js';
import { withLock } from './locks.js';

const NO_SIGNIN_BOX = {
  id: 1,
  priority: 1,
  action: { type: 'modifyHeaders', responseHeaders: [{ header: 'www-authenticate', operation: 'remove' }] },
  condition: { urlFilter: '|https://mail.google.com/mail/u/*/feed/atom', resourceTypes: ['xmlhttprequest', 'other'] },
};
try {
  chrome.declarativeNetRequest?.updateSessionRules({ removeRuleIds: [1], addRules: [NO_SIGNIN_BOX] }).catch(() => {});
} catch { /* not supported: the background request alone already avoids the box */ }

const EMAIL = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/;
const K_TIMERS = 'timers', K_FOCUS = 'focus', K_INBOX = 'lumen:inbox', K_AUTO_LAST = 'lumen:auto-last';
const A_FOCUS = 'focus-end', A_AUTOMATIONS = 'automation-minute', FOCUS_RULE = 100;

const get = (keys) => chrome.storage.local.get(keys);
const set = (obj) => chrome.storage.local.set(obj);
const cleanSites = (s) => [...new Set((Array.isArray(s) ? s : []).map(normalizeDomain).filter(Boolean))].slice(0, 100);
function timerList(value) {
  const seen = new Set();
  return (Array.isArray(value) ? value : []).map(cleanTimer).filter((t) => {
    if (!t || seen.has(t.id)) return false;
    seen.add(t.id);
    return true;
  });
}

function notify(id, title, message) {
  if (!chrome.notifications?.create) return;
  try {
    const result = chrome.notifications.create(id, {
      type: 'basic', iconUrl: chrome.runtime.getURL('assets/icon128.png'),
      title, message, priority: 1,
    });
    result?.catch?.(() => {});
  } catch { /* notifications are a nice-to-have */ }
}

/* ---------------- persistent timers ---------------- */

async function syncTimers() {
  if (!chrome.alarms) return;
  return withLock('lumen-tab-timers', async () => {
  const now = Date.now();
  const stored = (await get(K_TIMERS))[K_TIMERS];
  const raw = Array.isArray(stored) ? stored : [];
  const timers = timerList(raw);
  const expired = timers.filter((t) => t.at <= now);
  for (const t of expired) notify(`timer-${t.id}`, 'Timer finished', t.label || 'Your Lumen Tab timer is up.');
  const live = timers.filter((t) => t.at > now);
  if (JSON.stringify(raw) !== JSON.stringify(live)) await set({ [K_TIMERS]: live });
  const all = await chrome.alarms.getAll();
  const wanted = new Set(live.map((t) => `timer:${t.id}`));
  for (const a of all) if (a.name.startsWith('timer:') && !wanted.has(a.name)) await chrome.alarms.clear(a.name);
  for (const t of live) await chrome.alarms.create(`timer:${t.id}`, { when: t.at });
  });
}

/* ---------------- focus / do not disturb ---------------- */

async function syncFocus() {
  if (!chrome.alarms || !chrome.declarativeNetRequest) return;
  return withLock('lumen-tab-focus', async () => {
  const f = (await get(K_FOCUS))[K_FOCUS];
  const active = f && Number.isFinite(f.until) && f.until > Date.now() ? f : null;
  const sites = cleanSites(active?.sites);
  let existing = [];
  try { existing = await chrome.declarativeNetRequest.getSessionRules(); } catch { /* older Chrome */ }
  const stale = existing.filter((r) => r.id >= FOCUS_RULE).map((r) => r.id);
  const rules = active && sites.length ? [{
    id: FOCUS_RULE, priority: 1,
    action: { type: 'redirect', redirect: { extensionPath: '/focus.html' } },
    condition: { requestDomains: sites, resourceTypes: ['main_frame'] },
  }] : [];
  try {
    await chrome.declarativeNetRequest.updateSessionRules({ removeRuleIds: stale, addRules: rules });
  } catch { /* a bad domain simply means no blocking this session */ }
  await chrome.alarms.clear(A_FOCUS);
  if (active) await chrome.alarms.create(A_FOCUS, { when: active.until });
  else if (f) await set({ [K_FOCUS]: null });
  });
}

async function syncAutomations() {
  if (!chrome.alarms) return;
  const [stored, alarm] = await Promise.all([get('state'), chrome.alarms.get(A_AUTOMATIONS)]);
  const enabled = (Array.isArray(stored.state?.automations) ? stored.state.automations : [])
    .some((r) => !!cleanRule(r)?.enabled);
  if (enabled && !alarm) await chrome.alarms.create(A_AUTOMATIONS, { periodInMinutes: 1 });
  else if (!enabled && alarm) await chrome.alarms.clear(A_AUTOMATIONS);
}

const SHARED_SETTINGS = ['searchEngine', 'searchApps', 'searchNewTab', 'searchRemember', 'searchAnywhere', 'searchHints', 'modesOn', 'splitModes', 'showAdvanced', 'brandfetchId', 'weatherLoc', 'builtinClockTop', 'updateCheck', 'palette', 'focusMinutes', 'focusSites'];

/** Match app.js's split-mode swap when a scheduled rule changes the active profile. */
function changeActiveMode(st, id) {
  if (st.settings?.splitModes) {
    st.modeSettings = st.modeSettings && typeof st.modeSettings === 'object' ? st.modeSettings : {};
    const from = st.settingsMode || st.activeProfile;
    if (from && from !== id) {
      st.modeSettings[from] = { ...st.settings };
      const next = st.modeSettings[id] ? { ...st.settings, ...st.modeSettings[id] } : { ...st.settings };
      for (const key of SHARED_SETTINGS) if (Object.hasOwn(st.settings, key)) next[key] = st.settings[key];
      st.settings = next;
    }
    st.settingsMode = id;
  }
  st.activeProfile = id;
}

/** Execute due rules in the worker so they keep working after every new tab closes. */
async function runAutomationsOnce() {
  return withLock('lumen-tab-state', () => withLock('lumen-tab-focus', async () => {
  const got = await get(['state', 'wx:coords', K_AUTO_LAST]);
  const st = got.state;
  if (!st || !Array.isArray(st.automations)) return;
  const storedLoc = st.settings?.weatherLoc;
  const loc = storedLoc?.lat != null && storedLoc?.lon != null
    ? storedLoc
    : (storedLoc?.auto ? got['wx:coords'] : null);
  const ctx = contextFor(new Date(), loc);
  const marks = Object.create(null);
  const savedMarks = got[K_AUTO_LAST];
  if (savedMarks && typeof savedMarks === 'object' && !Array.isArray(savedMarks)) {
    for (const [id, stamp] of Object.entries(savedMarks)) {
      if (/^[\w-]{1,60}$/.test(id) && typeof stamp === 'string') marks[id] = stamp.slice(0, 40);
    }
  }
  const rules = st.automations.map(cleanRule).filter(Boolean);
  const liveIds = new Set(rules.map((r) => r.id));
  const staleMarks = Object.keys(marks).filter((id) => !liveIds.has(id));
  const due = dueRules(rules, ctx, marks).sort((a, b) => Number(b.action === 'mode') - Number(a.action === 'mode'));
  if (!due.length) {
    if (staleMarks.length) {
      for (const id of staleMarks) delete marks[id];
      await set({ [K_AUTO_LAST]: marks });
    }
    return;
  }

  st.settings = st.settings && typeof st.settings === 'object' ? st.settings : {};
  st.automations = rules;
  let focus = null;
  for (const rule of due) {
    const solar = rule.kind === 'sunrise' || rule.kind === 'sunset';
    const stamp = solar ? ctx.solarStamp : ctx.stamp;
    marks[rule.id] = stamp;
    rule.lastRun = stamp;
    if (rule.action === 'mode' && st.profiles?.some((p) => p.id === rule.value)) {
      changeActiveMode(st, rule.value);
    } else if (rule.action === 'night') {
      st.settings.night = rule.value === 'on';
    } else if (rule.action === 'widgets') {
      st.settings.widgetsShown = rule.value === 'on';
    } else if (rule.action === 'focus') {
      const current = (await get(K_FOCUS))[K_FOCUS];
      if (!current || current.until <= Date.now()) {
        const minutes = Math.max(1, Math.min(240, Number(st.settings.focusMinutes) || 25));
        focus = {
          until: Date.now() + minutes * 60000,
          startedAt: Date.now(), minutes,
          sites: cleanSites(st.settings.focusSites), sound: false,
        };
      }
    }
  }
  // Keep the idempotency map small and remove ids for deleted rules.
  for (const id of Object.keys(marks)) if (!liveIds.has(id)) delete marks[id];
  const update = { state: st, [K_AUTO_LAST]: marks };
  if (focus) update[K_FOCUS] = focus;
  await set(update);
  }));
}

// Alarm ticks, startup and state changes can overlap while storage is still resolving.
// Serialize them so the first run writes its idempotency marks before the next checks due rules.
let automationQueue = Promise.resolve();
function runAutomations() {
  const current = automationQueue.then(runAutomationsOnce, runAutomationsOnce);
  automationQueue = current.catch(() => {});
  return current;
}

chrome.alarms?.onAlarm.addListener(async (alarm) => {
  if (alarm.name === A_AUTOMATIONS) {
    await runAutomations();
    return;
  }
  if (alarm.name === A_FOCUS) {
    const ended = await withLock('lumen-tab-focus', async () => {
      const current = (await get(K_FOCUS))[K_FOCUS];
      if (!current || !Number.isFinite(current.until) || current.until > Date.now()) return false;
      await set({ [K_FOCUS]: null });
      return true;
    });
    if (ended) notify('focus-done', 'Focus session finished', 'The sites you paused are available again.');
    await syncFocus();
    return;
  }
  if (alarm.name.startsWith('timer:')) {
    const id = alarm.name.slice(6);
    const finished = await withLock('lumen-tab-timers', async () => {
      const stored = (await get(K_TIMERS))[K_TIMERS];
      const list = timerList(stored);
      const timer = list.find((x) => x.id === id);
      if (!timer || timer.at > Date.now() + 5000) return null;
      await set({ [K_TIMERS]: list.filter((x) => x.id !== id) });
      return timer;
    });
    if (finished) notify(`timer-${id}`, 'Timer finished', finished.label || 'Your Lumen Tab timer is up.');
    await syncTimers();
  }
});

chrome.storage.onChanged.addListener((changes, area) => {
  if (area !== 'local') return;
  if (changes[K_TIMERS]) syncTimers().catch(() => {});
  if (changes[K_FOCUS]) syncFocus().catch(() => {});
  if (changes.state) {
    syncAutomations().catch(() => {});
    runAutomations().catch(() => {});
  }
});

/* ---------------- omnibox: type "lt" in the address bar ---------------- */

let omniboxQuery = 0;
if (chrome.omnibox) {
  chrome.omnibox.setDefaultSuggestion({ description: 'Search your Lumen Tab apps, or type a note to save it' });
  chrome.omnibox.onInputChanged.addListener((text, suggest) => {
    const queryId = ++omniboxQuery;
    const q = text.trim().toLowerCase();
    get('state').then(({ state }) => {
      if (queryId !== omniboxQuery) return;
      const apps = [];
      for (const p of state?.profiles || []) for (const a of p.apps || []) {
        if (a.url && (a.name || '').toLowerCase().includes(q) && !apps.some((x) => x.url === a.url)) apps.push(a);
      }
      const out = apps.slice(0, 5).map((a) => ({ content: a.url, description: `${escapeXml(a.name || a.url)} — <dim>open app</dim>` }));
      if (q) out.push({ content: `note:${text}`, description: `Save <match>“${escapeXml(text.slice(0, 60))}”</match> as a note` });
      suggest(out);
    }).catch(() => { if (queryId === omniboxQuery) suggest([]); });
  });
  chrome.omnibox.onInputEntered.addListener(async (text) => {
    if (text.startsWith('note:')) {
      pushInbox({ type: 'note', text: text.slice(5) }).catch(() => {});
      return;
    }
    const raw = text.trim();
    let url = '';
    try {
      const candidate = /^https?:\/\//i.test(raw) ? new URL(raw) : new URL(`https://${raw}`);
      if (!/\s/.test(raw) && candidate.hostname.includes('.')) url = candidate.href;
    } catch { /* not a URL: search it */ }
    let target = url;
    if (!target) {
      try {
        const { state } = await get('state');
        const engine = ENGINES.find((e) => e.id === state?.settings?.searchEngine) || ENGINES[0];
        target = engine.url(encodeURIComponent(raw));
      } catch { target = ENGINES[0].url(encodeURIComponent(raw)); }
    }
    chrome.tabs.create({ url: target }).catch(() => {});
  });
}
const escapeXml = (s) => String(s || '').replace(/[<>&"']/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '&apos;' }[c]));

/* ---------------- right-click actions ---------------- */

async function pushInbox(item) {
  let clean = null;
  if (item?.type === 'note') {
    const text = String(item.text || '').slice(0, 5000);
    if (text) clean = { type: 'note', text };
  } else if (item?.type === 'app') {
    try {
      const url = new URL(String(item.url || ''));
      if (/^https?:$/.test(url.protocol) && url.hostname && !url.username && !url.password && url.href.length <= 2000) {
        clean = { type: 'app', url: url.href, title: String(item.title || url.href).slice(0, 120) };
      }
    } catch { /* ignore malformed or unsafe links */ }
  }
  if (!clean) return;
  const write = async () => {
    const cur = (await get(K_INBOX))[K_INBOX];
    const list = Array.isArray(cur) ? cur : [];
    list.push({ ...clean, at: Date.now() });
    await set({ [K_INBOX]: list.slice(-50) });
  };
  // Share the same cross-tab lock as the new-tab reader so simultaneous context-menu
  // captures and drains cannot overwrite one another in chrome.storage.local.
  return withLock('lumen-tab-inbox', write);
}

if (chrome.contextMenus) {
  chrome.runtime.onInstalled.addListener(() => {
    chrome.contextMenus.removeAll(() => {
      if (chrome.runtime.lastError) return;
      chrome.contextMenus.create({ id: 'lt-add-link', title: 'Add link to Lumen Tab', contexts: ['link'] }, () => void chrome.runtime.lastError);
      chrome.contextMenus.create({ id: 'lt-save-selection', title: 'Save selection as a Lumen Tab note', contexts: ['selection'] }, () => void chrome.runtime.lastError);
      chrome.contextMenus.create({ id: 'lt-open', title: 'Open Lumen Tab', contexts: ['page'] }, () => void chrome.runtime.lastError);
    });
  });
  chrome.contextMenus.onClicked.addListener((info) => {
    if (info.menuItemId === 'lt-add-link' && info.linkUrl) pushInbox({ type: 'app', url: info.linkUrl, title: info.linkUrl }).catch(() => {});
    else if (info.menuItemId === 'lt-save-selection' && info.selectionText) pushInbox({ type: 'note', text: info.selectionText }).catch(() => {});
    else if (info.menuItemId === 'lt-open') chrome.tabs.create({ url: chrome.runtime.getURL('newtab.html') }).catch(() => {});
  });
}

/* ---------------- global hotkey ---------------- */

chrome.commands?.onCommand.addListener((cmd) => {
  if (cmd === 'open-palette') chrome.tabs.create({ url: chrome.runtime.getURL('newtab.html#palette') }).catch(() => {});
});

/* ---------------- Gmail accounts ---------------- */

async function readGmailSlot(u) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), 8000);
  try {
    const r = await fetch(`https://mail.google.com/mail/u/${u}/feed/atom`, { credentials: 'include', redirect: 'manual', cache: 'no-store', signal: ctrl.signal });
    if (r.type === 'opaqueredirect' || !r.ok) return null;
    const xml = await r.text();
    const email = ((xml.match(/<title>([^<]*)<\/title>/) || [])[1]?.match(EMAIL) || xml.match(EMAIL) || [])[0];
    return email ? { index: u, email } : null;
  } catch {
    return { error: true };
  } finally {
    clearTimeout(t);
  }
}

chrome.runtime.onMessage.addListener((msg, sender, reply) => {
  // Only this extension's own pages may request worker actions. In particular, a
  // content script on a website must not be able to probe Gmail or open extension tabs.
  if (sender.id !== chrome.runtime.id || sender.tab?.url?.startsWith('http')) return false;
  if (msg?.type === 'gmail-slot') {
    readGmailSlot(Number(msg.u) | 0).then(reply);
    return true;
  }
  if (msg?.type === 'lt-open-palette') {
    chrome.tabs.create({ url: chrome.runtime.getURL('newtab.html#palette') }).catch(() => {});
  }
  return false;
});

/* ---------------- start-up ---------------- */

const resync = () => {
  syncTimers().catch(() => {});
  syncFocus().catch(() => {});
  syncAutomations().catch(() => {});
  runAutomations().catch(() => {});
};
chrome.runtime.onStartup.addListener(resync);
chrome.runtime.onInstalled.addListener(resync);
resync();
