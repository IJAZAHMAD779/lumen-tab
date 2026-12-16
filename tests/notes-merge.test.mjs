import test from 'node:test';
import assert from 'node:assert/strict';

import { mergeNotes } from '../js/notes-merge.js';

const note = (id, title, body, at = 1) => ({ id, title, body, at });

test('mergeNotes combines a local edit with a remote note addition', () => {
  const base = { list: [note('a', 'First', 'one')], current: 'a' };
  const local = { list: [note('a', 'Edited', 'one', 2)], current: 'a' };
  const remote = { list: [note('b', 'Second', 'two', 3), note('a', 'First', 'one')], current: 'b' };
  const merged = mergeNotes(base, local, remote);
  assert.deepEqual(merged.list, [note('b', 'Second', 'two', 3), note('a', 'Edited', 'one', 2)]);
  assert.equal(merged.current, 'b');
});

test('mergeNotes merges independent fields and prefers local for a same-field conflict', () => {
  const base = { list: [note('a', 'First', 'one')], current: 'a' };
  const local = { list: [note('a', 'Local title', 'one', 2)], current: 'a' };
  const remote = { list: [note('a', 'First', 'Remote body', 3)], current: 'a' };
  assert.deepEqual(mergeNotes(base, local, remote).list, [note('a', 'Local title', 'Remote body', 3)]);

  const conflict = mergeNotes(base, local, { list: [note('a', 'Remote title', 'one', 4)], current: 'a' });
  assert.deepEqual(conflict.list, [note('a', 'Local title', 'one', 4)]);
});

test('mergeNotes preserves explicit local deletions when the other page is unchanged', () => {
  const base = { list: [note('a', 'First', 'one'), note('b', 'Second', 'two', 2)], current: 'a' };
  const local = { list: [note('b', 'Second', 'two', 2)], current: 'b' };
  const remote = { list: [note('a', 'First', 'one'), note('b', 'Second', 'two', 2)], current: 'a' };
  assert.deepEqual(mergeNotes(base, local, remote), { list: [note('b', 'Second', 'two', 2)], current: 'b' });
});
