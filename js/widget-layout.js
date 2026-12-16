// Keep widget geometry bounded by the visible widget area, including saved sizes
// that no longer fit after the browser window changes.
export function gridDepth(measuredRows, requiredRows = []) {
  return Math.max(2, Number(measuredRows) || 0, ...requiredRows.map((rows) => Number(rows) || 0));
}

export function fitGridUnit({ fullUnit, viewW, viewH, across, down, ratioX, ratioY }) {
  const widthUnit = viewW / (across + (across - 1) * ratioX);
  const heightUnit = viewH / (down + (down - 1) * ratioY);
  const fit = Math.min(fullUnit, widthUnit, heightUnit);
  return Number.isFinite(fit) ? Math.max(1, fit) : 1;
}
