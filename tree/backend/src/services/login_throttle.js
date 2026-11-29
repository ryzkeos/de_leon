const WINDOW_MS = 10 * 60 * 1000;
const MAX_FAILURES = 5;
const failures = new Map();

function recent(key) {
  const now = Date.now();
  const list = (failures.get(key) || []).filter((time) => now - time < WINDOW_MS);
  failures.set(key, list);
  return list;
}

export const is_blocked = (key) => recent(key).length >= MAX_FAILURES;
export const record_failure = (key) => recent(key).push(Date.now());
export const clear_failures = (key) => failures.delete(key);
