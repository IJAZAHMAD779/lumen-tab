// Three-way merge for JSON state shared by multiple new-tab pages and the worker.
// Keyed arrays merge per item; unkeyed arrays are atomic and local changes win conflicts.
const MISSING = Symbol('missing');
const defineValue = (target, key, value) => Object.defineProperty(target, key, {
  value, enumerable: true, writable: true, configurable: true,
});

const isRecord = (value) => value !== null && typeof value === 'object' && !Array.isArray(value)
  && (Object.getPrototypeOf(value) === Object.prototype || Object.getPrototypeOf(value) === null);

export function cloneValue(value) {
  if (Array.isArray(value)) return value.map(cloneValue);
  if (isRecord(value)) {
    const copy = {};
    for (const [key, item] of Object.entries(value)) defineValue(copy, key, cloneValue(item));
    return copy;
  }
  return value;
}

export function equalValue(a, b) {
  if (a === b) return true;
  if (Array.isArray(a) || Array.isArray(b)) {
    return Array.isArray(a) && Array.isArray(b) && a.length === b.length && a.every((item, i) => equalValue(item, b[i]));
  }
  if (isRecord(a) || isRecord(b)) {
    if (!isRecord(a) || !isRecord(b)) return false;
    const ak = Object.keys(a), bk = Object.keys(b);
    return ak.length === bk.length && ak.every((key) => Object.hasOwn(b, key) && equalValue(a[key], b[key]));
  }
  return false;
}

// Keep references held by mounted UI when a merge produces no semantic change.
export function keepReferenceIfEqual(current, candidate) {
  return equalValue(current, candidate) ? current : candidate;
}

function keyedArray(value) {
  if (!Array.isArray(value)) return null;
  const map = new Map();
  for (const item of value) {
    if (!isRecord(item) || typeof item.id !== 'string' || map.has(item.id)) return null;
    map.set(item.id, item);
  }
  return map;
}

function mergeArray(base, local, remote) {
  const b = keyedArray(base === MISSING ? [] : base);
  const l = keyedArray(local), r = keyedArray(remote);
  if (!b || !l || !r) return null;
  const bIds = base === MISSING ? [] : [...b.keys()];
  const lIds = [...l.keys()], rIds = [...r.keys()];
  const ids = new Set([...bIds, ...lIds, ...rIds]);
  const merged = new Map();
  for (const id of ids) {
    const item = mergeValue(b.has(id) ? b.get(id) : MISSING, l.has(id) ? l.get(id) : MISSING, r.has(id) ? r.get(id) : MISSING);
    if (item !== MISSING) merged.set(id, item);
  }
  const localOrderChanged = !equalValue(lIds, bIds), remoteOrderChanged = !equalValue(rIds, bIds);
  const order = !localOrderChanged ? rIds : !remoteOrderChanged ? lIds : lIds;
  const result = [], seen = new Set();
  for (const id of [...order, ...rIds, ...lIds, ...bIds]) {
    if (merged.has(id) && !seen.has(id)) { result.push(merged.get(id)); seen.add(id); }
  }
  return result;
}

function mergeValue(base, local, remote) {
  const localChanged = local === MISSING ? base !== MISSING : base === MISSING || !equalValue(local, base);
  const remoteChanged = remote === MISSING ? base !== MISSING : base === MISSING || !equalValue(remote, base);
  if (!localChanged) return remote === MISSING ? MISSING : cloneValue(remote);
  if (!remoteChanged) return local === MISSING ? MISSING : cloneValue(local);

  if ((base === MISSING || Array.isArray(base)) && Array.isArray(local) && Array.isArray(remote)) {
    const array = mergeArray(base, local, remote);
    if (array) return array;
  }

  // A concurrently added object can still be combined by its independent fields.
  if ((base === MISSING || isRecord(base)) && isRecord(local) && isRecord(remote)) {
    const out = {};
    const keys = new Set([
      ...(base === MISSING ? [] : Object.keys(base)),
      ...Object.keys(local),
      ...Object.keys(remote),
    ]);
    for (const key of keys) {
      const value = mergeValue(
        base !== MISSING && Object.hasOwn(base, key) ? base[key] : MISSING,
        Object.hasOwn(local, key) ? local[key] : MISSING,
        Object.hasOwn(remote, key) ? remote[key] : MISSING,
      );
      if (value !== MISSING) defineValue(out, key, value);
    }
    return out;
  }

  // If both sides changed the same value, prefer the local page's explicit edit.
  return local === MISSING ? MISSING : cloneValue(local);
}

/** Merge local edits since `base` onto the latest stored `remote` JSON value. */
export function mergeChanged(base, local, remote) {
  const merged = mergeValue(base, local, remote);
  return merged === MISSING ? undefined : merged;
}
