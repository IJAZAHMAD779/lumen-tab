// Browser widgets: open tabs / recently closed / bookmarks + saved sessions, and
// a small clipboard snippets list. All data stays on this computer.

import * as B from './browser-api.js';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const icon = (cls, path) => `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" class="${cls}">${path}</svg>`;
const TABS_ICON = icon('', '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 9h18M8 6.5h5"/>');
const uid = () => Math.random().toString(36).slice(2, 10);

const openUrl = (url) => {
  if (typeof chrome !== 'undefined' && chrome.tabs?.create) chrome.tabs.create({ url }).catch(() => {});
  else window.open(url, '_blank', 'noopener');
};

export const browserWidgets = {
  /* ---------- open tabs, recently closed, bookmarks ---------- */
  browser: {
    name: 'Browser',
    description: 'Open tabs, recently closed, bookmarks and saved sessions.',
    icon: TABS_ICON,
    showName: true,
    size: '4x2',
    sizes: ['2x2', '4x2', '4x4'],
    create: () => ({ view: 'tabs' }),

    mount(body, w, api) {
      const d = w.data;
      if (!['tabs', 'recent', 'bookmarks'].includes(d.view)) d.view = 'tabs';
      body.innerHTML = `
        <div class="bw">
          <div class="bw-views" role="tablist" aria-label="Browser view">
            <button type="button" role="tab" data-v="tabs">Tabs</button>
            <button type="button" role="tab" data-v="recent">Recent</button>
            <button type="button" role="tab" data-v="bookmarks">Saved</button>
            <button type="button" class="bw-reload" aria-label="Refresh" title="Refresh">↻</button>
          </div>
          <input class="bw-filter" type="search" placeholder="Filter…" aria-label="Filter">
          <div class="bw-list"></div>
          <div class="bw-empty" hidden></div>
          <div class="bw-gate" hidden>
            <p>Let Lumen Tab see your open tabs, recently closed tabs and bookmarks. This stays on your computer.</p>
            <button type="button" class="btn sm ghost">Allow browser access</button>
          </div>
          <div class="bw-foot">
            <button type="button" class="bw-dupes" hidden>Close duplicates</button>
            <input class="bw-name" type="text" maxlength="60" placeholder="Session name" aria-label="Session name">
            <button type="button" class="bw-save">Save tabs</button>
          </div>
          <div class="bw-sessions" hidden>
            <select class="bw-sel" aria-label="Saved sessions"></select>
            <button type="button" class="bw-restore">Open</button>
            <button type="button" class="bw-delete" aria-label="Delete session">×</button>
          </div>
        </div>`;
      const $ = (s) => body.querySelector(s);
      const list = $('.bw-list'), gate = $('.bw-gate'), empty = $('.bw-empty');
      const filter = $('.bw-filter');
      let rows = [], allowed = false, drawSeq = 0, sessionsSeq = 0;

      const views = [...body.querySelectorAll('.bw-views [data-v]')];
      const paintViews = () => views.forEach((b) => {
        const on = b.dataset.v === d.view;
        b.setAttribute('aria-selected', String(on));
        b.classList.toggle('on', on);
      });

      async function draw() {
        const seq = ++drawSeq, view = d.view;
        allowed = await B.browserAllowed();
        if (seq !== drawSeq || !body.isConnected) return;
        gate.hidden = allowed;
        const chromeUi = [filter, ...views, $('.bw-reload'), $('.bw-save'), $('.bw-dupes'), $('.bw-name')];
        chromeUi.forEach((el) => { el.disabled = !allowed; });
        if (!allowed) {
          list.replaceChildren();
          empty.hidden = true;
          $('.bw-sessions').hidden = true;
          api.setCount?.('');
          return;
        }
        const q = filter.value.trim().toLowerCase();
        let items = [];
        if (view === 'tabs') items = await B.getTabs();
        else if (view === 'recent') items = await B.getRecentlyClosed();
        else items = await B.getBookmarks(q);
        if (seq !== drawSeq || view !== d.view) return;
        rows = items.filter((t) => !q || view === 'bookmarks' || `${t.title} ${t.url}`.toLowerCase().includes(q)).slice(0, 40);
        $('.bw-dupes').hidden = view !== 'tabs' || rows.length < 2;
        $('.bw-save').hidden = view !== 'tabs';
        $('.bw-name').hidden = view !== 'tabs';
        list.replaceChildren(...rows.map((t, i) => {
          const row = document.createElement('button');
          row.type = 'button'; row.className = 'bw-row';
          row.innerHTML = `<span class="bw-badge"></span><span class="bw-title"></span><span class="bw-go">↗</span>`;
          row.querySelector('.bw-badge').textContent = (t.title || '?').trim().charAt(0).toUpperCase();
          row.querySelector('.bw-title').textContent = t.title || t.url;
          row.title = t.url;
          row.addEventListener('click', () => {
            if (view === 'tabs' && t.id != null) B.activateTab(t.id, t.windowId);
            else if (view === 'recent' && t.sessionId && typeof chrome !== 'undefined') chrome.sessions?.restore(t.sessionId).catch(() => {});
            else openUrl(t.url);
          });
          return row;
        }));
        empty.hidden = rows.length > 0;
        empty.textContent = view === 'tabs' ? 'No open tabs match.' : view === 'recent' ? 'Nothing recently closed.' : 'No bookmarks found.';
        api.setCount?.(view === 'tabs' ? `${rows.length} tabs` : '');
      }

      gate.querySelector('button').addEventListener('click', async () => {
        await B.requestBrowserAccess();
        await draw();
        await paintSessions();
      });
      views.forEach((b) => b.addEventListener('click', () => { d.view = b.dataset.v; api.save(); paintViews(); draw(); }));
      $('.bw-reload').addEventListener('click', draw);
      filter.addEventListener('input', draw);
      $('.bw-dupes').addEventListener('click', async () => { await B.closeDuplicates(await B.getTabs()); draw(); });
      $('.bw-save').addEventListener('click', async () => {
        const name = $('.bw-name').value.trim() || `Session ${new Date().toLocaleDateString()}`;
        await B.saveSession(name);
        $('.bw-name').value = '';
        paintSessions();
      });
      $('.bw-restore').addEventListener('click', async () => { await B.restoreSession($('.bw-sel').value); });
      $('.bw-delete').addEventListener('click', async () => { await B.deleteSession($('.bw-sel').value); paintSessions(); });

      async function paintSessions() {
        const seq = ++sessionsSeq;
        const all = await B.listSessions();
        if (seq !== sessionsSeq || !body.isConnected) return;
        const box = $('.bw-sessions');
        box.hidden = !all.length || !allowed;
        $('.bw-sel').replaceChildren(...all.map((s) => {
          const o = document.createElement('option');
          o.value = s.id; o.textContent = `${s.name} · ${s.tabs.length} tabs`;
          return o;
        }));
      }

      paintViews();
      draw().then(paintSessions);
      document.addEventListener('visibilitychange', () => { if (!document.hidden && body.isConnected) draw(); });
    },

    settings: (w) => [{
      label: 'Show', choice: [['tabs', 'Open tabs'], ['recent', 'Recently closed'], ['bookmarks', 'Bookmarks']],
      get: () => w.data.view || 'tabs', set: (v) => { w.data.view = v; },
    }],
  },

  /* ---------- clipboard snippets ---------- */
  snippets: {
    name: 'Snippets',
    description: 'Text you keep handy. Click to copy — nothing is read from your clipboard.',
    icon: icon('', '<rect x="5" y="4" width="14" height="16" rx="2"/><path d="M9 4.5V3h6v1.5M9 10h6M9 14h4"/>'),
    showName: true,
    size: '2x2',
    sizes: ['2x2', '2x4', '4x2', '4x4'],
    create: () => ({ items: [] }),

    mount(body, w, api) {
      const d = w.data;
      d.items = (Array.isArray(d.items) ? d.items : [])
        .filter((x) => x && typeof x.text === 'string')
        .slice(0, 20)
        .map((x) => ({ id: typeof x.id === 'string' ? x.id : uid(), text: x.text.slice(0, 300) }));
      body.innerHTML = `
        <div class="sn">
          <ul class="sn-list"></ul>
          <form class="sn-add"><input type="text" maxlength="300" placeholder="New snippet…" aria-label="New snippet"><button type="submit" aria-label="Add snippet">+</button></form>
          <p class="sn-empty" hidden>Nothing saved yet.</p>
        </div>`;
      const list = body.querySelector('.sn-list');
      const form = body.querySelector('.sn-add');
      const empty = body.querySelector('.sn-empty');
      function draw() {
        list.replaceChildren(...d.items.slice(0, 20).map((it) => {
          const li = document.createElement('li');
          const b = document.createElement('button');
          b.type = 'button'; b.className = 'sn-copy'; b.textContent = it.text;
          b.title = 'Copy to clipboard';
          b.addEventListener('click', async () => {
            try { await navigator.clipboard.writeText(it.text); } catch { /* clipboard blocked */ }
            b.classList.add('copied');
            setTimeout(() => b.classList.remove('copied'), 900);
          });
          const x = document.createElement('button');
          x.type = 'button'; x.className = 'sn-x'; x.textContent = '×'; x.setAttribute('aria-label', 'Delete snippet');
          x.addEventListener('click', () => { d.items = d.items.filter((v) => v !== it); api.save(); draw(); });
          li.append(b, x);
          return li;
        }));
        empty.hidden = d.items.length > 0;
        api.setCount?.(d.items.length ? `${d.items.length} saved` : '');
      }
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        const v = form.querySelector('input').value.trim();
        if (!v) return;
        d.items.unshift({ id: uid(), text: v });
        form.querySelector('input').value = '';
        api.save(); draw();
      });
      draw();
    },
  },
};
