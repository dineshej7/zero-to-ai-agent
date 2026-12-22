// store.js: keeps your progress on this device (IndexedDB) and tells the UI when it changes.
// "Saved" is only shown after the data has been written AND read back successfully.
import { emptyState, migrate } from "./core.js";

const DB_NAME = "zero-to-ai-agent", STORE = "kv", KEY = "state", LS_KEY = "z2a-state-fallback";
let db = null, state = null, saveTimer = null;
const listeners = new Set();
export const saveStatus = { ok: null, at: null, error: null, backend: "indexeddb" };

function openDb() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}
function idb(mode, fn) {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, mode); const st = tx.objectStore(STORE);
    const req = fn(st); tx.oncomplete = () => resolve(req?.result); tx.onerror = () => reject(tx.error);
  });
}

export async function load() {
  try {
    db = await openDb();
    const raw = await idb("readonly", st => st.get(KEY));
    state = raw ? migrate(raw) : emptyState();
  } catch (e) {
    // Private browsing or blocked storage: fall back to localStorage and say so.
    saveStatus.backend = "localStorage"; db = null;
    try { state = migrate(JSON.parse(localStorage.getItem(LS_KEY))); } catch { state = emptyState(); }
  }
  try { if (navigator.storage?.persist) await navigator.storage.persist(); } catch {}
  return state;
}

export function get() { return state; }
export function subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn); }

// update(fn): fn receives the current state and returns the new state.
export function update(fn, { silent = false } = {}) {
  state = fn(state);
  if (!silent) listeners.forEach(l => l(state));
  clearTimeout(saveTimer); saveTimer = setTimeout(persist, 250);
  document.dispatchEvent(new CustomEvent("z2a:changed"));
  return state;
}
export function replace(newState) {
  state = migrate(newState); listeners.forEach(l => l(state)); return persist();
}

export async function persist() {
  const snapshot = JSON.parse(JSON.stringify(state));
  try {
    if (db) {
      await idb("readwrite", st => st.put(snapshot, KEY));
      const back = await idb("readonly", st => st.get(KEY));
      if (JSON.stringify(back) !== JSON.stringify(snapshot)) throw new Error("Read-back check failed");
    } else {
      localStorage.setItem(LS_KEY, JSON.stringify(snapshot));
      if (localStorage.getItem(LS_KEY) !== JSON.stringify(snapshot)) throw new Error("Read-back check failed");
    }
    Object.assign(saveStatus, { ok: true, at: new Date(), error: null });
  } catch (e) {
    Object.assign(saveStatus, { ok: false, error: e.message || String(e) });
  }
  document.dispatchEvent(new CustomEvent("z2a:saved"));
  return saveStatus.ok;
}

export async function wipe() {
  if (db) await idb("readwrite", st => st.delete(KEY));
  localStorage.removeItem(LS_KEY);
  state = emptyState(); listeners.forEach(l => l(state));
  return persist();
}
