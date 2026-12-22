// sync.js: optional automatic sync between phone and laptop through YOUR free Supabase project.
// Only the public "anon" key lives in the browser (it is designed to be public). Row Level Security
// in supabase/schema.sql makes sure each signed-in user can only read and write their own row.
// The password is sent to Supabase once to sign in and is never stored here.
import * as Store from "./store.js";
import { mergeState } from "./core.js";

const CFG_KEY = "z2a-sync-config", SESSION_KEY = "z2a-sync-session";
export const status = { state: "off", message: "Sync is not set up", lastSync: null };
let timer = null, running = false, dirty = false;

const emit = () => document.dispatchEvent(new CustomEvent("z2a:sync"));
const set = (state, message) => { Object.assign(status, { state, message }); emit(); };

export function config() { try { return JSON.parse(localStorage.getItem(CFG_KEY)) || null; } catch { return null; } }
export function session() { try { return JSON.parse(localStorage.getItem(SESSION_KEY)) || null; } catch { return null; } }
export function saveConfig(url, anonKey) {
  url = url.trim().replace(/\/+$/, "");
  if (!/^https:\/\/[a-z0-9-]+\.supabase\.co$/i.test(url)) throw new Error("The Project URL should look like https://abcd1234.supabase.co");
  if (anonKey.trim().length < 20) throw new Error("That anon key looks too short. Copy the full 'anon public' key.");
  localStorage.setItem(CFG_KEY, JSON.stringify({ url, anonKey: anonKey.trim() }));
}
export function signOut() { localStorage.removeItem(SESSION_KEY); set("off", "Signed out. Progress stays on this device."); }
export function forget() { localStorage.removeItem(CFG_KEY); signOut(); set("off", "Sync is not set up"); }

async function authCall(path, body) {
  const c = config(); if (!c) throw new Error("Add your Supabase URL and anon key first.");
  const r = await fetch(`${c.url}/auth/v1/${path}`, { method: "POST", headers: { apikey: c.anonKey, "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error_description || j.msg || j.message || `Sign-in failed (${r.status})`);
  return j;
}
function keepSession(j) {
  if (!j.access_token) return false;
  localStorage.setItem(SESSION_KEY, JSON.stringify({ access: j.access_token, refresh: j.refresh_token, userId: j.user?.id, email: j.user?.email, exp: Date.now() + (j.expires_in || 3600) * 1000 }));
  return true;
}
export async function signUp(email, password) {
  const j = await authCall("signup", { email, password });
  if (keepSession(j)) return "Account created and signed in.";
  return "Account created. Check your email to confirm it, then sign in here.";
}
export async function signIn(email, password) {
  const j = await authCall("token?grant_type=password", { email, password });
  keepSession(j); await syncNow(); return "Signed in.";
}
async function token() {
  const s = session(); if (!s) return null;
  if (Date.now() < s.exp - 60_000) return s;
  const j = await authCall("token?grant_type=refresh_token", { refresh_token: s.refresh });
  keepSession(j); return session();
}

async function rest(method, query, body) {
  const c = config(), s = await token();
  const r = await fetch(`${c.url}/rest/v1/progress${query}`, {
    method, headers: { apikey: c.anonKey, Authorization: `Bearer ${s.access}`, "Content-Type": "application/json", Prefer: "resolution=merge-duplicates,return=minimal" },
    body: body ? JSON.stringify(body) : undefined });
  if (!r.ok) { const t = await r.text(); throw new Error(`Supabase ${r.status}: ${t.slice(0, 160)}`); }
  return method === "GET" ? r.json() : null;
}

// Pull remote → merge with local → save locally → push merged. Merge rules are in core.js.
export async function syncNow() {
  if (running) return; if (!config() || !session()) { set("off", config() ? "Sign in to sync" : "Sync is not set up"); return; }
  if (!navigator.onLine) { set("offline", "Offline: saved on this device. Will sync when online."); return; }
  running = true; set("syncing", "Syncing…");
  try {
    const s = await token();
    const rows = await rest("GET", `?select=data,updated_at&user_id=eq.${s.userId}`);
    const merged = mergeState(Store.get(), rows[0]?.data || null);
    await Store.replace(merged);
    await rest("POST", "", { user_id: s.userId, data: merged, updated_at: new Date().toISOString() });
    dirty = false; status.lastSync = new Date();
    set("ok", `Synced ${status.lastSync.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}`);
  } catch (e) {
    set("error", `Sync failed: ${e.message}. Your progress is still saved on this device.`);
  } finally { running = false; }
}

export function start() {
  if (config() && session()) { set("idle", "Sync ready"); syncNow(); } else set("off", config() ? "Sign in to sync" : "Sync is not set up");
  document.addEventListener("z2a:changed", () => { dirty = true; });
  clearInterval(timer);
  timer = setInterval(() => { if (dirty) syncNow(); }, 45_000);
  window.addEventListener("online", () => syncNow());
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden" && dirty) syncNow(); });
}
