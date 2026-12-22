// ui.js: small helpers shared by the app and the lesson files.
export const esc = (s) => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

const KW = new Set("False None True and as assert async await break class continue def del elif else except finally for from global if import in is lambda nonlocal not or pass raise return try while with yield match case".split(" "));
const BI = new Set("print len range input int str float bool list dict set tuple type isinstance enumerate zip sorted sum min max abs round open map filter any all reversed super object Exception ValueError TypeError KeyError IndexError ZeroDivisionError FileNotFoundError json csv self".split(" "));
const TOKEN = /(#[^\n]*)|([rRbBfFtTuU]{0,2}("""[\s\S]*?"""|'''[\s\S]*?'''|"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'))|(\b\d[\d_]*(?:\.\d+)?\b)|(@[A-Za-z_][\w.]*)|([A-Za-z_]\w*)/g;

// Tokenises the RAW source first, then escapes each piece, so "<" in code is always safe.
export function highlightPy(src) {
  let out = "", last = 0, m;
  TOKEN.lastIndex = 0;
  while ((m = TOKEN.exec(src))) {
    out += esc(src.slice(last, m.index));
    const [t] = m;
    if (m[1]) out += `<span class="tok-c">${esc(t)}</span>`;
    else if (m[2]) out += `<span class="tok-s">${esc(t)}</span>`;
    else if (m[4]) out += `<span class="tok-n">${esc(t)}</span>`;
    else if (m[5]) out += `<span class="tok-d">${esc(t)}</span>`;
    else if (KW.has(t)) out += `<span class="tok-k">${esc(t)}</span>`;
    else if (BI.has(t)) out += `<span class="tok-b">${esc(t)}</span>`;
    else out += esc(t);
    last = m.index + t.length;
  }
  return out + esc(src.slice(last));
}
const trimBlock = (s) => s.replace(/^\n/, "").replace(/\n\s*$/, "");
// Raw text keeps backslashes (so "\n" in Python code stays "\n"), except the JS escapes for $ and `.
const raw = (strings, vals) => String.raw({ raw: strings.raw ?? strings }, ...vals).replace(/\\([$`])/g, "$1");

// Tagged templates used inside lesson files:  py`print("hi")`  sh`uv --version`  out`hi`
export function py(strings, ...vals) { return `<pre><code class="lang-py">${highlightPy(trimBlock(raw(strings, vals)))}</code></pre>`; }
export function sh(strings, ...vals) {
  const lines = trimBlock(raw(strings, vals)).split("\n").map(l => l.startsWith("> ") ? `<span class="tok-p">PS&gt;</span> ${esc(l.slice(2))}` : esc(l));
  return `<pre class="term"><code>${lines.join("\n")}</code></pre>`;
}
export function out(strings, ...vals) { return `<pre class="term"><code>${esc(trimBlock(raw(strings, vals)))}</code></pre>`; }
export function codeBlock(code) { return `<pre><code class="lang-py">${highlightPy(code)}</code></pre>`; }

// Values table: show how variables change step by step.
export function trace(headers, rows) {
  return `<div class="tablewrap"><table><tr>${headers.map(h => `<th>${h}</th>`).join("")}</tr>${rows.map(r => `<tr>${r.map(c => `<td>${c}</td>`).join("")}</tr>`).join("")}</table></div>`;
}
export function table(headers, rows) { return trace(headers, rows); }

export function toast(msg, ms = 2600) {
  const t = document.getElementById("toast"); if (!t) return;
  t.textContent = msg; t.classList.add("show"); clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove("show"), ms);
}
export function fmtDate(k, opts = { weekday: "short", day: "numeric", month: "short" }) {
  const [y, m, d] = k.split("-").map(Number); return new Date(y, m - 1, d).toLocaleDateString(undefined, opts);
}
export function fmtDuration(sec) {
  const h = Math.floor(sec / 3600), m = Math.round((sec % 3600) / 60);
  return h ? `${h}h ${m}m` : `${m}m`;
}
export function shuffle(arr, seed = Math.random()) {
  const a = [...arr]; let s = Math.floor(seed * 2 ** 31) || 1;
  for (let i = a.length - 1; i > 0; i--) { s = (s * 16807) % 2147483647; const j = s % (i + 1); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
