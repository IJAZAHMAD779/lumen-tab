// A widget backed by chrome.alarms: timers keep running after the new tab is closed.

import { listTimers, addTimer, removeTimer, formatLeft, onTimersChanged } from './timers.js';

const ICON = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2M9 2h6"/></svg>';
const QUICK = [5, 15, 25, 60];

export const productivityWidgets = {
  timers: {
    name: 'Timers',
    description: 'Persistent timers. They finish even after you close this tab.',
    icon: ICON,
    showName: true,
    size: '2x2',
    sizes: ['2x2', '2x4', '4x2', '4x4'],
    create: () => ({}),

    mount(body, w, api) {
      body.innerHTML = `
        <div class="tw">
          <ul class="tw-list"></ul>
          <p class="tw-empty" hidden>No timers. Add one below.</p>
          <div class="tw-quick"></div>
          <form class="tw-add"><input type="number" min="1" max="1440" value="10" aria-label="Minutes"><span>min</span><button type="submit">Start</button></form>
          <p class="tw-hint">A Chrome notification is shown when a timer ends.</p>
        </div>`;
      const list = body.querySelector('.tw-list');
      const empty = body.querySelector('.tw-empty');
      const quick = body.querySelector('.tw-quick');
      let timers = [], drawSeq = 0;

      quick.replaceChildren(...QUICK.map((m) => {
        const b = document.createElement('button');
        b.type = 'button'; b.textContent = `${m}m`;
        b.addEventListener('click', async () => { await addTimer({ label: `${m} minute timer`, minutes: m }); draw(); });
        return b;
      }));
      body.querySelector('.tw-add').addEventListener('submit', async (e) => {
        e.preventDefault();
        const input = e.currentTarget.querySelector('input');
        const m = Math.min(1440, Math.max(1, +input.value || 10));
        await addTimer({ label: `${m} minute timer`, minutes: m });
        draw();
      });

      function paintTimes() {
        for (const li of list.children) {
          const left = li.querySelector('.tw-left');
          if (left) left.textContent = formatLeft(Number(li.dataset.at));
        }
      }
      async function draw() {
        const seq = ++drawSeq;
        const next = await listTimers();
        if (seq !== drawSeq || !body.isConnected) return;
        timers = next;
        list.replaceChildren(...timers.map((t) => {
          const li = document.createElement('li');
          li.dataset.at = String(t.at);
          const name = document.createElement('span'); name.className = 'tw-name'; name.textContent = t.label;
          const left = document.createElement('span'); left.className = 'tw-left'; left.textContent = formatLeft(t.at);
          const x = document.createElement('button');
          x.type = 'button'; x.className = 'tw-x'; x.textContent = '×'; x.setAttribute('aria-label', 'Remove timer');
          x.addEventListener('click', async () => { await removeTimer(t.id); draw(); });
          li.append(name, left, x);
          return li;
        }));
        empty.hidden = timers.length > 0;
        api.setCount?.(timers.length ? `${timers.length} running` : '');
        paintTimes();
      }

      const tick = setInterval(() => {
        if (!body.isConnected) { clearInterval(tick); return; }
        paintTimes();
      }, 1000);
      onTimersChanged(draw);
      draw();
    },
  },
};
