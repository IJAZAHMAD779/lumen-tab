import test from 'node:test';
import assert from 'node:assert/strict';

import { SCHEMA_VERSION, migrateState, normalizeDomain, cleanTimer, cleanSession, cleanFocus, checkBackup, backupSummary } from '../js/data.js';

const state = (extra = {}) => ({
  v: 2,
  settings: { clock24: true },
  activeProfile: 'chill',
  profiles: [{ id: 'chill', name: 'Chill', apps: [{ id: 'a', name: 'GitHub', url: 'https://github.com/' }], widgets: [{ id: 'w', type: 'todo', data: {} }] }],
  ...extra,
});

test('migrateState adds v3 defaults without touching existing settings', () => {
  const st = migrateState(state());
  assert.equal(st.v, SCHEMA_VERSION);
  assert.equal(st.settings.clock24, true);
  assert.equal(st.settings.palette, true);
  assert.equal(st.settings.focusMinutes, 25);
  assert.deepEqual(st.settings.focusSites, []);
  assert.deepEqual(st.automations, []);
});

test('migrateState is idempotent and preserves user rules', () => {
  const st = state({ automations: [{ id: 'r1', kind: 'time', at: '08:30', action: 'night', value: 'on' }] });
  migrateState(st);
  const once = JSON.stringify(st);
  migrateState(st);
  assert.equal(JSON.stringify(st), once);
  assert.equal(st.automations[0].at, '08:30');
});

test('domain sanitizer accepts domains and URLs but rejects unsafe schemes', () => {
  assert.equal(normalizeDomain('WWW.Example.com/path?q=1'), 'example.com');
  assert.equal(normalizeDomain('https://sub.example.com:8443/x'), 'sub.example.com');
  assert.equal(normalizeDomain('javascript://example.com'), '');
  assert.equal(normalizeDomain('not a host'), '');
});

test('cleanTimer / cleanSession / cleanFocus reject malformed input', () => {
  assert.equal(cleanTimer(null), null);
  assert.equal(cleanTimer({ at: -1 }), null);
  assert.equal(cleanTimer({ at: Date.now() + 1000, label: 'Tea' }).label, 'Tea');
  const damagedTimer = { id: 'unsafe id', at: Date.now() + 60000, createdAt: 1, label: 'Tea' };
  assert.match(cleanTimer(damagedTimer).id, /^timer_/);
  assert.equal(cleanTimer(damagedTimer).id, cleanTimer(damagedTimer).id);
  const s = cleanSession({ name: 'Work', tabs: [{ url: 'javascript:alert(1)', title: 'x' }, { url: 'https://example.com', title: 'ok' }] });
  assert.equal(s.tabs.length, 1);
  assert.equal(s.tabs[0].url, 'https://example.com/');
  assert.equal(cleanFocus(null), null);
  assert.deepEqual(cleanFocus({ until: Date.now() + 60000, sites: ['WWW.Example.com'] }).sites, ['example.com']);
});

test('checkBackup accepts a legacy backup and drops unknown domains', () => {
  const raw = {
    betterTab: 1,
    state: state(),
    notes: { list: [{ id: 'n1', title: 'Hi', body: 'There' }] },
    'icon:a': 'data:image/png;base64,AAAA',
    timers: [{ id: 't1', at: Date.now() + 60000, label: 'Tea' }],
    sessions: [{ name: 'S', tabs: [{ url: 'https://example.com' }] }],
    'upd:last': { latest: { download: 'https://evil.example/zip' } },
    evil: 'do not copy',
  };
  const out = checkBackup(raw, (t) => t === 'todo');
  assert.equal(out.state.v, SCHEMA_VERSION);
  assert.equal(out.notes.list.length, 1);
  assert.equal(out['icon:a'], 'data:image/png;base64,AAAA');
  assert.equal(out.timers.length, 1);
  assert.equal(out.sessions.length, 1);
  assert.equal(out['upd:last'], undefined);
  assert.equal(out.evil, undefined);
  assert.match(backupSummary(out), /1 modes · 1 apps · 1 widgets · 1 notes/);
});

test('backup import drops unsafe app URLs and sanitizes note fields', () => {
  const raw = {
    state: state({ profiles: [{
      id: 'chill', name: 'Chill',
      apps: [
        { id: 'safe', name: 'Safe', url: 'https://example.com/path' },
        { id: 'bad-js', name: 'Unsafe', url: 'javascript:alert(1)' },
        { id: 'bad-scheme', name: 'Unsafe', url: 'file:///etc/passwd' },
        { id: 'notes', name: 'Notes', url: 'chrome-extension://old/newtab.html#notes', builtin: 'notes' },
      ],
      widgets: [],
    }] }),
    notes: { current: 'bad selector"]', list: [
      { id: 'bad selector"]', title: { html: '<img onerror=alert(1)>' }, body: 123, at: -1, star: 'yes', ignored: 'x' },
    ] },
  };
  const out = checkBackup(raw);
  assert.deepEqual(out.state.profiles[0].apps.map((a) => a.url), ['https://example.com/path', '']);
  assert.equal(out.state.profiles[0].apps[1].builtin, 'notes');
  assert.equal(out.notes.current, out.notes.list[0].id);
  assert.equal(out.notes.list[0].title, '');
  assert.equal(out.notes.list[0].body, '');
  assert.equal(out.notes.list[0].at > 0, true);
  assert.equal(out.notes.list[0].star, false);
  assert.equal('ignored' in out.notes.list[0], false);
});

test('backup import replaces dangerous mode IDs and keeps active mode aligned', () => {
  const raw = JSON.parse('{"state":{"profiles":[{"id":"__proto__","name":"Work","apps":[],"widgets":[]}],"activeProfile":"__proto__","settingsMode":"__proto__","modeSettings":{"__proto__":{"night":true}}}}');
  const out = checkBackup(raw);
  const id = out.state.profiles[0].id;
  assert.ok(id.startsWith('mode_'));
  assert.equal(id, out.state.activeProfile);
  assert.equal(id, out.state.settingsMode);
  assert.equal(out.state.modeSettings[id].night, true);
});

test('checkBackup rejects broken or hostile files', () => {
  assert.throws(() => checkBackup(null), /not a backup/);
  assert.throws(() => checkBackup({ state: { profiles: [] } }), /no modes/);
  assert.throws(() => checkBackup({ state: { profiles: [{ id: 5 }] } }), /bad mode/);
  assert.throws(() => checkBackup({ state: { profiles: [{ id: 'a', apps: 'no' }] } }), /bad apps/);
  const out = checkBackup({ state: state() }, () => false);
  assert.equal(out.state.profiles[0].widgets.length, 0); // unknown widget types are skipped
});
