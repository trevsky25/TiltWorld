// Tiny namespaced localStorage wrapper. All Tilt World keys share the same
// prefix so we can survive on shared origins without stomping other apps.
const NS = 'tilt-world:';

export const Storage = {
  getJSON<T>(key: string, fallback: T): T {
    try {
      const raw = localStorage.getItem(NS + key);
      if (!raw) return fallback;
      return JSON.parse(raw) as T;
    } catch {
      return fallback;
    }
  },
  setJSON<T>(key: string, value: T): void {
    try {
      localStorage.setItem(NS + key, JSON.stringify(value));
    } catch {
      // Quota or sandbox issues — silently swallow; settings reset next session.
    }
  },
  remove(key: string): void {
    try { localStorage.removeItem(NS + key); } catch { /* noop */ }
  },
};
