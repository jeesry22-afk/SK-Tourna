// A committed browser snapshot avoids stale localStorage caches across renderer processes.
export function createBrowserStorageJournal(database = globalThis.indexedDB) {
  if (!database) return null;
  let connection;
  const open = () => connection ||= new Promise((resolve, reject) => {
    let blocked = false;
    const request = database.open("sk-tourna:coordination", 1);
    request.onupgradeneeded = () => request.result.createObjectStore("commits");
    request.onsuccess = () => {
      const db = request.result;
      if (blocked) { db.close(); return; }
      db.onversionchange = () => { db.close(); connection = undefined; };
      resolve(db);
    };
    request.onerror = () => { connection = undefined; reject(request.error); };
    request.onblocked = () => { blocked = true; connection = undefined; reject(Error("Close older demo tabs and retry browser storage.")); };
  });
  return {
    async read(key) {
      const db = await open();
      return new Promise((resolve, reject) => {
        const request = db.transaction("commits").objectStore("commits").get(key);
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
      });
    },
    async write(key, value) {
      const db = await open();
      return new Promise((resolve, reject) => {
        const transaction = db.transaction("commits", "readwrite");
        transaction.objectStore("commits").put(value, key);
        transaction.oncomplete = () => resolve();
        transaction.onabort = () => reject(transaction.error || Error("Browser storage transaction aborted."));
        transaction.onerror = () => reject(transaction.error);
      });
    },
  };
}
