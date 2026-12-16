// Cross-context mutexes for Chrome extension pages and the service worker.
// Web Locks are available in the minimum supported Chrome version (108).
export function withLock(name, run) {
  const locks = typeof navigator !== 'undefined' ? navigator.locks : null;
  return locks?.request
    ? locks.request(name, { mode: 'exclusive' }, run)
    : run();
}

export function withLocks(names, run) {
  return [...names].reverse().reduce((next, name) => () => withLock(name, next), run)();
}
