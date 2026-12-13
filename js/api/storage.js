// Persistence used by the mock API. Falls back to memory when localStorage is unavailable
// (private mode, sandboxed iframes). The real backend replaces this module entirely.

const memory = new Map();

export class StorageFullError extends Error {
  constructor() { super('Local storage is full'); this.name = 'StorageFullError'; }
}

export const storage = {
  get(key) {
    try {
      const raw = localStorage.getItem(key);
      if (raw != null) return JSON.parse(raw);
    } catch { /* fall through to memory */ }
    return memory.has(key) ? JSON.parse(memory.get(key)) : null;
  },
  set(key, value) {
    const raw = JSON.stringify(value);
    memory.set(key, raw);
    try {
      localStorage.setItem(key, raw);
    } catch (e) {
      if (e && (e.name === 'QuotaExceededError' || e.code === 22)) throw new StorageFullError();
      // localStorage blocked: memory copy is enough for this session
    }
  },
  remove(key) {
    memory.delete(key);
    try { localStorage.removeItem(key); } catch { /* ignore */ }
  },
};
