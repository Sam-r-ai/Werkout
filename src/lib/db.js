const DB_NAME = 'clipstack';
const DB_VERSION = 1;

let dbPromise = null;

function getDB() {
  if (!dbPromise) {
    dbPromise = new Promise((resolve, reject) => {
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains('clips')) db.createObjectStore('clips', { keyPath: 'id' });
        if (!db.objectStoreNames.contains('templates')) db.createObjectStore('templates', { keyPath: 'id' });
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }
  return dbPromise;
}

function op(store, mode, fn) {
  return getDB().then(
    (db) =>
      new Promise((resolve, reject) => {
        const tx = db.transaction(store, mode);
        const req = fn(tx.objectStore(store));
        tx.oncomplete = () => resolve(req ? req.result : undefined);
        tx.onerror = () => reject(tx.error);
        tx.onabort = () => reject(tx.error);
      })
  );
}

/** clip record: { id, name, dur, blob, createdAt } */
export const putClip = (clip) => op('clips', 'readwrite', (s) => s.put(clip));
export const deleteClip = (id) => op('clips', 'readwrite', (s) => s.delete(id));

/** template record: { id, name, createdAt, slots: [{ label, reps, clipId }] } */
export const putTemplate = (t) => op('templates', 'readwrite', (s) => s.put(t));

export async function loadAll() {
  const [clips, templates] = await Promise.all([
    op('clips', 'readonly', (s) => s.getAll()),
    op('templates', 'readonly', (s) => s.getAll()),
  ]);
  return {
    // library shows newest first (uploads prepend)
    clips: (clips || []).sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0)),
    templates: (templates || []).sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0)),
  };
}
