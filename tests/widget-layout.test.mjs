import test from 'node:test';
import assert from 'node:assert/strict';

import { fitGridUnit, gridDepth } from '../js/widget-layout.js';

test('widget grid grows deep enough for a selected or saved large widget', () => {
  assert.equal(gridDepth(2, [0, 2, 4]), 4);
  assert.equal(gridDepth(6, [4, 3]), 6);
  assert.equal(gridDepth(0, []), 2);
});

test('grid cell sizing scales a 4x4 widget into a short viewport instead of clipping it', () => {
  const ratio = 2 / 9;
  const viewH = 190;
  const unit = fitGridUnit({
    fullUnit: 82,
    viewW: 1200,
    viewH,
    across: 14,
    down: 4,
    ratioX: ratio,
    ratioY: ratio,
  });
  const widgetHeight = 4 * unit + 3 * unit * ratio;
  assert.ok(unit < 140 / (2 + ratio), 'the old minimum would force this widget past the viewport');
  assert.ok(widgetHeight <= viewH + 1e-9);
});

test('grid cell sizing also respects a narrow viewport', () => {
  const ratio = 2 / 9;
  const viewW = 360;
  const unit = fitGridUnit({
    fullUnit: 82,
    viewW,
    viewH: 800,
    across: 14,
    down: 4,
    ratioX: ratio,
    ratioY: ratio,
  });
  const widgetWidth = 4 * unit + 3 * unit * ratio;
  assert.ok(widgetWidth <= viewW + 1e-9);
});
