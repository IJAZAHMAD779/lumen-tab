import test from 'node:test';
import assert from 'node:assert/strict';

import { mergeChanged } from '../js/state-merge.js';

test('mergeChanged preserves remote-only updates', () => {
  const base = { settings: { night: false, clock24: false }, profiles: [] };
  const local = { settings: { night: true, clock24: false }, profiles: [] };
  const remote = { settings: { night: false, clock24: true }, profiles: [] };
  assert.deepEqual(mergeChanged(base, local, remote), {
    settings: { night: true, clock24: true }, profiles: [],
  });
});

test('mergeChanged combines independent nested keys and prefers local on conflicts', () => {
  const base = { settings: { night: false, focusMinutes: 25 } };
  const local = { settings: { night: true, focusMinutes: 25 } };
  const remote = { settings: { night: false, focusMinutes: 30 } };
  assert.deepEqual(mergeChanged(base, local, remote), { settings: { night: true, focusMinutes: 30 } });

  const conflict = mergeChanged(base, local, { settings: { night: false, focusMinutes: 40 } });
  assert.deepEqual(conflict, { settings: { night: true, focusMinutes: 40 } });
});

test('mergeChanged merges edits to the same profile without losing independent fields', () => {
  const base = { profiles: [{ id: 'work', wallpaper: 'builtin', apps: [{ id: 'a', name: 'Mail' }] }] };
  const local = { profiles: [{ id: 'work', wallpaper: 'builtin', apps: [{ id: 'a', name: 'Mail' }, { id: 'b', name: 'Docs' }] }] };
  const remote = { profiles: [{ id: 'work', wallpaper: 'dusk', apps: [{ id: 'a', name: 'Mail' }] }] };
  assert.deepEqual(mergeChanged(base, local, remote), {
    profiles: [{ id: 'work', wallpaper: 'dusk', apps: [{ id: 'a', name: 'Mail' }, { id: 'b', name: 'Docs' }] }],
  });
});

test('mergeChanged retains special object keys as data', () => {
  const base = JSON.parse('{"__proto__":{"kept":true},"settings":{"night":false}}');
  const local = JSON.parse('{"__proto__":{"kept":true},"settings":{"night":true}}');
  const merged = mergeChanged(base, local, base);
  assert.equal(Object.getPrototypeOf(merged), Object.prototype);
  assert.equal(Object.hasOwn(merged, '__proto__'), true);
  assert.deepEqual(merged.__proto__, { kept: true });
});

test('mergeChanged carries additions from both sides and keeps explicit local deletions', () => {
  const base = { settings: {}, rules: [{ id: 'old', enabled: true }] };
  const local = { settings: { night: true }, rules: [] };
  const remote = { settings: { palette: false }, rules: [{ id: 'old', enabled: false }] };
  assert.deepEqual(mergeChanged(base, local, remote), {
    settings: { night: true, palette: false }, rules: [],
  });
});
