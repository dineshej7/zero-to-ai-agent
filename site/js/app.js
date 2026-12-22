// app.js: the website. Each "view" function builds one page. Read it top to bottom:
// 1) load data, 2) helpers that change progress, 3) layout (sidebar/badges), 4) pages, 5) router.
import * as C from "./core.js";
import * as Store from "./store.js";
import * as Sync from "./sync.js";
import * as Lab from "./lab.js";
import { esc, codeBlock, toast, fmtDate, fmtDuration, shuffle, highlightPy } from "./ui.js";
import { OUTLINE, PHASES } from "../content/outline.js";
import { DIAGNOSTIC, AREAS } from "../content/diagnostic.js";
import { BANK } from "../content/interview-bank.js";
import { PROJECTS } from "../content/projects.js";

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const DAYS = {};           // day number -> lesson content
const main = () => $("#main");
const pad = (n) => String(n).padStart(2, "0");

// ---------- 1. load ----------
async function loadContent() {
  const built = OUTLINE.filter(d => d.built);
  const mods = await Promise.allSettled(built.map(d => import(`../content/days/day${pad(d.day)}.js`)));
  mods.forEach((m, i) => {
    if (m.status === "fulfilled") DAYS[built[i].day] = m.value.default;
    else console.error(`Day ${built[i].day} failed to load`, m.reason);
  });
}
const quizBank = () => Object.fromEntries(Object.values(DAYS).flatMap(d => [[`d${d.day}`, d.quiz || []], ...(d.weekly ? [[d.weekly.id, d.weekly.questions]] : [])]));
const S = () => Store.get();
const today = () => C.dateKey();
const dayDate = (n) => C.plannedDate(S().settings.startDate, n);

// ---------- 2. progress helpers ----------
function touchDay(n) {
  if (S().days[n]) return;
  const now = new Date().toISOString();
  Store.update(s => ({ ...s, days: { ...s.days, [n]: { u: now, status: "in_progress", sections: {}, startedAt: now, completedAt: null } } }));
}
function setSection(n, key, val = true) {
  touchDay(n);
  const now = new Date().toISOString();
  Store.update(s => ({ ...s, days: { ...s.days, [n]: { ...s.days[n], u: now, sections: { ...s.days[n].sections, [key]: val } } } }));
  recompute(n);
}
// Re-evaluate a lesson after anything changes. Reaching "mastered" schedules spaced revision.
function recompute(n) {
  const day = DAYS[n]; if (!day || !S().days[n]) return;
  const status = C.lessonStatus(day, S());
  const prev = S().days[n];
  if (status === prev.status) { refreshDone(n); return; }
  const now = new Date().toISOString();
  Store.update(s => {
    let next = { ...s, days: { ...s.days, [n]: { ...prev, u: now, status, completedAt: status === "mastered" ? (prev.completedAt || now) : prev.completedAt } } };
    if (status === "mastered") next = C.scheduleRevision(next, n, today(), now);
    return next;
  });
  if (status === "mastered") toast(`🎉 Day ${n} mastered! Revision scheduled for +1, +3, +7 days.`, 4000);
  refreshDone(n);
}
function refreshDone(n) { const el = $("#doneBox"); if (el && el.dataset.day == n) el.innerHTML = criteriaHtml(DAYS[n]); renderTabsState(n); }

// ---------- 3. layout ----------
function statusOf(n) { return S().days[n]?.status || (DAYS[n] ? "not_started" : "locked"); }
function renderSidebar() {
  const cur = location.hash;
  const html = PHASES.map(p => {
    const days = OUTLINE.filter(d => d.phase === p.id);
    const done = days.filter(d => statusOf(d.day) === "mastered").length;
    const open = days.some(d => cur.startsWith(`#/day/${d.day}`)) || days.some(d => d.day === (C.plan(S(), OUTLINE, today()).current));
    return `<details class="phase" ${open ? "open" : ""}><summary><span>Phase ${p.id} · ${esc(p.name)}</span><span>${done}/${days.length}</span></summary>
      ${days.map(d => { const st = statusOf(d.day);
        return `<a class="daylink ${st === "locked" ? "locked" : ""} ${cur.startsWith(`#/day/${d.day}`) && (cur === `#/day/${d.day}` || cur.startsWith(`#/day/${d.day}/`)) ? "active" : ""}" href="#/day/${d.day}">
          <span class="st ${st}" aria-label="${st.replace("_", " ")}">${st === "mastered" ? "✓" : ""}</span>
          <span>Day ${d.day} · ${esc(d.title)}</span><span class="dd">${fmtDate(dayDate(d.day), { day: "numeric", month: "short" })}</span></a>`; }).join("")}
    </details>`;
  }).join("");
  $("#dayNav").innerHTML = html;
  const due = C.dueRevisions(S(), today()).length;
  $("#revCount").textContent = due || "";
  $$(".side-links a").forEach(a => a.classList.toggle("active", a.getAttribute("href") === cur));
}
function renderBadges() {
  const sb = $("#saveBadge"), st = Store.saveStatus;
  if (st.ok === null) { sb.textContent = "Not saved yet"; sb.className = "pill"; }
  else if (st.ok) { sb.textContent = `Saved on this device ${st.at.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}`; sb.className = "pill ok"; }
  else { sb.textContent = "⚠ Not saved: " + st.error; sb.className = "pill bad"; }
  const y = $("#syncBadge"), s = Sync.status;
  y.textContent = s.state === "off" ? "Sync off" : s.message; y.title = s.message;
  y.className = "pill " + ({ ok: "ok", error: "bad", offline: "warn", syncing: "", idle: "", off: "" }[s.state] || "");
  const n = $("#netBadge"); n.textContent = navigator.onLine ? "Online" : "Offline"; n.className = "pill " + (navigator.onLine ? "" : "warn");
}

// ---------- 4. pages ----------
function setMain(html) { main().innerHTML = html; main().focus({ preventScroll: true }); window.scrollTo(0, 0); }

// Focus dashboard: one "Today" card with the next step, a 40-dot map, and everything else folded away.
function todaySteps(day, s) {
  const n = day.day, sec = s.days[n]?.sections || {};
  const labsOk = (day.labs || []).length > 0 && day.labs.every(l => s.labs[l.id]?.passedAt);
  const quizOk = (s.quizzes[`d${n}`]?.best || 0) >= 80, ivOk = (s.interviews[`d${n}`]?.score || 0) >= 8;
  const steps = [
    { id: "watch", icon: "🎥", label: "Watch", mins: 60, done: !!sec.watch, hint: day.watch?.[0] ? `${day.watch[0].title}` : "" },
    { id: "learn", icon: "📖", label: "Learn + quiz", mins: 60, done: !!sec.learn && quizOk, hint: `${day.learn.length} short sections, examples, quiz ≥ 80%` },
    { id: "practice", icon: "💻", label: "Practice + interview", mins: 60, done: labsOk && ivOk, hint: `${(day.labs || []).length} labs, then 1 interview answer` },
  ];
  if (C.isWeekend(today()) && day.weekend) steps.push({ id: "weekend", icon: "🛠", label: "Weekend block", mins: 120, done: (day.weekend.checks || []).every(c => sec[c.id]), hint: day.weekend.title });
  return steps;
}
let focusTimer = null;
function startFocus(mins, label) {
  const end = Date.now() + mins * 60_000;
  sessionStorage.setItem("z2a-focus", JSON.stringify({ end, label, mins }));
  tickFocus();
}
function tickFocus() {
  clearInterval(focusTimer);
  const f = JSON.parse(sessionStorage.getItem("z2a-focus") || "null");
  const el = $("#focusClock"); if (!f || !el) { if (el) el.innerHTML = ""; return; }
  const paint = () => {
    const left = f.end - Date.now();
    if (left <= 0) { sessionStorage.removeItem("z2a-focus"); clearInterval(focusTimer); el.innerHTML = `<span class="focus-done">⏰ ${esc(f.label)} block finished. Take a 5-minute break.</span>`; toast(`${f.label}: time's up. Take a short break.`, 5000); return; }
    const m = Math.floor(left / 60000), sx = Math.floor(left / 1000) % 60;
    el.innerHTML = `<span class="focus-run">⏱ ${esc(f.label)} · <b>${m}:${String(sx).padStart(2, "0")}</b> left</span> <button class="ghost small" id="focusStop">Stop</button>`;
    $("#focusStop").onclick = () => { sessionStorage.removeItem("z2a-focus"); tickFocus(); };
  };
  paint(); focusTimer = setInterval(() => { if (!$("#focusClock")) return clearInterval(focusTimer); paint(); }, 1000);
}

function viewDashboard() {
  const s = S(), p = C.plan(s, OUTLINE, today());
  const mastered = OUTLINE.filter(d => statusOf(d.day) === "mastered").length;
  const cur = p.current ? OUTLINE.find(d => d.day === p.current) : null;
  const day = cur && DAYS[cur.day];
  const todaySec = s.activity[today()] || 0, target = C.hoursFor(today()) * 3600;
  const due = C.dueRevisions(s, today());
  const daysLeft = p.notStarted ? C.diffDays(today(), s.settings.startDate) : p.daysLeftOnCalendar;
  const hour = new Date().getHours(), greet = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
  const steps = day ? todaySteps(day, s) : [];
  const next = steps.find(x => !x.done);
  const ring = (pct) => `<svg viewBox="0 0 36 36" class="ring" aria-hidden="true"><circle cx="18" cy="18" r="15.9" fill="none" stroke="var(--line)" stroke-width="3"/><circle cx="18" cy="18" r="15.9" fill="none" stroke="var(--accent)" stroke-width="3" stroke-linecap="round" stroke-dasharray="${Math.max(0.01, pct)} 100" transform="rotate(-90 18 18)"/></svg>`;
  setMain(`
  <div class="dash-top"><div><div class="muted small">${greet} · ${fmtDate(today(), { weekday: "long", day: "numeric", month: "long" })}</div>
    <div class="dash-sub">${p.notStarted ? `Course starts in <b>${daysLeft}</b> day(s)` : `Day <b>${p.calendarDay}</b> of 40 · <b>${daysLeft}</b> days left`}${p.behind > 0 ? ` · <span class="warn-text">${p.behind} behind</span>` : ""}</div></div>
    <div class="ring-wrap" title="${mastered}/40 lessons mastered">${ring(mastered / 40 * 100)}<span>${Math.round(mastered / 40 * 100)}%</span></div></div>

  ${cur ? `<section class="focus-card">
    <div class="focus-label">TODAY'S FOCUS · PHASE ${cur.phase}</div>
    <h1>Day ${cur.day}: ${esc(cur.title)}</h1>
    ${day ? `<ol class="stepper">${steps.map((st, i) => `<li class="${st.done ? "done" : st === next ? "current" : ""}">
        <a href="#/day/${cur.day}/${st.id}"><span class="dot">${st.done ? "✓" : i + 1}</span>
        <span class="sl"><b>${st.icon} ${st.label}</b><span class="tiny muted">${st.mins / 60} h · ${esc(st.hint)}</span></span></a>
        ${st === next ? `<button class="ghost small" data-focus="${st.mins}" data-label="${esc(st.label)}">⏱ Start ${st.mins}-min focus</button>` : ""}</li>`).join("")}</ol>
      <div class="focus-actions"><button class="primary big" onclick="location.hash='#/day/${cur.day}/${next ? next.id : "done"}'">${next ? `▶ Continue: ${next.label}` : "✓ Check completion"}</button><span id="focusClock"></span></div>`
    : `<p class="muted">The full lesson for this day will be added before ${fmtDate(dayDate(cur.day))}. <a href="#/day/${cur.day}">See what it covers</a>.</p>`}
    <div class="today-bar"><div class="progress"><span style="width:${Math.min(100, todaySec / target * 100)}%"></span></div><span class="tiny muted">${fmtDuration(todaySec)} of ${target / 3600} h today ${C.isWeekend(today()) ? "(weekend)" : ""}</span></div>
  </section>` : `<section class="focus-card"><h1>🎉 All 40 days mastered</h1><p>Time for the final mock interview and job applications.</p></section>`}

  ${due.length ? `<a class="nudge" href="#/revision/${encodeURIComponent(due[0].id)}">🔁 <span><b>${due.length} quick revision${due.length > 1 ? "s" : ""} due</b> · about ${due.length * 3} min. Do ${due.length > 1 ? "these" : "it"} before today's lesson.</span><span>Start →</span></a>` : ""}
  ${isIOS() && !isInstalled() && !localStorage.getItem("z2a-hide-install") ? `<a class="nudge" href="#/settings/install">📱 <span><b>Install on your iPhone:</b> Share button <b>⬆</b> → <b>Add to Home Screen</b>. It then opens like an app and works offline.</span><span>How →</span></a>` : ""}
  ${!s.diagnostic ? `<a class="nudge" href="#/diagnostic">🧭 <span><b>Take the 20-minute diagnostic</b> so we know your starting point.</span><span>Start →</span></a>` : ""}

  <section class="map"><div class="map-head"><b>Course map</b><span class="tiny muted">${mastered} mastered · hover/tap a dot</span></div>
    <div class="dots">${OUTLINE.map(d => `<a href="#/day/${d.day}" class="mdot ${statusOf(d.day)} ${cur && d.day === cur.day ? "now" : ""} ${PHASES[d.phase - 1].days[0] === d.day ? "phase-start" : ""}" title="Day ${d.day}: ${esc(d.title)}" aria-label="Day ${d.day}: ${esc(d.title)} (${statusOf(d.day).replace("_", " ")})">${d.day}</a>`).join("")}</div>
    <div class="legend tiny muted"><span><i class="mdot mastered"></i>mastered</span><span><i class="mdot in_progress"></i>in progress</span><span><i class="mdot not_started"></i>ready</span><span><i class="mdot locked"></i>coming</span></div></section>

  <div class="quiet-stats">
    <div><b>${C.streak(s.activity, today())}</b><span>day streak 🔥</span></div>
    <div><b>${fmtDuration(C.totalSeconds(s.activity))}</b><span>total study</span></div>
    <div><b>${mastered}/40</b><span>mastered</span></div>
    <div><b>${C.interviewReadiness(s)}%</b><span>interview ready</span></div>
  </div>

  <details class="more"><summary>More: weak topics, scores, diagnostic, projects</summary>
    ${dashboardMore()}
  </details>`);
  $$("[data-focus]").forEach(b => b.onclick = () => { startFocus(Number(b.dataset.focus), b.dataset.label); });
  tickFocus();
}

function dashboardMore() {
  const s = S();
  const weak = C.weakTopics(s, quizBank()).slice(0, 6);
  const quizBests = Object.values(s.quizzes).filter(q => q.attempts?.length).map(q => q.best);
  const avgQuiz = quizBests.length ? Math.round(quizBests.reduce((a, b) => a + b, 0) / quizBests.length) : null;
  return `<div class="grid g2" style="margin-top:12px">
    <section class="block"><h2>🎯 Weak topics</h2>${weak.length ? `<ul class="clean">${weak.map(w => `<li>• <b>${esc(w.tag)}</b>: ${w.acc}% in your latest attempts</li>`).join("")}</ul>` : `<p class="muted small">None yet. They appear when a quiz reveals a gap.</p>`}</section>
    <section class="block"><h2>📈 Recent scores</h2><p class="small muted">Average best quiz: <b>${avgQuiz === null ? "–" : avgQuiz + "%"}</b></p>${recentScores()}</section>
    <section class="block"><h2>🧭 Diagnostic</h2>${s.diagnostic ? AREAS.map(a => `<div class="small">${esc(a.name)}: <b>${s.diagnostic.byArea[a.id] ?? "–"}/10</b></div>`).join("") + `<div class="row"><a href="#/diagnostic">Retake</a></div>` : `<a href="#/diagnostic">Take the diagnostic →</a>`}</section>
    <section class="block"><h2>🛠 Projects</h2>${PROJECTS.map(pr => { const ms = pr.milestones || []; const d = ms.filter(m => s.projects[m.id]?.done).length;
      return `<div style="margin:6px 0"><b>${esc(pr.short)}</b> <span class="muted small">· Day ${pr.day}</span>${ms.length ? `<div class="progress" style="margin-top:4px"><span style="width:${d / ms.length * 100}%"></span></div>` : `<div class="tiny muted">Unlocks Day ${pr.day}</div>`}</div>`; }).join("")}<div class="row"><a href="#/projects">Open projects →</a></div></section>
  </div>`;
}

function recentScores() {
  const items = [];
  for (const [id, q] of Object.entries(S().quizzes)) for (const a of q.attempts || []) items.push({ at: a.at, label: id.startsWith("d") ? `Day ${id.slice(1)} quiz` : id, v: `${a.pct}%` });
  for (const [id, iv] of Object.entries(S().interviews)) if (iv.at) items.push({ at: iv.at, label: id.startsWith("d") ? `Day ${id.slice(1)} interview` : `Interview practice`, v: `${iv.score}/10` });
  items.sort((a, b) => b.at.localeCompare(a.at));
  return items.length ? `<table>${items.slice(0, 6).map(i => `<tr><td>${esc(i.label)}</td><td><b>${i.v}</b></td><td class="muted small">${new Date(i.at).toLocaleString([], { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}</td></tr>`).join("")}</table>`
    : `<p class="muted">No attempts yet.</p>`;
}

// ----- lesson page -----
const TABS = [["why", "Why"], ["watch", "Watch"], ["learn", "Learn"], ["code", "Code"], ["mistakes", "Mistakes"], ["practice", "Practice"], ["quiz", "Quiz"], ["interview", "Interview"], ["weekly", "Weekly test"], ["weekend", "Weekend"], ["done", "Completion"], ["notes", "Notes"]];

function viewOutlineDay(d) {
  setMain(`<div class="lesson-head"><div class="muted small">Phase ${d.phase} · ${esc(PHASES[d.phase - 1].name)} · ${fmtDate(dayDate(d.day))}</div>
    <h1>Day ${d.day}: ${esc(d.title)}</h1><span class="tag local">Outline: full lesson coming before ${fmtDate(C.addDays(dayDate(d.day), -1))}</span></div>
    <section class="block"><h2>What this day will cover</h2><ul>${d.topics.map(t => `<li>${esc(t)}</li>`).join("")}</ul>
    <p class="muted small">This is a plan, not a lesson yet. There's nothing to complete here. The full lesson (videos, examples, labs, quiz, interview) will be added before this date.</p></section>
    ${navPrevNext(d.day)}`);
}

function navPrevNext(n) {
  const prev = n > 1 ? OUTLINE[n - 2] : null, next = n < 40 ? OUTLINE[n] : null;
  return `<div class="row" style="justify-content:space-between;margin-top:20px">${prev ? `<a href="#/day/${prev.day}">← Day ${prev.day}: ${esc(prev.title)}</a>` : "<span></span>"}${next ? `<a href="#/day/${next.day}">Day ${next.day}: ${esc(next.title)} →</a>` : ""}</div>`;
}

function criteriaHtml(day) {
  const crit = C.lessonCriteria(day, S());
  const ok = crit.every(c => c.ok);
  return `${crit.map(c => `<div class="check ${c.ok ? "ok" : ""}"><span class="box">${c.ok ? "✓" : ""}</span><span>${esc(c.label)}</span></div>`).join("")}
    ${ok ? `<div class="callout good">🎉 <b>Day ${day.day} mastered.</b> Review questions will come back on ${fmtDate(C.addDays(today(), 1))}, ${fmtDate(C.addDays(today(), 3))} and ${fmtDate(C.addDays(today(), 7))}.</div>`
      : `<p class="muted small">Opening the page or watching the video isn't enough: mastery needs working code, a quiz ≥ 80% and an interview answer ≥ 8/10.</p>`}`;
}
function renderTabsState(n) {
  const s = S(), day = DAYS[n]; if (!day) return;
  const done = {
    watch: !!s.days[n]?.sections?.watch, learn: !!s.days[n]?.sections?.learn,
    practice: (day.labs || []).length > 0 && day.labs.every(l => s.labs[l.id]?.passedAt),
    quiz: (s.quizzes[`d${n}`]?.best || 0) >= 80, interview: (s.interviews[`d${n}`]?.score || 0) >= 8,
    done: s.days[n]?.status === "mastered",
  };
  $$(".tabs a").forEach(a => a.classList.toggle("done", !!done[a.dataset.tab]));
}

function viewDay(n, sectionId) {
  const d = OUTLINE.find(x => x.day === n);
  if (!d) return viewNotFound();
  const day = DAYS[n];
  if (!day) return viewOutlineDay(d);
  touchDay(n);
  const s = S(), date = dayDate(n), weekend = C.isWeekend(date);
  const bmKey = `day-${n}`, bm = s.bookmarks[bmKey]?.on;
  const tabs = TABS.filter(([id]) => (id !== "weekend" || day.weekend) && (id !== "weekly" || day.weekly));
  setMain(`
  <div class="lesson-head">
    <div class="muted small">Phase ${d.phase} · ${esc(PHASES[d.phase - 1].name)} · Planned for ${fmtDate(date)} (${weekend ? "weekend · 5 h" : "weekday · 3 h"})</div>
    <h1>Day ${n}: ${esc(day.title)}</h1>
    <div class="meta"><span class="tag">${day.level || "Core · Must implement"}</span><span class="tag">Mastery target 8/10</span>
      <button class="ghost small" id="bmBtn" aria-pressed="${!!bm}">${bm ? "🔖 Bookmarked" : "🔖 Bookmark"}</button></div>
    ${day.prerequisites?.length ? `<p class="small"><b>Prerequisites:</b> ${day.prerequisites.map(p => p.day ? `<a href="#/day/${p.day}">${esc(p.label)}</a>` : esc(p.label)).join(" · ")}</p>` : `<p class="small"><b>Prerequisites:</b> none. This is where everyone starts.</p>`}
  </div>
  <nav class="tabs" aria-label="Lesson sections">${tabs.map(([id, label]) => `<a href="#/day/${n}/${id}" data-tab="${id}">${label}</a>`).join("")}</nav>

  <section class="block" id="sec-why"><h2>🎯 Why are we learning this?</h2>
    <div class="callout">${day.why.story}</div>
    ${day.why.body || ""}
    ${day.path ? `<h3>Where this fits</h3><div class="path">${day.path.past.map(x => `<span class="past">${esc(x)}</span><i>→</i>`).join("")}<span class="now">${esc(day.path.now)}</span>${day.path.next.map(x => `<i>→</i><span>${esc(x)}</span>`).join("")}</div>` : ""}
    <div class="grid g2"><div class="card" style="margin:0"><b>Used in real GenAI work</b><ul>${day.why.uses.map(u => `<li>${u}</li>`).join("")}</ul></div>
      <div class="card" style="margin:0"><b>Why interviewers care</b><ul>${day.why.interview.map(u => `<li>${u}</li>`).join("")}</ul></div></div>
    <h3>By the end of today you can</h3><ol>${day.objectives.map(o => `<li>${o}</li>`).join("")}</ol>
  </section>

  <section class="block" id="sec-plan"><h2>🗓 Today's ${weekend ? 5 : 3} hours</h2>
    <table><tr><th>Block</th><th>What</th><th>Time</th></tr>
      <tr><td>🎥 Watch</td><td>Section "Watch" below (phone/commute friendly)</td><td>1 h</td></tr>
      <tr><td>📖 Learn</td><td>"Learn" + "Code" + "Mistakes", then the quiz</td><td>1 h</td></tr>
      <tr><td>💻 Practice</td><td>Labs + debugging + interview answer</td><td>1 h</td></tr>
      ${weekend ? `<tr><td>🛠 Weekend</td><td>${day.weekend ? "Weekend block below" : "Catch up on anything pending + revision queue"}</td><td>2 h</td></tr>` : ""}
    </table>
  </section>

  <section class="block" id="sec-watch"><h2>🎥 Watch <span class="tag online">Needs internet</span></h2>
    ${day.watch.map(v => `<div class="video"><span class="tag ${v.primary ? "" : "local"}">${v.primary ? "Primary" : "Backup / extra"} · ${esc(v.kind)}</span>
      <div class="vt" style="margin-top:6px">${esc(v.title)} <span class="muted small">by ${esc(v.by)}</span></div>
      ${v.part ? `<div class="small"><b>What to watch:</b> ${v.part}</div>` : ""}
      <a href="${esc(v.url)}" target="_blank" rel="noopener">Open ↗</a>${v.minutes ? ` <span class="muted small">· about ${v.minutes} min</span>` : ""}
      ${v.objectives?.length ? `<div class="small" style="margin-top:6px"><b>Watch for these:</b><ol>${v.objectives.map(o => `<li>${o}</li>`).join("")}</ol></div>` : ""}
      ${v.note ? `<div class="callout warn small">${v.note}</div>` : ""}</div>`).join("")}
    <p class="small muted">Offline? Skip to "Learn": the written lesson covers everything you need, and the video adds a second explanation.</p>
    <div class="mark"><button data-mark="watch">✓ I watched it and can name 3 things I learned</button></div>
  </section>

  <section class="block" id="sec-learn"><h2>📖 Learn: how it works, step by step</h2>
    ${day.learn.map(sec => `<div id="learn-${sec.id}"><h3>${sec.title}</h3>${sec.html}</div>`).join("")}
    <div class="mark"><button data-mark="learn">✓ I've read this and could explain it to a friend</button></div>
  </section>

  <section class="block" id="sec-code"><h2>💻 Code walkthrough: line by line</h2>
    ${day.walkthrough.intro || ""}
    ${codeBlock(day.walkthrough.code)}
    <div class="tablewrap"><table class="linetable"><tr><th>#</th><th>What the line does</th><th>Why / value at this point</th></tr>
      ${day.walkthrough.lines.map(([no, what, why]) => `<tr><td>${no}</td><td>${what}</td><td>${why}</td></tr>`).join("")}</table></div>
    <p><b>Expected output</b></p><pre class="term"><code>${esc(day.walkthrough.output)}</code></pre>
    ${day.walkthrough.after || ""}
  </section>

  <section class="block" id="sec-mistakes"><h2>⚠️ Common mistakes & real-world use</h2>
    <div class="tablewrap"><table><tr><th>Mistake</th><th>What happens</th><th>Fix</th></tr>${day.mistakes.map(m => `<tr><td>${m[0]}</td><td>${m[1]}</td><td>${m[2]}</td></tr>`).join("")}</table></div>
    ${day.realWorld ? `<div class="callout good">${day.realWorld}</div>` : ""}
  </section>

  <section class="block" id="sec-practice"><h2>🧪 Practice</h2>
    <p class="small muted">The <b>Run</b> button runs Python <i>in your browser</i> (Pyodide). The first run downloads Python once, then it works offline. Labs marked <span class="tag local">💻 VS Code</span> need your real computer, and you prove them by pasting your terminal output.</p>
    <div id="labs">${(day.labs || []).map(labHtml).join("")}</div>
  </section>

  <section class="block" id="sec-quiz"><h2>📝 Quiz <span class="tag auto">Auto-graded</span> <span class="muted small" style="font-weight:400">pass mark 80%</span></h2>
    <div id="quizBox"></div>
  </section>

  <section class="block" id="sec-interview"><h2>🎤 Interview question <span class="tag review">Self-scored with a rubric</span></h2>
    <div id="ivBox"></div>
  </section>

  ${day.weekly ? `<section class="block" id="sec-weekly"><h2>🏁 ${esc(day.weekly.title)} <span class="tag auto">Auto-graded</span> <span class="muted small" style="font-weight:400">pass mark ${day.weekly.pass}%</span></h2>
    <p class="small muted">${day.weekly.intro}</p><div id="weeklyBox"></div></section>` : ""}

  ${day.weekend ? `<section class="block" id="sec-weekend"><h2>🛠 ${esc(day.weekend.title)} <span class="tag">Weekend +2 h</span></h2>${day.weekend.html}
    ${(day.weekend.checks || []).map(c => `<label class="check ${s.days[n]?.sections?.[c.id] ? "ok" : ""}"><input type="checkbox" data-wcheck="${c.id}" ${s.days[n]?.sections?.[c.id] ? "checked" : ""}><span class="box">${s.days[n]?.sections?.[c.id] ? "✓" : ""}</span><span>${esc(c.label)}</span></label>`).join("")}</section>` : ""}

  <section class="block" id="sec-done"><h2>✅ Completion criteria</h2><div id="doneBox" data-day="${n}">${criteriaHtml(day)}</div></section>

  <section class="block" id="sec-notes"><h2>🗒 My notes <span class="muted small" id="noteStatus" style="font-weight:400"></span></h2>
    <textarea id="noteText" rows="6" placeholder="In your own words: what did you learn today? What confused you?">${esc(s.notes[n]?.text || "")}</textarea>
  </section>
  ${navPrevNext(n)}`);

  // wire up
  $("#bmBtn").onclick = () => { const now = new Date().toISOString(); const on = !S().bookmarks[bmKey]?.on;
    Store.update(st => ({ ...st, bookmarks: { ...st.bookmarks, [bmKey]: { u: now, on, label: `Day ${n}: ${day.title}` } } }));
    $("#bmBtn").textContent = on ? "🔖 Bookmarked" : "🔖 Bookmark"; toast(on ? "Bookmarked" : "Bookmark removed"); };
  $$("[data-mark]").forEach(b => { const k = b.dataset.mark; const paint = () => { const on = !!S().days[n]?.sections?.[k]; b.classList.toggle("done", on); b.textContent = on ? "✓ Done (click to undo)" : b.dataset.label; };
    b.dataset.label = b.textContent; paint(); b.onclick = () => { setSection(n, k, !S().days[n]?.sections?.[k]); paint(); }; });
  $$("[data-wcheck]").forEach(c => c.onchange = () => { setSection(n, c.dataset.wcheck, c.checked); c.closest("label").classList.toggle("ok", c.checked); c.nextElementSibling.textContent = c.checked ? "✓" : ""; });
  let nt; $("#noteText").oninput = (e) => { $("#noteStatus").textContent = "typing…"; clearTimeout(nt); nt = setTimeout(async () => {
    const now = new Date().toISOString(); Store.update(st => ({ ...st, notes: { ...st.notes, [n]: { u: now, text: e.target.value } } }), { silent: true });
    const ok = await Store.persist(); $("#noteStatus").textContent = ok ? "saved ✓" : "⚠ not saved"; }, 600); };
  (day.labs || []).forEach(l => wireLab(n, l));
  renderQuiz(n);
  if (day.weekly) renderQuiz(n, { box: $("#weeklyBox"), questions: day.weekly.questions, quizId: day.weekly.id, onDone: () => recompute(n) });
  renderInterview(`d${n}`, day.interview, $("#ivBox"), () => recompute(n));
  addCopyButtons(main());
  renderTabsState(n);
  if (sectionId) setTimeout(() => document.getElementById(`sec-${sectionId}`)?.scrollIntoView(), 30);
}

// ----- labs -----
function labHtml(l) {
  const kindTag = l.kind === "debug" ? "🐞 Debug" : l.kind === "guided" ? "Guided" : l.kind === "independent" ? "Independent" : l.kind === "local" ? "💻 VS Code" : "Lab";
  if (l.kind === "local") return `<div class="lab" id="lab-${l.id}"><h3><span class="tag local">${kindTag}</span> ${esc(l.title)}</h3>${l.prompt}
    <label class="small" for="paste-${l.id}"><b>Paste your terminal output here</b> (this is your proof that it ran on your computer):</label>
    <textarea id="paste-${l.id}" rows="5" class="editor" style="min-height:110px" spellcheck="false"></textarea>
    <div class="row"><button class="primary" data-act="check">Check my output</button>${l.hints?.length ? `<button data-act="hint">💡 Hint</button>` : ""}</div>
    <div class="hints"></div><div class="result"></div></div>`;
  return `<div class="lab" id="lab-${l.id}"><h3><span class="tag ${l.kind === "debug" ? "review" : ""}">${kindTag}</span> ${esc(l.title)}</h3>${l.prompt}
    ${l.stdin ? `<div class="small muted">Input that will be typed into your program: <code>${esc(l.stdin.replace(/\n/g, " ⏎ "))}</code></div>` : ""}
    <textarea class="editor" spellcheck="false" autocapitalize="off" autocomplete="off" aria-label="Code editor for ${esc(l.title)}"></textarea>
    <div class="row"><button data-act="run">▶ Run</button><button class="primary" data-act="test">✓ Run tests</button>
      <button data-act="hint">💡 Hint</button><button data-act="reset">↺ Reset</button><button data-act="solution" disabled>🔒 Solution</button>
      <span class="small muted pystat"></span></div>
    <div class="small muted">Tip: <span class="kbd">Ctrl</span>+<span class="kbd">Enter</span> runs the tests. <span class="kbd">Tab</span> inserts 4 spaces.</div>
    <div class="hints"></div><div class="result"></div><div class="sol"></div></div>`;
}
function labState(id) { return S().labs[id] || { code: null, runs: [], passedAt: null, hints: 0, solutionSeen: false }; }
function saveLab(id, patch) { const now = new Date().toISOString(); Store.update(s => ({ ...s, labs: { ...s.labs, [id]: { ...labState(id), ...patch, u: now } } }), { silent: true }); }
function wireLab(n, l) {
  const root = $(`#lab-${l.id}`); if (!root) return;
  const ls = labState(l.id);
  const hintsBox = $(".hints", root), result = $(".result", root);
  const showHints = (k) => { hintsBox.innerHTML = (l.hints || []).slice(0, k).map((h, i) => `<div class="callout small"><b>Hint ${i + 1}:</b> ${h}</div>`).join(""); const hb = $('[data-act="hint"]', root); if (hb) { hb.disabled = k >= (l.hints || []).length; hb.textContent = k >= (l.hints || []).length ? "💡 No more hints" : `💡 Hint ${k + 1} of ${l.hints.length}`; } };
  showHints(ls.hints || 0);
  const hb = $('[data-act="hint"]', root); if (hb) hb.onclick = () => { const k = (labState(l.id).hints || 0) + 1; saveLab(l.id, { hints: k }); showHints(k); };
  if (ls.passedAt) result.innerHTML = `<div class="callout good small">✅ Passed on ${new Date(ls.passedAt).toLocaleString()}.</div>`;

  if (l.kind === "local") {
    $('[data-act="check"]', root).onclick = () => {
      const text = $(`#paste-${l.id}`).value.trim();
      const re = new RegExp(l.check, "im");
      if (!text) { result.innerHTML = `<div class="callout warn small">Paste what your terminal printed first.</div>`; return; }
      if (re.test(text)) { const now = new Date().toISOString(); saveLab(l.id, { passedAt: labState(l.id).passedAt || now, code: text, runs: [...labState(l.id).runs, { at: now, passed: 1, total: 1 }] });
        result.innerHTML = `<div class="callout good small">✅ That output looks right: ${l.success || "well done."}</div>`; recompute(n); }
      else result.innerHTML = `<div class="callout bad small">❌ That doesn't look like the expected output yet. ${l.failHelp || "Check the instructions and try again."}</div>`;
    };
    if (ls.code) $(`#paste-${l.id}`).value = ls.code;
    return;
  }
  const ed = $("textarea.editor", root), solBtn = $('[data-act="solution"]', root), stat = $(".pystat", root);
  ed.value = ls.code ?? l.starter;
  const attempted = () => { const st = labState(l.id); return st.runs.length > 0 && (st.code ?? l.starter).trim() !== l.starter.trim(); };
  const paintSol = () => { solBtn.disabled = !attempted(); solBtn.textContent = attempted() ? (labState(l.id).solutionSeen ? "🔓 Show solution" : "🔓 Solution") : "🔒 Solution (run your attempt first)"; };
  paintSol();
  let t; ed.oninput = () => { clearTimeout(t); t = setTimeout(() => { saveLab(l.id, { code: ed.value }); paintSol(); }, 400); };
  ed.onkeydown = (e) => {
    if (e.key === "Tab" && !e.shiftKey) { e.preventDefault(); ed.setRangeText("    ", ed.selectionStart, ed.selectionEnd, "end"); ed.dispatchEvent(new Event("input")); }
    if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) { e.preventDefault(); go(true); }
  };
  async function go(withTests) {
    saveLab(l.id, { code: ed.value });
    result.innerHTML = `<div class="out">Running…</div>`; stat.textContent = Lab.pyStatus.msg;
    const r = await Lab.run(ed.value, withTests ? l.tests : "", l.stdin || "");
    stat.textContent = Lab.pyStatus.msg;
    if (r.type === "timeout" || r.type === "fatal") { result.innerHTML = `<div class="callout bad small">${esc(r.msg)}</div>`; return; }
    const tests = r.tests || [];
    const passed = tests.filter(x => x.ok).length;
    let html = `<div class="out">${r.stdout ? esc(r.stdout) : '<span class="muted">(your program printed nothing)</span>'}${r.error ? `\n<span class="err">${esc(r.error)}</span>` : ""}</div>`;
    if (withTests) {
      html += `<ul class="clean tests" style="margin-top:8px">${tests.map(x => `<li class="${x.ok ? "ok" : "no"}">${x.ok ? "✅" : "❌"} ${esc(x.name.replace(/^test_/, "").replace(/_/g, " "))}${x.msg ? `: <span class="muted">${esc(x.msg)}</span>` : ""}</li>`).join("")}</ul>`;
      const now = new Date().toISOString(); const all = tests.length > 0 && passed === tests.length;
      const st = labState(l.id);
      saveLab(l.id, { runs: [...st.runs, { at: now, passed, total: tests.length }], passedAt: st.passedAt || (all ? now : null) });
      html += all ? `<div class="callout good small">✅ All ${tests.length} tests passed. ${st.solutionSeen ? "" : "Now compare with the reference solution for style ideas."}</div>`
        : `<div class="callout warn small">${passed}/${tests.length} tests passing. Read the failing test's message, then try a hint if you're stuck.</div>`;
      if (all) recompute(n);
    } else {
      const st = labState(l.id); saveLab(l.id, { runs: [...st.runs, { at: new Date().toISOString(), passed: null, total: null }] });
    }
    result.innerHTML = html; paintSol();
  }
  $('[data-act="run"]', root).onclick = () => go(false);
  $('[data-act="test"]', root).onclick = () => go(true);
  $('[data-act="reset"]', root).onclick = () => { if (confirm("Reset this lab to the starter code? Your current code will be replaced.")) { ed.value = l.starter; saveLab(l.id, { code: l.starter }); paintSol(); } };
  solBtn.onclick = () => { saveLab(l.id, { solutionSeen: true });
    $(".sol", root).innerHTML = `<h4>Reference solution</h4><p class="small muted">Compare it with yours, don't replace yours. Different code can be equally correct: the tests decide.</p>${codeBlock(l.solution)}${l.explain ? `<div class="small">${l.explain}</div>` : ""}`; addCopyButtons(root); paintSol(); };
}

// ----- quiz -----
let quizOrder = {};
function renderQuiz(n, { box = $("#quizBox"), questions = DAYS[n].quiz, quizId = `d${n}`, onDone } = {}) {
  if (!questions?.length) { box.innerHTML = `<p class="muted">No quiz for this lesson.</p>`; return; }
  const key = quizId;
  quizOrder[key] = quizOrder[key] || shuffle(questions.map(q => q.id));
  const qs = quizOrder[key].map(id => questions.find(q => q.id === id));
  const rec = S().quizzes[quizId];
  box.innerHTML = `${rec?.attempts?.length ? `<p class="small muted">Best so far: <b>${rec.best}%</b> · ${rec.attempts.length} attempt(s)</p>` : ""}
    <form>${qs.map((q, i) => `<div class="q" data-q="${q.id}"><div class="qt">${i + 1}. ${q.q}</div>${q.code ? codeBlock(q.code) : ""}
      ${q.o.map((o, j) => `<label><input type="radio" name="${key}-${q.id}" value="${j}"> <span>${o}</span></label>`).join("")}<div class="fb hidden"></div></div>`).join("")}
    <div class="row"><button class="primary" type="submit">Submit answers</button><span class="small muted qmsg"></span></div></form>
    <div class="qresult"></div>`;
  const form = $("form", box);
  form.onsubmit = (e) => {
    e.preventDefault();
    const answers = {};
    for (const q of qs) { const c = $(`input[name="${key}-${q.id}"]:checked`, form); if (c) answers[q.id] = Number(c.value); }
    const r = C.scoreQuiz(qs, answers);
    if (r.answered < r.total) { $(".qmsg", box).textContent = `Answer all ${r.total} questions first (${r.answered} answered).`; return; }
    for (const q of qs) {
      const div = $(`[data-q="${q.id}"]`, form), ok = r.perQuestion[q.id];
      div.classList.add(ok ? "right" : "wrong"); const fb = $(".fb", div); fb.classList.remove("hidden");
      fb.innerHTML = (ok ? "✅ Correct. " : `❌ Not quite. The answer is <b>${q.o[q.a]}</b>. `) + q.e + (!ok && q.see ? ` <a href="#/day/${n}/learn" data-see="${q.see}">Re-read this →</a>` : "");
      $$("input", div).forEach(x => x.disabled = true);
    }
    Store.update(s => C.recordQuizAttempt(s, quizId, r), { silent: true });
    const pass = r.pct >= 80;
    $(".qresult", box).innerHTML = `<div class="callout ${pass ? "good" : "warn"}"><b>Score: ${r.correct}/${r.total} (${r.pct}%)</b>: ${pass ? "passed ✅" : "below 80%. Re-read the linked sections, then retry: the questions come back in a new order."}
      ${!pass && r.wrongTags.length ? `<br>Topics to revise: <b>${[...new Set(r.wrongTags)].map(esc).join(", ")}</b>` : ""}</div>
      <div class="row"><button class="retry">↻ Retry quiz</button></div>`;
    $("button[type=submit]", form).disabled = true;
    $(".retry", box).onclick = () => { quizOrder[key] = shuffle(questions.map(q => q.id)); renderQuiz(n, { box, questions, quizId, onDone }); };
    $$("[data-see]", box).forEach(a => a.onclick = (ev) => { ev.preventDefault(); document.getElementById(`learn-${a.dataset.see}`)?.scrollIntoView(); });
    if (onDone) onDone(r); else recompute(n);
  };
}

// ----- interview -----
function renderInterview(id, iv, box, after) {
  if (!iv) { box.innerHTML = `<p class="muted">No interview question here.</p>`; return; }
  const rec = S().interviews[id];
  box.innerHTML = `<div class="callout"><b>${iv.q}</b></div>
    <p class="small muted">Say it out loud first (as if on a video call), then type it. The model answer stays hidden until you submit. Aim for: definition → why → example → trade-off.</p>
    <textarea rows="7" class="ivans" placeholder="Your answer…">${esc(rec?.answer || "")}</textarea>
    <div class="row"><button class="primary ivsub">Submit & reveal rubric</button><span class="small muted ivmsg"></span></div>
    <div class="ivrub ${rec?.answer ? "" : "hidden"}"></div>`;
  const rub = $(".ivrub", box);
  const paint = () => {
    const r = S().interviews[id] || { rubric: [] };
    const pts = 10 / iv.rubric.length;
    rub.innerHTML = `<h3>Score yourself honestly: tick only what your answer clearly said</h3>
      ${iv.rubric.map((x, i) => `<label class="check ${r.rubric?.[i] ? "ok" : ""}"><input type="checkbox" data-r="${i}" ${r.rubric?.[i] ? "checked" : ""}><span class="box">${r.rubric?.[i] ? "✓" : ""}</span><span>${x} <span class="muted small">(+${Math.round(pts * 10) / 10})</span></span></label>`).join("")}
      <p><b>Your score: ${r.score ?? 0}/10</b> ${r.score >= 8 ? "✅ meets the 8/10 target" : "· target 8/10: add the missing points and submit again"}</p>
      <h3>Interview-ready answer</h3><div class="callout good">${iv.answer}</div>
      ${iv.followup ? `<p><b>Likely follow-up:</b> <i>${iv.followup}</i></p>` : ""}
      <p class="small muted">Want detailed feedback? Paste your answer to Claude with "review my interview answer".</p>`;
    $$("[data-r]", rub).forEach(c => c.onchange = () => {
      const cur = S().interviews[id]; const rubric = iv.rubric.map((_, i) => i === +c.dataset.r ? c.checked : !!cur.rubric?.[i]);
      const score = Math.round(rubric.filter(Boolean).length * (10 / iv.rubric.length));
      const now = new Date().toISOString();
      Store.update(s => ({ ...s, interviews: { ...s.interviews, [id]: { ...cur, u: now, rubric, score, at: now } } }), { silent: true });
      paint(); after?.();
    });
  };
  if (rec?.answer) paint();
  $(".ivsub", box).onclick = () => {
    const text = $(".ivans", box).value.trim();
    if (text.split(/\s+/).length < 25) { $(".ivmsg", box).textContent = "Write at least ~25 words: a real answer has a reason and an example."; return; }
    const now = new Date().toISOString(); const cur = S().interviews[id];
    Store.update(s => ({ ...s, interviews: { ...s.interviews, [id]: { u: now, answer: text, rubric: cur?.rubric || [], score: cur?.score || 0, at: now } } }), { silent: true });
    rub.classList.remove("hidden"); paint(); after?.();
  };
}

// ----- diagnostic -----
function viewDiagnostic() {
  setMain(`<h1>Diagnostic test</h1>
    <p>About 20 minutes and ${DIAGNOSTIC.length} questions. It's a <b>baseline</b>, not a pass/fail test. "I don't know" is a perfectly good answer: guessing makes the result less useful.</p>
    <div class="callout small">Areas: ${AREAS.map(a => esc(a.name)).join(" · ")}. You'll get a score out of 10 per area. Every prerequisite is still taught, whatever you score.</div>
    <div id="diagBox"></div>`);
  const box = $("#diagBox");
  const qs = DIAGNOSTIC.map(q => ({ ...q, o: [...q.o, "I don't know yet"] }));
  renderQuiz(0, { box, questions: qs, quizId: "diagnostic", onDone: (r) => {
    const byArea = {};
    for (const a of AREAS) { const aq = qs.filter(q => q.area === a.id); const ok = aq.filter(q => r.perQuestion[q.id]).length; byArea[a.id] = Math.round(ok / aq.length * 10); }
    const now = new Date().toISOString();
    Store.update(s => ({ ...s, diagnostic: { u: now, at: now, byArea, pct: r.pct } }), { silent: true });
    box.insertAdjacentHTML("beforeend", `<section class="block"><h2>Your baseline</h2>${AREAS.map(a => `<div class="row" style="margin:4px 0"><span style="width:220px">${esc(a.name)}</span><div class="progress" style="flex:1"><span style="width:${byArea[a.id] * 10}%"></span></div><b>${byArea[a.id]}/10</b></div>`).join("")}
      <div class="callout">${diagAdvice(byArea)}</div><div class="row"><button class="primary" onclick="location.hash='#/day/1'">Start Day 1 →</button></div></section>`);
  } });
}
function diagAdvice(b) {
  const lows = AREAS.filter(a => b[a.id] < 5).map(a => a.name);
  if (!lows.length) return "Strong baseline. Keep the full sequence anyway: the labs and interview questions go deeper than the diagnostic.";
  return `Expected at the start: <b>${lows.join(", ")}</b> ${lows.length > 1 ? "are" : "is"} new for you, and the course teaches ${lows.length > 1 ? "them" : "it"} from zero. Spend a little extra time on the "Learn" sections and use every hint.`;
}

// ----- revision -----
function viewRevision(id) {
  const s = S();
  if (id) {
    const r = s.revision[id]; const day = r && DAYS[r.dayId];
    if (!r || !day) return viewNotFound();
    const pool = shuffle(day.quiz).slice(0, Math.min(4, day.quiz.length));
    setMain(`<h1>Revision: Day ${r.dayId}</h1><p class="muted">${esc(day.title)} · +${r.offset}-day review. Score 75% or more to clear it; otherwise it comes back in 2 days.</p><div id="revBox"></div>
      <div class="row"><a href="#/day/${r.dayId}">Open the full lesson</a></div>`);
    renderQuiz(r.dayId, { box: $("#revBox"), questions: pool, quizId: `rev-${id}`, onDone: (res) => {
      const now = new Date().toISOString();
      Store.update(st => ({ ...st, revision: { ...st.revision, [id]: res.pct >= 75 ? { ...r, u: now, doneAt: now, score: res.pct } : { ...r, u: now, due: C.addDays(today(), 2), score: res.pct } } }));
      $("#revBox").insertAdjacentHTML("beforeend", `<div class="callout ${res.pct >= 75 ? "good" : "warn"}">${res.pct >= 75 ? "Revision cleared ✅" : "Rescheduled for 2 days from now. Re-read the lesson's Learn section first."}</div>`);
      renderSidebar();
    } });
    return;
  }
  const due = C.dueRevisions(s, today());
  const upcoming = Object.entries(s.revision).filter(([, r]) => !r.doneAt && r.due > today()).sort((a, b) => a[1].due.localeCompare(b[1].due));
  const done = Object.entries(s.revision).filter(([, r]) => r.doneAt);
  setMain(`<h1>Revision queue</h1><p class="muted">Spaced repetition: each mastered lesson comes back after 1, 3 and 7 days. Short quizzes make it stick.</p>
    <section class="block"><h2>Due now (${due.length})</h2>${due.length ? due.map(r => `<div class="row"><span>Day ${r.dayId} · ${esc(DAYS[r.dayId]?.title || "")} · +${r.offset}</span><a href="#/revision/${encodeURIComponent(r.id)}">Start →</a></div>`).join("") : `<p class="muted">Nothing due 🎉</p>`}</section>
    <section class="block"><h2>Coming up</h2>${upcoming.length ? `<table>${upcoming.map(([, r]) => `<tr><td>Day ${r.dayId}</td><td>+${r.offset}</td><td>${fmtDate(r.due)}</td></tr>`).join("")}</table>` : `<p class="muted">Nothing scheduled yet.</p>`}</section>
    <section class="block"><h2>Cleared (${done.length})</h2>${done.length ? `<table>${done.map(([, r]) => `<tr><td>Day ${r.dayId}</td><td>+${r.offset}</td><td>${r.score ?? ""}${r.score != null ? "%" : ""}</td></tr>`).join("")}</table>` : `<p class="muted">None yet.</p>`}</section>`);
}

// ----- interview practice -----
function viewInterview() {
  const s = S();
  const fromDays = Object.values(DAYS).filter(d => d.interview && s.days[d.day]).map(d => ({ id: `d${d.day}`, topic: `Day ${d.day}`, ...d.interview }));
  const pool = [...fromDays, ...BANK.filter(b => !b.afterDay || s.days[b.afterDay]).map(b => ({ ...b, id: `bank-${b.id}` }))];
  const scored = pool.filter(p => (s.interviews[p.id]?.score || 0) >= 8).length;
  setMain(`<h1>Interview practice</h1>
    <p class="muted">One question at a time. Answer first, then score yourself. The question pool grows as you unlock lessons (${pool.length} available now, ${scored} at ≥ 8/10).</p>
    <div class="callout small"><b>Answer structure:</b> definition → why it exists → concrete example → trade-off or pitfall. For production incidents use <b>Symptom → Investigation → Root cause → Fix → Validation → Prevention</b>.</div>
    <div class="row"><button class="primary" id="nextQ">Next question</button><select id="qPick" style="max-width:420px"><option value="">…or pick a question</option>${pool.map(p => `<option value="${p.id}">${esc(p.topic)}: ${esc(p.q.replace(/<[^>]+>/g, "").slice(0, 70))}</option>`).join("")}</select></div>
    <section class="block" style="margin-top:16px"><div id="ivPractice"><p class="muted">Press "Next question".</p></div></section>`);
  const show = (p) => { renderInterview(p.id, p, $("#ivPractice"), () => {}); };
  $("#nextQ").onclick = () => { const open = pool.filter(p => (S().interviews[p.id]?.score || 0) < 8); const list = open.length ? open : pool; show(list[Math.floor(Math.random() * list.length)]); };
  $("#qPick").onchange = (e) => { const p = pool.find(x => x.id === e.target.value); if (p) show(p); };
}

// ----- projects -----
function viewProjects() {
  const s = S();
  setMain(`<h1>Portfolio projects</h1><p class="muted">You build these yourself: scaffold, requirements and hints first, never the full solution up front. Resume bullets unlock only after <i>your</i> measured results exist.</p>
    ${PROJECTS.map(p => `<section class="block" id="proj-${p.id}"><h2>${esc(p.title)} <span class="tag">Day ${p.day}</span></h2>
      ${p.html ? p.html : `<p>${esc(p.summary)}</p><p class="muted small">Full spec unlocks around Day ${p.day}.</p>`}
      ${p.milestones?.length ? `<h3>Milestones</h3>${p.milestones.map(m => `<label class="check ${s.projects[m.id]?.done ? "ok" : ""}"><input type="checkbox" data-pm="${m.id}" ${s.projects[m.id]?.done ? "checked" : ""}><span class="box">${s.projects[m.id]?.done ? "✓" : ""}</span><span>${m.label}</span></label>`).join("")}` : ""}
    </section>`).join("")}`);
  $$("[data-pm]").forEach(c => c.onchange = () => { const now = new Date().toISOString();
    Store.update(st => ({ ...st, projects: { ...st.projects, [c.dataset.pm]: { u: now, done: c.checked, at: now } } }), { silent: true });
    c.closest("label").classList.toggle("ok", c.checked); c.nextElementSibling.textContent = c.checked ? "✓" : ""; });
  addCopyButtons(main());
}

// ----- progress -----
function viewProgress() {
  const s = S();
  const weak = C.weakTopics(s, quizBank());
  const rows = Object.values(DAYS).sort((a, b) => a.day - b.day).map(d => { const sk = C.skillScores(d, s), q = s.quizzes[`d${d.day}`];
    const f = (x) => x === null ? "–" : `<b style="color:${x >= 8 ? "var(--good)" : "var(--warn)"}">${x}</b>`;
    return `<tr><td><a href="#/day/${d.day}">Day ${d.day}</a></td><td>${statusOf(d.day).replace("_", " ")}</td><td>${f(sk.concept)}</td><td>${f(sk.coding)}</td><td>${f(sk.debugging)}</td><td>${f(sk.interview)}</td><td>${q?.attempts?.length || 0}</td></tr>`; }).join("");
  setMain(`<h1>Scores & weak topics</h1>
    <section class="block"><h2>Skill scores per lesson (out of 10, target 8)</h2>
      <p class="small muted">Concept = best quiz · Coding = labs passed · Debugging = debug labs passed · Interview = your rubric self-score. Mastery needs practical evidence, never only quiz answers.</p>
      <div class="tablewrap"><table><tr><th>Lesson</th><th>Status</th><th>Concept</th><th>Coding</th><th>Debugging</th><th>Interview</th><th>Quiz attempts</th></tr>${rows}</table></div></section>
    <section class="block"><h2>Weak topics</h2>${weak.length ? `<table><tr><th>Topic</th><th>Accuracy (latest attempts)</th></tr>${weak.map(w => `<tr><td>${esc(w.tag)}</td><td>${w.acc}%</td></tr>`).join("")}</table>` : `<p class="muted">None right now.</p>`}</section>
    <section class="block"><h2>Diagnostic</h2>${s.diagnostic ? AREAS.map(a => `<div>${esc(a.name)}: <b>${s.diagnostic.byArea[a.id]}/10</b></div>`).join("") : `<a href="#/diagnostic">Take the diagnostic</a>`}</section>
    <section class="block"><h2>Study time by day</h2>${Object.keys(s.activity).length ? `<table>${Object.entries(s.activity).sort().reverse().slice(0, 14).map(([k, v]) => `<tr><td>${fmtDate(k)}</td><td>${fmtDuration(v)}</td><td class="muted small">target ${C.hoursFor(k)} h</td></tr>`).join("")}</table>` : `<p class="muted">Time is counted while a lesson is open and you're active.</p>`}</section>`);
}

// ----- bookmarks & search -----
function viewBookmarks() {
  const b = Object.entries(S().bookmarks).filter(([, v]) => v.on);
  setMain(`<h1>Bookmarks</h1>${b.length ? `<ul>${b.map(([k, v]) => `<li><a href="#/${k.replace("day-", "day/")}">${esc(v.label)}</a></li>`).join("")}</ul>` : `<p class="muted">Use the 🔖 button on any lesson.</p>`}`);
}
function viewSearch(q) {
  q = (q || "").trim().toLowerCase();
  const strip = (h) => h.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");
  const hits = [];
  for (const d of OUTLINE) {
    if (`${d.title} ${d.topics.join(" ")}`.toLowerCase().includes(q)) hits.push({ href: `#/day/${d.day}`, title: `Day ${d.day}: ${d.title}`, snip: d.topics.join(" · ") });
    const day = DAYS[d.day]; if (!day) continue;
    for (const sec of day.learn) { const text = strip(sec.html); const i = text.toLowerCase().indexOf(q);
      if (i >= 0 || sec.title.toLowerCase().includes(q)) hits.push({ href: `#/day/${d.day}/learn`, title: `Day ${d.day} › ${strip(sec.title)}`, snip: i >= 0 ? "…" + text.slice(Math.max(0, i - 60), i + 90) + "…" : "" }); }
  }
  setMain(`<h1>Search: “${esc(q)}”</h1>${q.length < 2 ? `<p class="muted">Type at least 2 letters.</p>` : hits.length ? hits.slice(0, 50).map(h => `<div class="card"><a href="${h.href}"><b>${esc(h.title)}</b></a><div class="small muted">${esc(h.snip)}</div></div>`).join("") : `<p class="muted">No results.</p>`}`);
}

// ----- install helpers -----
// iPadOS reports itself as a Mac, so also check for a touch screen.
const isIOS = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
const isInstalled = () => matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;

// ----- settings -----
function viewSettings(section) {
  const s = S(), cfg = Sync.config(), ses = Sync.session();
  setMain(`<h1>Settings, sync & backup</h1>
  <section class="block"><h2>Appearance & schedule</h2>
    <div class="grid g2"><label>Theme<select id="themeSel"><option value="auto">Match device</option><option value="light">Light</option><option value="dark">Dark</option></select></label>
    <label>Course start date (Day 1)<input type="date" id="startDate" value="${s.settings.startDate}"></label></div>
    <p class="small muted">Weekdays: 3 h · weekends: 5 h. Changing the start date moves all the planned dates. Your progress is kept.</p></section>

  <section class="block" id="sec-install"><h2>📱 Install on your phone</h2>
    ${isInstalled() ? `<p class="callout good">✅ You're using the installed app.</p>` : ""}
    <div class="grid g2">
      <div><b>iPhone / iPad</b><ol class="small">
        <li>Open this site in <b>Safari</b></li>
        <li>Tap <b>Share</b> (the square with an arrow ⬆, bottom bar; on newer iOS tap <b>⋯</b> first)</li>
        <li>Scroll down → <b>Add to Home Screen</b> (not listed? tap <b>Edit Actions…</b> at the bottom)</li>
        <li>Tap <b>Add</b>, then open the course from the ◆ icon</li></ol>
        <p class="tiny muted">Chrome on iPhone: Share icon at the top right of the address bar → Add to Home Screen.</p></div>
      <div><b>Android</b><ol class="small"><li>Open in <b>Chrome</b></li><li>Tap <b>⋮</b> (top right)</li><li><b>Add to Home screen</b> / <b>Install app</b></li></ol></div>
    </div>
    <div class="callout warn small"><b>iPhone note:</b> the Home Screen app keeps its <b>own</b> progress, separate from the Safari tab. Pick one (the Home Screen app is best) and always use that one. To move progress between devices, use Export/Import below or set up sync.</div>
    ${isIOS() && !isInstalled() ? `<div class="row"><button class="ghost small" id="hideInstall">Don't show the install reminder on the dashboard</button></div>` : ""}
  </section>

  <section class="block"><h2>Offline use</h2>
    <p>Lessons, quizzes, notes and progress work offline once this site has been opened online. Python labs need a one-time download (about 15–25 MB).</p>
    <div class="row"><button class="primary" id="pyWarm">⬇ Prepare Python for offline labs</button><span class="small muted" id="pyMsg">${esc(Lab.pyStatus.msg)}</span></div>
    <p class="small muted">Offline cache: <span id="swMsg">checking…</span></p></section>

  <section class="block"><h2>Phone ↔ laptop sync <span class="tag online">Needs internet · your free Supabase project</span></h2>
    <p class="small">Status: <b>${esc(Sync.status.message)}</b>${ses ? ` · signed in as ${esc(ses.email || "")}` : ""}</p>
    <details ${cfg ? "" : "open"}><summary><b>1. Connect your Supabase project</b> (one-time; see README › Sync setup)</summary>
      <div class="grid g2" style="margin-top:8px"><label>Project URL<input type="url" id="sbUrl" placeholder="https://xxxx.supabase.co" value="${esc(cfg?.url || "")}"></label>
      <label>anon public key<input type="text" id="sbKey" placeholder="eyJ…" value="${esc(cfg?.anonKey || "")}"></label></div>
      <div class="row"><button id="sbSave">Save connection</button>${cfg ? `<button class="danger" id="sbForget">Disconnect</button>` : ""}</div></details>
    ${cfg ? `<div style="margin-top:10px"><b>2. ${ses ? "Signed in" : "Sign in (use the same account on phone and laptop)"}</b>
      ${ses ? `<div class="row"><button class="primary" id="syncNow">⟳ Sync now</button><button id="sbOut">Sign out</button></div>` :
      `<div class="grid g2" style="margin-top:8px"><input type="email" id="sbEmail" placeholder="email" autocomplete="username"><input type="password" id="sbPass" placeholder="password (min 6 chars)" autocomplete="current-password"></div>
      <div class="row"><button class="primary" id="sbIn">Sign in</button><button id="sbUp">Create account</button></div>`}</div>` : ""}
    <p class="small muted">How conflicts are handled: each item (a note, a lab, a quiz) keeps the most recently changed version. Quiz attempts and lab runs from both devices are combined, a lab you passed on either device stays passed, and study time keeps the higher number. Your password is never stored on the device.</p></section>

  <section class="block"><h2>Backup & restore</h2>
    <div class="row"><button class="primary" id="expBtn">⬇ Export progress (JSON)</button>
      <label class="small"><input type="file" id="impFile" accept="application/json,.json" hidden><span class="pill" style="cursor:pointer" onclick="document.getElementById('impFile').click()">⬆ Import backup…</span></label></div>
    <p class="small muted">Importing <b>merges</b> the backup into your current progress (nothing is lost). Export weekly and keep the file in Google Drive or email it to yourself.</p>
    <p class="small muted">Storage: ${Store.saveStatus.backend === "indexeddb" ? "IndexedDB (survives browser restarts)" : "⚠ localStorage fallback: private browsing may delete it"}.</p></section>

  <section class="block"><h2>Danger zone</h2>
    <p class="small">Reset deletes all progress <b>on this device</b> (export first!). Synced data in Supabase is not touched.</p>
    <div class="row"><input type="text" id="resetTxt" placeholder='type RESET' style="max-width:180px"><button class="danger" id="resetBtn">Reset all progress</button></div></section>`);
  $("#hideInstall")?.addEventListener("click", () => { localStorage.setItem("z2a-hide-install", "1"); toast("Reminder hidden"); });
  if (section === "install") setTimeout(() => $("#sec-install")?.scrollIntoView(), 30);
  $("#themeSel").value = localStorage.getItem("z2a-theme") || "auto";
  $("#themeSel").onchange = (e) => { setTheme(e.target.value); };
  $("#startDate").onchange = (e) => { if (!e.target.value) return; const now = new Date().toISOString(); Store.update(st => ({ ...st, settings: { ...st.settings, u: now, startDate: e.target.value } })); toast("Start date updated"); };
  $("#pyWarm").onclick = async () => { $("#pyMsg").textContent = "Downloading Python…"; const r = await Lab.warmup(); $("#pyMsg").textContent = r.type === "ready" ? Lab.pyStatus.msg : `Failed: ${r.msg}`; };
  swInfo().then(t => { const el = $("#swMsg"); if (el) el.textContent = t; });
  $("#sbSave").onclick = () => { try { Sync.saveConfig($("#sbUrl").value, $("#sbKey").value); toast("Connection saved"); viewSettings(); } catch (e) { toast(e.message, 5000); } };
  $("#sbForget")?.addEventListener("click", () => { if (confirm("Disconnect sync on this device? Your local progress stays.")) { Sync.forget(); viewSettings(); } });
  $("#sbIn")?.addEventListener("click", async () => { try { toast(await Sync.signIn($("#sbEmail").value.trim(), $("#sbPass").value)); viewSettings(); } catch (e) { toast(e.message, 6000); } });
  $("#sbUp")?.addEventListener("click", async () => { try { toast(await Sync.signUp($("#sbEmail").value.trim(), $("#sbPass").value), 6000); viewSettings(); } catch (e) { toast(e.message, 6000); } });
  $("#sbOut")?.addEventListener("click", () => { Sync.signOut(); viewSettings(); });
  $("#syncNow")?.addEventListener("click", async () => { await Sync.syncNow(); viewSettings(); });
  $("#expBtn").onclick = () => {
    const blob = new Blob([C.exportPayload(S())], { type: "application/json" });
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = `zero-to-ai-agent-progress-${today()}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    toast("Backup file downloaded");
  };
  $("#impFile").onchange = async (e) => { const f = e.target.files[0]; if (!f) return;
    try { const incoming = C.parseImport(await f.text()); const ok = await Store.replace(C.mergeState(S(), incoming)); toast(ok ? "Backup merged into your progress ✓" : "Imported, but saving failed. See the badge at the top.", 4000); renderSidebar(); }
    catch (err) { toast(err.message, 5000); } };
  $("#resetBtn").onclick = async () => { if ($("#resetTxt").value !== "RESET") { toast('Type RESET (capitals) to confirm'); return; }
    if (!confirm("Last check: delete all progress on this device? This cannot be undone.")) return;
    await Store.wipe(); toast("Progress reset"); location.hash = "#/"; };
}
async function swInfo() {
  if (!("serviceWorker" in navigator)) return "not supported in this browser";
  if (location.protocol === "file:") return "unavailable when opened as a file. Use start.bat or the website link";
  const reg = await navigator.serviceWorker.getRegistration(); if (!reg) return "installing…";
  try { const keys = await caches.keys(); return keys.length ? `ready (${keys.join(", ")})` : "installing…"; } catch { return "ready"; }
}

function viewNotFound() { setMain(`<h1>Not found</h1><p><a href="#/">Back to the dashboard</a></p>`); }

// ---------- 5. router & boot ----------
function route() {
  document.body.classList.remove("menu-open"); $("#menuBtn")?.setAttribute("aria-expanded", "false");
  const h = location.hash.replace(/^#\/?/, "");
  const [a, b, c] = h.split("/");
  if (!a) viewDashboard();
  else if (a === "continue") { const cur = C.plan(S(), OUTLINE, today()).current || 40; location.replace(`#/day/${cur}`); return; }
  else if (a === "day") viewDay(Number(b), c);
  else if (a === "diagnostic") viewDiagnostic();
  else if (a === "revision") viewRevision(b ? decodeURIComponent(b) : null);
  else if (a === "interview") viewInterview();
  else if (a === "projects") viewProjects();
  else if (a === "progress") viewProgress();
  else if (a === "bookmarks") viewBookmarks();
  else if (a === "settings") viewSettings(b);
  else if (a === "search") viewSearch(decodeURIComponent(b || ""));
  else viewNotFound();
  renderSidebar();
}
function setTheme(t) {
  localStorage.setItem("z2a-theme", t);
  document.documentElement.dataset.theme = t === "auto" ? (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light") : t;
}
function addCopyButtons(root) {
  $$("pre", root).forEach(p => { if ($(".copy", p)) return; const b = document.createElement("button"); b.className = "copy"; b.textContent = "Copy";
    b.onclick = async () => { const text = p.innerText.replace(/^Copy\n?/, "").replace(/\nCopy$/, "").replace(/^PS> /gm, ""); try { await navigator.clipboard.writeText(text.replace(/Copy$/, "").trim()); b.textContent = "Copied"; } catch { b.textContent = "Select & Ctrl+C"; } setTimeout(() => b.textContent = "Copy", 1500); };
    p.appendChild(b); });
}

// Study-time tracking: counts 15 s ticks while the page is visible and you've interacted in the last 2 minutes.
let lastInteract = Date.now();
["pointerdown", "keydown", "scroll", "touchstart"].forEach(ev => addEventListener(ev, () => lastInteract = Date.now(), { passive: true }));
setInterval(() => {
  if (document.visibilityState !== "visible" || Date.now() - lastInteract > 120_000) return;
  Store.update(s => C.addActivity(s, 15, today()), { silent: true });
}, 15_000);

async function boot() {
  await Store.load();
  await Store.persist(); // proves storage works (the badge shows the real result)
  await loadContent();
  Store.subscribe(() => renderSidebar());
  document.addEventListener("z2a:saved", renderBadges);
  document.addEventListener("z2a:sync", () => { renderBadges(); if (location.hash.startsWith("#/settings")) {/* status text refreshes on next open */} });
  addEventListener("online", renderBadges); addEventListener("offline", renderBadges);
  $("#themeBtn").onclick = () => setTheme(document.documentElement.dataset.theme === "dark" ? "light" : "dark");
  $("#menuBtn").onclick = () => { const open = document.body.classList.toggle("menu-open"); $("#menuBtn").setAttribute("aria-expanded", String(open)); };
  $("#scrim").onclick = () => document.body.classList.remove("menu-open");
  let st; $("#searchBox").oninput = (e) => { clearTimeout(st); st = setTimeout(() => { location.hash = `#/search/${encodeURIComponent(e.target.value)}`; }, 300); };
  addEventListener("hashchange", route);
  Sync.start();
  renderBadges();
  route();
  if ("serviceWorker" in navigator && location.protocol !== "file:") {
    const hadController = !!navigator.serviceWorker.controller;
    navigator.serviceWorker.register("sw.js").catch(e => console.warn("SW failed", e));
    // A new version of the course was downloaded in the background:
    navigator.serviceWorker.addEventListener("controllerchange", () => { if (hadController) toast("📦 Course updated: reload the page to see the newest lessons.", 8000); });
  }
}
boot().catch(e => { main().innerHTML = `<div class="callout bad"><b>The course failed to start.</b><br>${esc(e.message)}<br><span class="small">If you opened index.html directly, use start.bat instead (browsers block modules on file://).</span></div>`; console.error(e); });
export { highlightPy };
