// One box for everything: dock apps, actions, notes, open tabs, bookmarks and quick capture.
// Opens with Ctrl/Cmd+K, or from the global Alt+Shift+L command (see js/background.js).

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/** Loose fuzzy ranking: exact prefix wins, then word starts, then letters in order. */
export function rank(text, q) {
  const t = String(text || '').toLowerCase(), s = String(q || '').toLowerCase().trim();
  if (!s) return 1;
  if (t === s) return 100;
  if (t.startsWith(s)) return 80 - (t.length - s.length) * 0.1;
  if (t.split(/[\s\-_./]+/).some((w) => w.startsWith(s))) return 65;
  if (t.includes(s)) return 50;
  let i = 0;
  for (const ch of t) if (ch === s[i]) i++;
  return i === s.length ? 25 : 0;
}

const looksLikeUrl = (s) => /^(https?:\/\/|www\.)/i.test(s) || (/^[^\s]+\.[a-z]{2,}(\/\S*)?$/i.test(s) && !/\s/.test(s));

export function initCommandPalette(ctx) {
  const el = document.createElement('div');
  el.className = 'cmdk';
  el.hidden = true;
  el.innerHTML = `
    <div class="cmdk-scrim"></div>
    <div class="cmdk-box" role="dialog" aria-modal="true" aria-label="Command palette">
      <div class="cmdk-top">
        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="M16.5 16.5L21 21"/></svg>
        <input type="text" class="cmdk-input" placeholder="Search apps, notes, tabs — or just type to capture" autocomplete="off" spellcheck="false" aria-label="Command palette" aria-controls="cmdk-list">
        <kbd>esc</kbd>
      </div>
      <div class="cmdk-list" id="cmdk-list" role="listbox" aria-label="Results"></div>
      <div class="cmdk-foot"><span>↑↓ navigate</span><span>↵ open</span><span>Esc close</span><span>Ctrl/⌘ K</span></div>
    </div>`;
  document.body.append(el);
  const input = el.querySelector('.cmdk-input');
  const listEl = el.querySelector('.cmdk-list');
  const box = el.querySelector('.cmdk-box');
  let items = [], sel = 0, seq = 0, returnFocus = null;

  function close() {
    el.hidden = true;
    delete document.body.dataset.palette;
    input.value = '';
    if (returnFocus?.isConnected) returnFocus.focus();
    returnFocus = null;
  }
  function open(prefill = '') {
    if (ctx.enabled && !ctx.enabled()) return;
    if (el.hidden) returnFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    el.hidden = false;
    document.body.dataset.palette = 'open';
    input.value = prefill;
    input.focus();
    input.select();
    search();
  }

  function add(group, label, sub, kind, run, base = 0) {
    items.push({ group, label, sub, kind, run, score: base });
  }

  async function search() {
    const my = ++seq;
    const q = input.value.trim();
    items = [];
    const apps = ctx.getApps?.() || [];
    for (const a of apps) {
      const sc = rank(a.name, q) || rank(a.url, q) * 0.5;
      if (sc > 0) add('Apps', a.name, a.url, 'app', () => ctx.openApp(a), sc + 10);
    }
    for (const a of ctx.actions?.() || []) {
      const sc = rank(`${a.label} ${a.hint || ''}`, q);
      if (sc > 0) add('Actions', a.label, a.hint || '', 'action', a.run, sc + 8);
    }
    const notes = await (ctx.getNotes?.() || []);
    if (my !== seq) return;
    for (const n of notes) {
      const sc = rank(`${n.title} ${n.body}`, q);
      if (sc > 0) add('Notes', n.title || 'Untitled note', (n.body || '').slice(0, 70), 'note', () => ctx.openNote(n.id), sc);
    }
    if (await (ctx.browserAllowed?.() || false)) {
      const [tabs, marks] = await Promise.all([ctx.getTabs?.() || [], ctx.getBookmarks?.() || []]);
      if (my !== seq) return;
      for (const t of tabs) {
        const sc = rank(`${t.title} ${t.url}`, q);
        if (sc > 0) add('Open tabs', t.title || t.url, t.url, 'tab', () => ctx.activateTab(t), sc - 2);
      }
      for (const b of marks) {
        const sc = rank(`${b.title} ${b.url}`, q);
        if (sc > 0) add('Bookmarks', b.title || b.url, b.url, 'bookmark', () => ctx.openUrl(b.url), sc - 4);
      }
    }
    if (my !== seq) return;
    if (q) {
      if (looksLikeUrl(q)) add('Quick capture', `Add ${q} to the dock`, 'New app in this mode', 'capture', () => ctx.addApp(q, q));
      add('Quick capture', `Save “${q.slice(0, 60)}” as a note`, 'Goes straight to Notes', 'capture', () => ctx.addNote(q));
      add('Quick capture', `Search the web for “${q.slice(0, 50)}”`, 'Opens in a new tab', 'capture', () => ctx.searchWeb(q));
    }
    items.sort((a, b) => b.score - a.score);
    if (!q) items = items.slice(0, 24);
    sel = 0;
    paint();
  }

  function paint() {
    let last = '';
    listEl.replaceChildren(...items.slice(0, 40).map((it, i) => {
      const nodes = [];
      if (it.group !== last) {
        const h = document.createElement('div'); h.className = 'cmdk-group'; h.textContent = it.group; last = it.group; nodes.push(h);
      }
      const row = document.createElement('button');
      row.type = 'button'; row.className = 'cmdk-row' + (i === sel ? ' on' : ''); row.setAttribute('role', 'option');
      row.setAttribute('aria-selected', String(i === sel));
      row.id = `cmdk-option-${i}`;
      row.innerHTML = '<span class="cmdk-text"><b></b><small></small></span><span class="cmdk-kind">' + esc(it.kind) + '</span>';
      row.querySelector('b').textContent = it.label;
      row.querySelector('small').textContent = it.sub;
      row.addEventListener('click', () => run(i));
      row.addEventListener('mousemove', () => { if (sel !== i) { sel = i; paint(); } });
      nodes.push(row);
      return nodes;
    }).flat());
    input.setAttribute('aria-activedescendant', items[sel] ? `cmdk-option-${sel}` : '');
    listEl.querySelector('.cmdk-row.on')?.scrollIntoView({ block: 'nearest' });
  }

  function run(i) {
    const it = items[i];
    if (!it) return;
    close();
    try { Promise.resolve(it.run?.()).catch(() => {}); } catch { /* an action must never break the new tab */ }
  }

  box.addEventListener('keydown', (e) => {
    if (e.key !== 'Tab') return;
    const focusables = [input, ...listEl.querySelectorAll('button')];
    const first = focusables[0], last = focusables[focusables.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  });
  input.addEventListener('input', search);
  input.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown' || (e.key === 'n' && e.ctrlKey)) { e.preventDefault(); sel = Math.min(items.length - 1, sel + 1); paint(); }
    else if (e.key === 'ArrowUp' || (e.key === 'p' && e.ctrlKey)) { e.preventDefault(); sel = Math.max(0, sel - 1); paint(); }
    else if (e.key === 'Enter') { e.preventDefault(); run(sel); }
    else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); }
  });
  el.querySelector('.cmdk-scrim').addEventListener('click', close);
  document.addEventListener('keydown', (e) => {
    if (!(e.ctrlKey || e.metaKey) || e.key.toLowerCase() !== 'k' || (ctx.enabled && !ctx.enabled())) return;
    e.preventDefault();
    el.hidden ? open() : close();
  });

  return { open, close, isOpen: () => !el.hidden };
}
