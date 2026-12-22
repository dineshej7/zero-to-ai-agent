// lab.js: talks to the Python worker. If your code runs longer than the time limit,
// the worker is stopped and restarted (this is how we survive `while True:` mistakes).
let worker = null, seq = 0;
const pending = new Map();
export const pyStatus = { msg: "Python not loaded yet", ready: false };

function boot() {
  worker = new Worker(new URL("./pyworker.js", import.meta.url), { type: "module" });
  worker.onmessage = (e) => {
    const m = e.data;
    if (m.type === "status") { pyStatus.msg = m.msg; document.dispatchEvent(new CustomEvent("z2a:py")); return; }
    if (m.type === "ready") { pyStatus.ready = true; pyStatus.msg = `Python ${m.version} ready (works offline now)`; document.dispatchEvent(new CustomEvent("z2a:py")); }
    const p = pending.get(m.id); if (!p) return;
    clearTimeout(p.timer); pending.delete(m.id); p.resolve(m);
  };
  worker.onerror = (e) => { for (const [id, p] of pending) { clearTimeout(p.timer); p.resolve({ type: "fatal", msg: e.message || "Python worker failed to start (are you offline on first use?)" }); pending.delete(id); } };
}
function send(payload, timeoutMs) {
  if (!worker) boot();
  const id = ++seq;
  return new Promise((resolve) => {
    const timer = setTimeout(() => {
      pending.delete(id); worker.terminate(); worker = null; pyStatus.ready = false;
      resolve({ type: "timeout", msg: `Stopped after ${timeoutMs / 1000}s. Is there an infinite loop (a while loop whose condition never becomes False)?` });
    }, timeoutMs);
    pending.set(id, { resolve, timer });
    worker.postMessage({ id, ...payload });
  });
}
// The first load downloads Python (~15–25 MB), so it gets a long time limit.
export function warmup() { return send({ kind: "warmup" }, 180_000); }
export async function run(code, tests, stdin, timeoutMs = 10_000) {
  if (!pyStatus.ready) { const w = await warmup(); if (w.type !== "ready") return w; }
  return send({ kind: "run", code, tests, stdin }, timeoutMs);
}
