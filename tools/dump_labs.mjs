// Prints every built day's labs + quizzes as JSON (used by tools/check_labs.py).
import { OUTLINE } from "../site/content/outline.js";
const out = [];
for (const d of OUTLINE.filter(x => x.built)) {
  const n = String(d.day).padStart(2, "0");
  let day;
  try { day = (await import(`../site/content/days/day${n}.js`)).default; }
  catch (e) { if (e.code === "ERR_MODULE_NOT_FOUND") { console.error(`day ${d.day}: file not written yet`); continue; } throw e; }
  out.push({ day: d.day, labs: day.labs || [], quiz: day.quiz || [], weekly: day.weekly || null, interview: day.interview || null, walkthrough: day.walkthrough || null });
}
process.stdout.write(JSON.stringify(out));
