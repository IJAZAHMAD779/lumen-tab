// Resolve layout work against the current profile list, not an object captured by an older render.
export function findWidgetById(list, id) {
  return list.find((widget) => widget?.id === id) || null;
}

// Return occupied grid cells, excluding a widget by stable ID rather than object identity.
export function occupiedWidgetCells(list, cellsOf, exceptId = null) {
  const cells = new Set();
  for (const widget of list) {
    if (widget?.id === exceptId || widget?.gx == null) continue;
    const [across, down] = cellsOf(widget);
    for (let x = 0; x < across; x++) {
      for (let y = 0; y < down; y++) cells.add(`${widget.gx + x},${widget.gy + y}`);
    }
  }
  return cells;
}

// Apply a drag result to the current record. The record may have been cloned since render.
export function updateWidgetById(list, id, changes) {
  const widget = findWidgetById(list, id);
  if (!widget) return false;
  Object.assign(widget, changes);
  return true;
}
