export function createProgressStore(projectId, { legacyKey, storage } = {}) {
  const key = `art-puzzle:${projectId}:progress:v1`;

  function read(storageKey) {
    try {
      return JSON.parse((storage ?? globalThis.localStorage).getItem(storageKey));
    } catch {
      return null;
    }
  }

  return {
    read() {
      return read(key) ?? (legacyKey ? read(legacyKey) : null);
    },
    write(progress) {
      try {
        (storage ?? globalThis.localStorage).setItem(key, JSON.stringify(progress));
      } catch { /* 浏览器禁用存储时，仍保留本次游玩中的进度。 */ }
    }
  };
}
