import test from 'node:test';
import assert from 'node:assert/strict';

import { cloneValue } from '../js/state-merge.js';
import { findWidgetById, occupiedWidgetCells, updateWidgetById } from '../js/widget-state.js';

const dimensions = { '2x2': [2, 2], '4x2': [4, 2] };
const cellsOf = (widget) => dimensions[widget.size];

test('drag occupancy and commits use the current widget after state objects are cloned', () => {
  const renderedWidget = { id: 'moving', gx: 0, gy: 0, size: '2x2' };
  const currentList = cloneValue([
    renderedWidget,
    { id: 'other', gx: 4, gy: 0, size: '2x2' },
  ]);
  const currentWidget = findWidgetById(currentList, renderedWidget.id);
  assert.notStrictEqual(currentWidget, renderedWidget);

  const taken = occupiedWidgetCells(currentList, cellsOf, renderedWidget.id);
  assert.equal(taken.has('0,0'), false, 'the dragged widget must vacate its old cells');
  assert.equal(taken.has('4,0'), true, 'other widgets must remain obstacles');

  assert.equal(updateWidgetById(currentList, renderedWidget.id, { gx: 2, gy: 0 }), true);
  assert.deepEqual(currentWidget, { id: 'moving', gx: 2, gy: 0, size: '2x2' });
  assert.deepEqual(renderedWidget, { id: 'moving', gx: 0, gy: 0, size: '2x2' }, 'the stale render object is untouched');
});

test('position updates fail cleanly when a widget was removed during a drag', () => {
  assert.equal(updateWidgetById([], 'gone', { gx: 2, gy: 0 }), false);
});
