// Merge note lists from multiple new-tab pages by stable note ID.
import { cloneValue, equalValue, mergeChanged } from './state-merge.js';

export function mergeNotes(base, local, remote) {
  const byId = (value) => new Map(value.list.filter((n) => typeof n.id === 'string').map((n) => [n.id, n]));
  const b = byId(base), l = byId(local), r = byId(remote);
  const ids = new Set([...b.keys(), ...l.keys(), ...r.keys()]);
  const list = [];
  for (const id of ids) {
    const before = b.get(id), here = l.get(id), there = r.get(id);
    const localChanged = !equalValue(here, before);
    const remoteChanged = !equalValue(there, before);
    let n;
    if (!localChanged) n = there;
    else if (!remoteChanged) n = here;
    else if (!here) n = null;
    else if (!there) n = here;
    else {
      n = mergeChanged(before || {}, here, there);
      n.at = Math.max(Number(here.at) || 0, Number(there.at) || 0);
    }
    if (n) list.push(cloneValue(n));
  }
  list.sort((a, b) => (Number(b.at) || 0) - (Number(a.at) || 0));
  return {
    list,
    current: mergeChanged(base.current, local.current, remote.current) ?? null,
  };
}
