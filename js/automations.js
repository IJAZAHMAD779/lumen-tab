// Automation rule editor: "on weekdays at 09:00 → Work", "at sunset → night mode on".
// The Manifest V3 worker evaluates rules with chrome.alarms, even while no new tab is open.

import { cleanRule, describeRule } from './rules.js';

const DAYS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
const uid = () => Math.random().toString(36).slice(2, 10);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export const ACTION_LABELS = [
  ['mode', 'Switch mode'], ['night', 'Night mode'], ['widgets', 'Widgets'], ['focus', 'Start focus'],
];

function valuesFor(action, modes) {
  if (action === 'mode') return modes.map((m) => [m.id, m.name]);
  if (action === 'night' || action === 'widgets') return [['on', 'On'], ['off', 'Off']];
  return [['start', 'Start']];
}

/** Settings → Automations: the rule list and an inline editor. */
export function mountAutomations(el, ctx) {
  el.innerHTML = `<div class="auto">
      <div class="auto-list"></div>
      <button type="button" class="auto-add btn sm ghost">+ Add rule</button>
      <p class="auto-hint">Rules run while Chrome is open, even if no new tab is open. Solar rules use the location from the Weather widget.</p>
    </div>`;
  el.querySelector('.auto-add').addEventListener('click', () => {
    const st = ctx.getState();
    st.automations = st.automations || [];
    st.automations.push(cleanRule({ id: uid(), kind: 'time', at: '09:00', action: 'mode', value: 'work', enabled: true }));
    ctx.save();
    draw();
  });

  function draw() {
    const st = ctx.getState();
    const modes = ctx.getModes?.() || [];
    const box = el.querySelector('.auto-list');
    const rules = st.automations = (st.automations || []).map(cleanRule).filter(Boolean);
    box.replaceChildren(...rules.map((r, i) => {
      const row = document.createElement('div');
      row.className = 'auto-row' + (r.enabled ? '' : ' off');
      const valOptions = valuesFor(r.action, modes).map(([v, l]) => `<option value="${esc(v)}"${v === r.value ? ' selected' : ''}>${esc(l)}</option>`).join('');
      row.innerHTML = `
        <label class="auto-on" title="Enabled"><input type="checkbox" ${r.enabled ? 'checked' : ''} aria-label="Enable rule"></label>
        <select class="auto-kind" aria-label="When">
          <option value="time"${r.kind === 'time' ? ' selected' : ''}>At</option>
          <option value="sunset"${r.kind === 'sunset' ? ' selected' : ''}>At sunset</option>
          <option value="sunrise"${r.kind === 'sunrise' ? ' selected' : ''}>At sunrise</option>
        </select>
        <input type="time" class="auto-at" value="${esc(r.at)}" aria-label="Time" ${r.kind === 'time' ? '' : 'hidden'}>
        <div class="auto-days" role="group" aria-label="Days">${DAYS.map((d, n) => `<button type="button" data-d="${n}" class="${r.days.includes(n) ? 'on' : ''}" title="${['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][n]}">${d}</button>`).join('')}</div>
        <select class="auto-action" aria-label="Action">${ACTION_LABELS.map(([v, l]) => `<option value="${v}"${v === r.action ? ' selected' : ''}>${l}</option>`).join('')}</select>
        <select class="auto-value" aria-label="Value">${valOptions}</select>
        <button type="button" class="auto-run" title="Run now">▶</button>
        <button type="button" class="auto-x" title="Delete rule" aria-label="Delete rule">×</button>
        <div class="auto-desc"></div>`;
      row.querySelector('.auto-desc').textContent = describeRule(r, (id) => modes.find((m) => m.id === id)?.name || id);
      const commit = () => { Object.assign(r, cleanRule(r)); row.querySelector('.auto-desc').textContent = describeRule(r, (id) => modes.find((m) => m.id === id)?.name || id); ctx.save(); };
      row.querySelector('.auto-on input').addEventListener('change', (e) => { r.enabled = e.target.checked; row.classList.toggle('off', !r.enabled); ctx.save(); });
      row.querySelector('.auto-kind').addEventListener('change', (e) => { r.kind = e.target.value; row.querySelector('.auto-at').hidden = r.kind !== 'time'; commit(); });
      row.querySelector('.auto-at').addEventListener('change', (e) => { r.at = e.target.value; commit(); });
      row.querySelectorAll('.auto-days button').forEach((b) => b.addEventListener('click', () => {
        const d = +b.dataset.d;
        r.days = r.days.includes(d) ? r.days.filter((x) => x !== d) : [...r.days, d].sort();
        b.classList.toggle('on', r.days.includes(d));
        commit();
      }));
      row.querySelector('.auto-action').addEventListener('change', (e) => {
        r.action = e.target.value;
        r.value = valuesFor(r.action, modes)[0][0];
        row.querySelector('.auto-value').innerHTML = valuesFor(r.action, modes).map(([v, l]) => `<option value="${esc(v)}">${esc(l)}</option>`).join('');
        commit();
      });
      row.querySelector('.auto-value').addEventListener('change', (e) => { r.value = e.target.value; commit(); });
      row.querySelector('.auto-run').addEventListener('click', () => { try { ctx.apply(r.action, r.value); } catch { /* noop */ } });
      row.querySelector('.auto-x').addEventListener('click', () => { st.automations.splice(i, 1); ctx.save(); draw(); });
      return row;
    }));
    box.hidden = !rules.length;
  }

  draw();
  return { refresh: draw };
}
