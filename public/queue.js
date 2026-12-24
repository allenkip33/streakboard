// Check-ins made from a notification wait here until the app reads them,
// because a service worker cannot use localStorage. Shared by sw.js and app.js.
self.checkinQueue = (() => {
  const open = () => new Promise((ok, fail) => {
    const r = indexedDB.open('streakboard', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('checkins', { autoIncrement: true });
    r.onsuccess = () => ok(r.result);
    r.onerror = () => fail(r.error);
  });
  async function run(work) {
    const db = await open();
    try {
      return await new Promise((ok, fail) => {
        const tx = db.transaction('checkins', 'readwrite'), out = work(tx.objectStore('checkins'));
        tx.oncomplete = () => ok(out?.result);
        tx.onerror = tx.onabort = () => fail(tx.error);
      });
    } finally { db.close(); }
  }
  return {
    add: (item) => run((s) => s.add(item)),
    // Reads and empties in one step, so two open tabs cannot both log it.
    take: () => run((s) => { const all = s.getAll(); s.clear(); return all; }),
  };
})();
