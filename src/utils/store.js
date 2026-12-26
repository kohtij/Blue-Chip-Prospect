// THE BIG STORE.
//
// The career save (utils/save) is small and written after every change. What's
// too big for that lives here, in the browser's own database: the simulated
// world, written once a summer, and finished careers, written once each.
// Everything is compressed where the browser can. Nothing here is allowed to
// break the game: a browser that refuses (private windows, a full disk) gets
// null back, and the caller carries on without.

import { renameAwards } from '../data/leagueAwards';

const zip = async (body, Stream) => new Response(new Blob([body]).stream().pipeThrough(new Stream('gzip'))).arrayBuffer();

let opening = null;
const open = () => {
  opening ||= new Promise((resolve, reject) => {
    const q = indexedDB.open('blue_chip_prospect', 1);
    q.onupgradeneeded = () => q.result.createObjectStore('kv');
    q.onsuccess = () => resolve(q.result);
    q.onerror = () => reject(q.error);
  });
  opening.catch(() => { opening = null; });
  return opening;
};
const run = async (mode, act) => {
  const db = await open();
  return new Promise((resolve, reject) => {
    const tx = db.transaction('kv', mode);
    const q = act(tx.objectStore('kv'));
    tx.oncomplete = () => resolve(q.result);
    tx.onabort = tx.onerror = () => reject(tx.error);
  });
};

/** Files an ArrayBuffer or a string under a key. Resolves to false if the browser refused. */
export async function put(key, body) {
  try {
    const zipped = typeof CompressionStream !== 'undefined';
    const data = zipped ? await zip(body, CompressionStream) : await new Blob([body]).arrayBuffer();
    await run('readwrite', s => s.put({ zipped, data }, key));
    return true;
  } catch { return false; }
}

/** Every key filed so far. */
export async function keys() {
  try { return await run('readonly', s => s.getAllKeys()); } catch { return []; }
}

/** The ArrayBuffer filed under a key, or null. */
export async function get(key) {
  try {
    const hit = await run('readonly', s => s.get(key));
    if (!hit) return null;
    return hit.zipped ? await zip(hit.data, DecompressionStream) : hit.data;
  } catch { return null; }
}

// FINISHED CAREERS, whole, so the Hall of Records can open one again. Filed
// under the Hall's own id, the playing career and the coaching one apart.
export const fileWhole = (kind, id, player) => put(`${kind}:${id}`, JSON.stringify(player));

/**
 * Asks the browser not to clear the game's storage to make room, which covers
 * the Hall's own list too. Asked when a career is filed, since Firefox puts
 * the question to the player and that's when it makes sense to him. Safari
 * mostly says yes only to a site on the home screen.
 */
export const keepStorage = async () => {
  try { return await navigator.storage.persisted() || await navigator.storage.persist(); } catch { return false; }
};
export async function openWhole(id) {
  const read = async (kind) => {
    const buf = await get(`${kind}:${id}`);
    try { return buf && JSON.parse(new TextDecoder().decode(buf)); } catch { return null; }
  };
  const [player, coach] = await Promise.all([read('career'), read('coach')]);
  return player || coach ? renameAwards({ player, coach }) : null;
}
