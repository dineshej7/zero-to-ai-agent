// Run with:  node --test tests/
import test from "node:test";
import assert from "node:assert/strict";
import * as C from "../site/js/core.js";

test("dates: planned dates and weekends", () => {
  assert.equal(C.plannedDate("2026-12-23", 1), "2026-12-23");
  assert.equal(C.plannedDate("2026-12-23", 40), "2027-01-31");
  assert.equal(C.isWeekend("2026-12-26"), true);   // Saturday
  assert.equal(C.isWeekend("2026-12-28"), false);  // Monday
  assert.equal(C.hoursFor("2026-12-27"), 5);
  assert.equal(C.hoursFor("2026-12-23"), 3);
});

test("quiz scoring: correct count, pct, wrong tags, unanswered", () => {
  const qs = [{ id: "a", a: 1, tag: "lists" }, { id: "b", a: 0, tag: "dicts" }, { id: "c", a: 2, tag: "lists" }];
  const r = C.scoreQuiz(qs, { a: 1, b: 3 });
  assert.equal(r.correct, 1); assert.equal(r.total, 3); assert.equal(r.answered, 2);
  assert.equal(r.pct, 33); assert.deepEqual(r.wrongTags, ["dicts", "lists"]);
  assert.equal(C.scoreQuiz(qs, { a: 1, b: 0, c: 2 }).pct, 100);
  assert.equal(C.scoreQuiz(qs, { a: "1", b: 0, c: 2 }).pct, 100, "string answers from radio inputs still score");
});

test("quiz attempts accumulate and keep best score", () => {
  let s = C.emptyState("2026-12-23T00:00:00.000Z");
  s = C.recordQuizAttempt(s, "d1", { correct: 2, total: 5, pct: 40, wrongTags: ["x"] }, "2026-12-23T10:00:00.000Z");
  s = C.recordQuizAttempt(s, "d1", { correct: 5, total: 5, pct: 100, wrongTags: [] }, "2026-12-23T11:00:00.000Z");
  s = C.recordQuizAttempt(s, "d1", { correct: 3, total: 5, pct: 60, wrongTags: [] }, "2026-12-23T12:00:00.000Z");
  assert.equal(s.quizzes.d1.attempts.length, 3);
  assert.equal(s.quizzes.d1.best, 100);
});

test("lesson criteria: mastered only with labs + quiz + interview", () => {
  const day = { day: 1, labs: [{ id: "d1-l1", title: "L1" }, { id: "d1-dbg", title: "D", kind: "debug" }], quiz: [{}], interview: {} };
  let s = C.emptyState();
  s.days[1] = { u: "x", status: "in_progress", sections: { watch: true } };
  assert.equal(C.lessonStatus(day, s), "in_progress");
  s.labs["d1-l1"] = { passedAt: "t" }; s.labs["d1-dbg"] = { passedAt: "t" };
  s.quizzes.d1 = { best: 80, attempts: [] };
  assert.equal(C.lessonStatus(day, s), "in_progress", "interview still missing");
  s.interviews.d1 = { score: 7 };
  assert.equal(C.lessonStatus(day, s), "in_progress", "7/10 is below the 8/10 target");
  s.interviews.d1 = { score: 8 };
  assert.equal(C.lessonStatus(day, s), "mastered");
  s.quizzes.d1.best = 79;
  assert.equal(C.lessonStatus(day, s), "in_progress", "quiz below 80%");
});

test("not opening a lesson means not started", () => {
  assert.equal(C.lessonStatus({ day: 2, labs: [] }, C.emptyState()), "not_started");
});

test("streak counts consecutive days with >= 10 min, today optional", () => {
  const act = { "2026-12-23": 700, "2026-12-24": 3600, "2026-12-25": 100 };
  assert.equal(C.streak(act, "2026-12-25"), 2, "today under 10 min doesn't break it yet");
  assert.equal(C.streak(act, "2026-12-26"), 0, "a missed day breaks it");
  assert.equal(C.streak({ ...act, "2026-12-25": 900 }, "2026-12-25"), 3);
});

test("revision is scheduled at +1, +3, +7 days and is idempotent", () => {
  let s = C.scheduleRevision(C.emptyState(), 1, "2026-12-23");
  s = C.scheduleRevision(s, 1, "2026-12-30");
  assert.deepEqual(Object.values(s.revision).map(r => r.due).sort(), ["2026-12-24", "2026-12-26", "2026-12-30"]);
  assert.equal(C.dueRevisions(s, "2026-12-26").length, 2);
  assert.equal(C.dueRevisions(s, "2026-12-23").length, 0);
});

test("weak topics come from the latest quiz attempt", () => {
  const bank = { d1: [{ id: "a", tag: "loops" }, { id: "b", tag: "loops" }, { id: "c", tag: "strings" }] };
  const s = C.emptyState();
  s.quizzes.d1 = { best: 33, attempts: [{ wrongTags: ["loops", "loops"] }] };
  const w = C.weakTopics(s, bank);
  assert.equal(w.length, 1); assert.equal(w[0].tag, "loops"); assert.equal(w[0].acc, 0);
  s.quizzes.d1.attempts.push({ wrongTags: [] });
  assert.equal(C.weakTopics(s, bank).length, 0, "fixed after a better retry");
});

test("plan: behind schedule re-plans from today without doubling", () => {
  const outline = Array.from({ length: 40 }, (_, i) => ({ day: i + 1 }));
  const s = C.emptyState();
  s.days[1] = { status: "mastered" }; s.days[2] = { status: "mastered" };
  const p = C.plan(s, outline, "2026-12-27"); // calendar day 5, current lesson 3
  assert.equal(p.calendarDay, 5); assert.equal(p.current, 3); assert.equal(p.behind, 2);
  assert.equal(p.finish, "2027-02-02", "38 remaining lessons, one per day from today");
  const early = C.plan(C.emptyState(), outline, "2026-12-20");
  assert.equal(early.notStarted, true); assert.equal(early.behind, 0); assert.equal(early.finish, "2027-01-31");
});

test("merge: newer record wins, histories are unioned, nothing is lost", () => {
  const a = C.emptyState("2026-12-23T00:00:00.000Z"), b = C.emptyState("2026-12-23T00:00:00.000Z");
  a.notes[1] = { u: "2026-12-23T10:00:00Z", text: "laptop note" };
  b.notes[1] = { u: "2026-12-23T11:00:00Z", text: "phone note (newer)" };
  a.quizzes.d1 = { u: "2026-12-23T09:00:00Z", best: 60, attempts: [{ at: "2026-12-23T09:00:00Z", pct: 60 }] };
  b.quizzes.d1 = { u: "2026-12-23T12:00:00Z", best: 100, attempts: [{ at: "2026-12-23T12:00:00Z", pct: 100 }] };
  a.activity["2026-12-23"] = 1200; b.activity["2026-12-23"] = 900; b.activity["2026-12-24"] = 300;
  a.labs["d1-l1"] = { u: "2026-12-23T13:00:00Z", code: "new code", passedAt: null, runs: [{ at: "r2" }] };
  b.labs["d1-l1"] = { u: "2026-12-23T08:00:00Z", code: "old code", passedAt: "2026-12-23T08:00:00Z", runs: [{ at: "r1" }] };
  b.revision["d1+1"] = { u: "1", due: "2026-12-24", doneAt: "2026-12-24T08:00:00Z" };
  a.revision["d1+1"] = { u: "2", due: "2026-12-24", doneAt: null };
  const m = C.mergeState(a, b);
  assert.equal(m.notes[1].text, "phone note (newer)");
  assert.equal(m.quizzes.d1.attempts.length, 2); assert.equal(m.quizzes.d1.best, 100);
  assert.deepEqual(m.activity, { "2026-12-23": 1200, "2026-12-24": 300 });
  assert.equal(m.labs["d1-l1"].code, "new code", "newest code kept");
  assert.equal(m.labs["d1-l1"].passedAt, "2026-12-23T08:00:00Z", "a pass is never lost");
  assert.equal(m.labs["d1-l1"].runs.length, 2);
  assert.equal(m.revision["d1+1"].doneAt, "2026-12-24T08:00:00Z", "done on any device = done");
  assert.deepEqual(C.mergeState(a, b), C.mergeState(a, b), "deterministic");
});

test("migration v1 -> v2 keeps bookmarks and fills missing fields", () => {
  const v1 = { schemaVersion: 1, createdAt: "2026-12-23T00:00:00Z", bookmarks: ["day-3#lists"], notes: { 1: { u: "x", text: "hi" } } };
  const m = C.migrate(v1);
  assert.equal(m.schemaVersion, C.STATE_VERSION);
  assert.equal(m.bookmarks["day-3#lists"].on, true);
  assert.equal(m.notes[1].text, "hi");
  assert.deepEqual(m.activity, {});
  assert.throws(() => C.migrate({ schemaVersion: 99 }), /newer version/);
});

test("export/import round trip and bad files rejected", () => {
  const s = C.emptyState(); s.notes[2] = { u: "t", text: "remember zip()" };
  const back = C.parseImport(C.exportPayload(s));
  assert.equal(back.notes[2].text, "remember zip()");
  assert.throws(() => C.parseImport("{nope"), /not valid JSON/);
  assert.throws(() => C.parseImport('{"hello":1}'), /not a Zero to AI Agent backup/);
});

test("interview readiness scales with coverage", () => {
  const s = C.emptyState();
  assert.equal(C.interviewReadiness(s), 0);
  s.interviews.d1 = { score: 10 }; s.interviews.d2 = { score: 8 };
  assert.equal(C.interviewReadiness(s, 40), 5); // avg 9 -> 90% * 2/40
});
