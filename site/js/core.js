// core.js: pure logic with no browser APIs, so it can be unit-tested with `node --test`.
// Every function takes data in and returns data out.

export const STATE_VERSION = 2;
export const COURSE_START = "2026-12-23";
export const TOTAL_DAYS = 40;
export const MASTERY_QUIZ_PCT = 80;
export const MASTERY_INTERVIEW = 8;
export const REVISION_OFFSETS = [1, 3, 7];

// ---------- dates (always local calendar dates as "YYYY-MM-DD") ----------
export function dateKey(d = new Date()) {
  const y = d.getFullYear(), m = String(d.getMonth() + 1).padStart(2, "0"), day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}
export function parseKey(k) { const [y, m, d] = k.split("-").map(Number); return new Date(y, m - 1, d); }
export function addDays(k, n) { const d = parseKey(k); d.setDate(d.getDate() + n); return dateKey(d); }
export function diffDays(a, b) { return Math.round((parseKey(b) - parseKey(a)) / 86400000); } // b - a
export function isWeekend(k) { const w = parseKey(k).getDay(); return w === 0 || w === 6; }
export function plannedDate(startDate, dayNum) { return addDays(startDate, dayNum - 1); }
export function hoursFor(k) { return isWeekend(k) ? 5 : 3; }

// ---------- state ----------
export function emptyState(now = new Date().toISOString()) {
  return {
    schemaVersion: STATE_VERSION,
    createdAt: now,
    settings: { u: now, startDate: COURSE_START, theme: "auto" },
    days: {},        // "1": {u, status, sections:{watch:true}, startedAt, completedAt}
    quizzes: {},     // id: {u, attempts:[{at,correct,total,pct,wrongTags}], best}
    labs: {},        // id: {u, code, runs:[{at,passed,total}], passedAt, hints, solutionSeen}
    interviews: {},  // id: {u, answer, rubric:[bool], score, at}
    notes: {},       // dayId: {u, text}
    bookmarks: {},   // key: {u, on, label}
    revision: {},    // id: {u, dayId, due, doneAt}
    activity: {},    // "YYYY-MM-DD": seconds
    projects: {},    // "p1-m1": {u, done, at}
    diagnostic: null // {u, at, byArea:{area:score10}, pct}
  };
}

// Migrations: each entry upgrades from version N to N+1. Never delete user data.
const MIGRATIONS = {
  // v1 kept bookmarks as an array of strings; v2 uses a map so deletions can sync.
  1: (s) => {
    const bm = {};
    if (Array.isArray(s.bookmarks)) for (const k of s.bookmarks) bm[k] = { u: s.createdAt || new Date(0).toISOString(), on: true, label: k };
    else Object.assign(bm, s.bookmarks || {});
    return { ...s, bookmarks: bm, schemaVersion: 2 };
  },
};
export function migrate(input) {
  if (!input || typeof input !== "object") return emptyState();
  let s = { ...input };
  let v = Number(s.schemaVersion || 1);
  if (v > STATE_VERSION) throw new Error(`This backup is from a newer version of the course (v${v}). Update the website first.`);
  while (v < STATE_VERSION) { s = MIGRATIONS[v](s); v = s.schemaVersion; }
  const base = emptyState(s.createdAt);
  for (const k of Object.keys(base)) if (s[k] === undefined) s[k] = base[k];
  s.settings = { ...base.settings, ...s.settings };
  return s;
}

// ---------- quiz scoring ----------
// questions: [{id, a (correct index), tag}], answers: {id: chosenIndex}
export function scoreQuiz(questions, answers) {
  let correct = 0; const wrongTags = []; const perQuestion = {};
  for (const q of questions) {
    const chosen = answers[q.id];
    const ok = chosen !== undefined && chosen !== null && Number(chosen) === q.a;
    perQuestion[q.id] = ok;
    if (ok) correct++; else if (q.tag) wrongTags.push(q.tag);
  }
  const total = questions.length;
  const answered = questions.filter(q => answers[q.id] !== undefined && answers[q.id] !== null).length;
  return { correct, total, answered, pct: total ? Math.round(correct / total * 100) : 0, wrongTags, perQuestion };
}
export function recordQuizAttempt(state, quizId, result, now = new Date().toISOString()) {
  const prev = state.quizzes[quizId] || { attempts: [], best: 0 };
  const attempt = { at: now, correct: result.correct, total: result.total, pct: result.pct, wrongTags: result.wrongTags };
  return { ...state, quizzes: { ...state.quizzes, [quizId]: { u: now, attempts: [...prev.attempts, attempt], best: Math.max(prev.best || 0, result.pct) } } };
}

// ---------- lesson completion ----------
// Returns criteria [{label, ok}] for a day given its content definition.
export function lessonCriteria(day, state) {
  const ds = state.days[day.day] || {};
  const c = [];
  c.push({ label: "Watched the video (or read the lesson) and marked it done", ok: !!(ds.sections?.watch || ds.sections?.learn) });
  const labs = (day.labs || []).filter(l => l.required !== false);
  for (const l of labs) c.push({ label: `${l.kind === "debug" ? "Debug lab" : "Lab"}: “${l.title}” passes all tests`, ok: !!state.labs[l.id]?.passedAt });
  if (day.quiz?.length) c.push({ label: `Quiz ≥ ${MASTERY_QUIZ_PCT}%`, ok: (state.quizzes[`d${day.day}`]?.best || 0) >= MASTERY_QUIZ_PCT });
  if (day.interview) c.push({ label: `Interview answer self-scored ≥ ${MASTERY_INTERVIEW}/10`, ok: (state.interviews[`d${day.day}`]?.score || 0) >= MASTERY_INTERVIEW });
  if (day.weekly) c.push({ label: `${day.weekly.title} ≥ ${day.weekly.pass}%`, ok: (state.quizzes[day.weekly.id]?.best || 0) >= day.weekly.pass });
  for (const t of day.extraChecks || []) c.push({ label: t.label, ok: !!ds.sections?.[t.id] });
  return c;
}
export function lessonStatus(day, state) {
  const ds = state.days[day.day];
  if (!ds) return "not_started";
  const crit = lessonCriteria(day, state);
  if (crit.length && crit.every(x => x.ok)) return "mastered";
  return "in_progress";
}

// ---------- activity / streak ----------
export function addActivity(state, seconds, k = dateKey()) {
  return { ...state, activity: { ...state.activity, [k]: (state.activity[k] || 0) + seconds } };
}
// A day counts towards the streak with >= 10 minutes of active study.
export function streak(activity, today = dateKey(), minSeconds = 600) {
  let n = 0, k = today;
  if ((activity[k] || 0) < minSeconds) k = addDays(k, -1); // today not done yet does not break the streak
  while ((activity[k] || 0) >= minSeconds) { n++; k = addDays(k, -1); }
  return n;
}
export function totalSeconds(activity) { return Object.values(activity).reduce((a, b) => a + b, 0); }

// ---------- spaced revision ----------
export function scheduleRevision(state, dayId, fromDate = dateKey(), now = new Date().toISOString()) {
  const rev = { ...state.revision };
  for (const off of REVISION_OFFSETS) {
    const id = `d${dayId}+${off}`;
    if (!rev[id]) rev[id] = { u: now, dayId, offset: off, due: addDays(fromDate, off), doneAt: null };
  }
  return { ...state, revision: rev };
}
export function dueRevisions(state, today = dateKey()) {
  return Object.entries(state.revision).filter(([, r]) => !r.doneAt && r.due <= today)
    .map(([id, r]) => ({ id, ...r })).sort((a, b) => a.due.localeCompare(b.due));
}

// ---------- weak topics ----------
// A tag is weak when, across each quiz's LATEST attempt, it was answered wrong and its accuracy is < 70%.
export function weakTopics(state, quizBank) {
  const stats = {};
  for (const [qid, rec] of Object.entries(state.quizzes)) {
    const last = rec.attempts?.[rec.attempts.length - 1]; if (!last) continue;
    const qs = quizBank[qid] || [];
    const wrong = {}; for (const t of last.wrongTags || []) wrong[t] = (wrong[t] || 0) + 1;
    const totals = {}; for (const q of qs) if (q.tag) totals[q.tag] = (totals[q.tag] || 0) + 1;
    for (const [t, n] of Object.entries(totals)) {
      stats[t] = stats[t] || { right: 0, total: 0 };
      stats[t].total += n;
      stats[t].right += n - Math.min(n, wrong[t] || 0);
    }
  }
  return Object.entries(stats).map(([tag, s]) => ({ tag, acc: Math.round(s.right / s.total * 100), total: s.total }))
    .filter(x => x.acc < 70).sort((a, b) => a.acc - b.acc);
}

// ---------- skill scores (0–10) for a day ----------
export function skillScores(day, state) {
  const quiz = state.quizzes[`d${day.day}`]?.best;
  const labs = (day.labs || []).filter(l => l.kind !== "debug");
  const dbg = (day.labs || []).filter(l => l.kind === "debug");
  const frac = (arr) => arr.length ? arr.filter(l => state.labs[l.id]?.passedAt).length / arr.length : null;
  const iv = state.interviews[`d${day.day}`]?.score;
  const r = (x) => x === null || x === undefined ? null : Math.round(x * 10) / 10;
  return {
    concept: quiz === undefined ? null : r(quiz / 10),
    coding: frac(labs) === null ? null : r(frac(labs) * 10),
    debugging: frac(dbg) === null ? null : r(frac(dbg) * 10),
    interview: iv === undefined ? null : r(iv),
  };
}
export function interviewReadiness(state, totalDays = TOTAL_DAYS) {
  const scores = Object.values(state.interviews).map(x => x.score || 0);
  if (!scores.length) return 0;
  const avg = scores.reduce((a, b) => a + b, 0) / scores.length; // 0–10
  const coverage = Math.min(1, scores.length / totalDays);
  return Math.round(avg * 10 * coverage); // % of course-wide readiness
}

// ---------- schedule / missed days ----------
// The "current" lesson is the first lesson not mastered. If you're behind the calendar,
// we re-plan one lesson per day from today; nothing is doubled up.
export function plan(state, outline, today = dateKey()) {
  const start = state.settings.startDate || COURSE_START;
  const calendarDay = Math.min(TOTAL_DAYS, Math.max(1, diffDays(start, today) + 1));
  const notStarted = diffDays(start, today) < 0;
  const done = outline.filter(d => state.days[d.day]?.status === "mastered").map(d => d.day);
  const current = outline.find(d => state.days[d.day]?.status !== "mastered")?.day || null;
  const behind = current && !notStarted ? Math.max(0, calendarDay - current) : 0;
  const remaining = current ? TOTAL_DAYS - current + 1 : 0;
  const finish = current ? addDays(notStarted ? start : today, remaining - 1) : today;
  return { calendarDay, notStarted, current, done: done.length, behind, finish, daysLeftOnCalendar: Math.max(0, diffDays(today, addDays(start, TOTAL_DAYS - 1))) };
}

// ---------- sync merge ----------
// Merge two states record by record. The newer `u` wins for each record; histories are unioned
// so an attempt made on the phone is never lost when the laptop syncs.
function newer(a, b) { return (a?.u || "") >= (b?.u || "") ? a : b; }
function unionBy(a = [], b = [], key) {
  const m = new Map(); for (const x of [...a, ...b]) m.set(x[key], x);
  return [...m.values()].sort((x, y) => String(x[key]).localeCompare(String(y[key])));
}
function mergeMap(a = {}, b = {}, fn) {
  const out = {}; for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) out[k] = fn(a[k], b[k]); return out;
}
export function mergeState(local, remote) {
  if (!remote) return local; if (!local) return remote;
  const L = migrate(local), R = migrate(remote);
  const pick = (x, y) => (!x ? y : !y ? x : newer(x, y));
  return {
    ...L,
    schemaVersion: STATE_VERSION,
    createdAt: (L.createdAt || "") < (R.createdAt || "") ? L.createdAt : R.createdAt,
    settings: newer(L.settings, R.settings),
    days: mergeMap(L.days, R.days, (x, y) => {
      if (!x || !y) return x || y;
      const n = newer(x, y);
      return { ...n, sections: { ...(x.sections || {}), ...(y.sections || {}), ...(n.sections || {}) },
        startedAt: [x.startedAt, y.startedAt].filter(Boolean).sort()[0] || null };
    }),
    quizzes: mergeMap(L.quizzes, R.quizzes, (x, y) => {
      if (!x || !y) return x || y;
      const attempts = unionBy(x.attempts, y.attempts, "at");
      return { u: newer(x, y).u, attempts, best: Math.max(x.best || 0, y.best || 0) };
    }),
    labs: mergeMap(L.labs, R.labs, (x, y) => {
      if (!x || !y) return x || y;
      const n = newer(x, y);
      return { ...n, runs: unionBy(x.runs, y.runs, "at"), passedAt: [x.passedAt, y.passedAt].filter(Boolean).sort()[0] || null,
        hints: Math.max(x.hints || 0, y.hints || 0), solutionSeen: !!(x.solutionSeen || y.solutionSeen) };
    }),
    interviews: mergeMap(L.interviews, R.interviews, pick),
    notes: mergeMap(L.notes, R.notes, pick),
    bookmarks: mergeMap(L.bookmarks, R.bookmarks, pick),
    revision: mergeMap(L.revision, R.revision, (x, y) => {
      if (!x || !y) return x || y;
      const n = newer(x, y); return { ...n, doneAt: x.doneAt || y.doneAt || null };
    }),
    activity: mergeMap(L.activity, R.activity, (x, y) => Math.max(x || 0, y || 0)),
    projects: mergeMap(L.projects, R.projects, pick),
    diagnostic: pick(L.diagnostic, R.diagnostic),
  };
}

// ---------- export / import ----------
export function exportPayload(state, now = new Date().toISOString()) {
  return JSON.stringify({ app: "zero-to-ai-agent", exportedAt: now, state }, null, 2);
}
export function parseImport(text) {
  let obj; try { obj = JSON.parse(text); } catch { throw new Error("That file is not valid JSON."); }
  if (!obj || obj.app !== "zero-to-ai-agent" || !obj.state) throw new Error("That file is not a Zero to AI Agent backup.");
  return migrate(obj.state);
}
