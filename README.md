# Zero to AI Agent: 40-Day GenAI Engineer Course

**Live site:** https://dineshej7.github.io/zero-to-ai-agent/ (install it on your phone: Chrome → ⋮ → *Add to Home screen*)

A practice-first course website that works **offline**, on **laptop and phone**, with progress saved on your device and optional automatic sync.

- **Plan:** Day 1 = Wed 23 Dec 2026 → Day 40 = Sun 31 Jan 2027. Weekdays 3 h (1 h watch · 1 h learn · 1 h practice), weekends 5 h.
- **Built so far:** the website plus **Days 1–9 in full** (videos, lessons, labs, quizzes, interview questions, weekly test 1, Project 1 spec). Days 10–40 appear as an outline, and each gets its full lesson before you reach it.
- **Design docs:** the course blueprint and research notes are kept on the author's machine (not published).

---

## 1. Start it on Windows (laptop)

1. Double-click **`start.bat`**. It starts a small local web server and opens `http://127.0.0.1:8040`.
2. Keep that black window open while you study; close it when you're done.

> Don't double-click `site/index.html` directly: browsers block parts of the app when a page is opened from a file.

**First run:** open **Settings → "Prepare Python for offline labs"** once while online (downloads ~15–25 MB). After that, the Python labs work without internet.

## 2. Use it on your phone (GitHub Pages, free)

1. Create a **public** repository on GitHub (for example `genai-course-site`) and push this folder:
   ```powershell
   git init
   git add .
   git commit -m "Course site"
   git branch -M main
   git remote add origin https://github.com/YOUR-USERNAME/genai-course-site.git
   git push -u origin main
   ```
2. On GitHub: **Settings → Pages → Source: GitHub Actions**. The workflow in `.github/workflows/pages.yml` runs the tests, then publishes `site/`.
3. Open `https://YOUR-USERNAME.github.io/genai-course-site/` on your phone. In Chrome: **⋮ → Add to Home screen / Install app**. It now opens like an app and works offline after the first visit.

What's public: only the course content. **Your progress, notes and code stay in your browser** (and in your own Supabase project if you turn on sync). The `python/` practice folder is excluded by `.gitignore`.

## 3. Phone ↔ laptop sync (optional, free Supabase)

Progress is stored per device. To keep phone and laptop in step automatically:

1. Create a free project at <https://supabase.com> (pick the Mumbai region for low latency).
2. **SQL Editor → New query →** paste [`supabase/schema.sql`](supabase/schema.sql) **→ Run**. This creates one private `progress` table with Row Level Security (each user can only see their own row).
3. **Project Settings → API:** copy the **Project URL** and the **anon public** key.
4. In the course: **Settings → Phone ↔ laptop sync →** paste both → **Save connection** → **Create account** (email + password) → sign in. Do the same sign-in on your other device.
   - Supabase sends a confirmation email by default. Click it, then **Sign in**. (Or turn off *Authentication → Providers → Email → Confirm email* for a personal project.)

**How conflicts are handled:** the merge works item by item.
- **Notes, labs and quiz records:** each keeps the version that was changed most recently.
- **Quiz attempts and lab runs:** the histories from both devices are combined.
- **Passed labs:** a lab you passed on either device stays passed.
- **Study time:** keeps the higher number for each day.
- **Revision items:** done on either device means done.

The merge logic is unit-tested (`tests/core.test.mjs`).

**Honest notes:**
- **Not yet tested against a live account:** I tested sync's merge rules with unit tests, but not against a real Supabase project (none exists yet). If anything fails during setup, the site shows the exact error, and your local progress is never lost.
- **Inactive projects pause:** Supabase pauses free projects after about a week of inactivity. Daily use keeps it active; if it pauses, click *Restore* in the dashboard.
- **The anon key is safe to share:** it's public by design. Never put the `service_role` key anywhere in the website.

## 4. Backup & restore

- **Settings → Export progress (JSON)** downloads a backup. Do it weekly and keep it in Google Drive or email.
- **Settings → Import backup** **merges** a backup into your current progress, so nothing is overwritten blindly.
- **Settings → Reset** deletes progress on this device only. You have to type `RESET` and confirm.
- **Course updates:** when the course is updated, saved progress is migrated automatically (see `migrate()` in `site/js/core.js`).

## 5. How it works (beginner-friendly tour)

```
Zero to ai agent/
├── start.bat                 # run the site locally
├── site/                     # ← the website (deployed as-is; no build step)
│   ├── index.html            # page shell
│   ├── css/app.css           # all styles (light/dark, phone layout)
│   ├── js/core.js            # pure logic: scoring, mastery, streaks, revision, sync merge, migration
│   ├── js/store.js           # saves progress in IndexedDB (and verifies the save)
│   ├── js/sync.js            # optional Supabase sync (REST API, no SDK)
│   ├── js/pyworker.js        # runs your Python in the browser (Pyodide 314.0.8 / Python 3.14)
│   ├── js/lab.js             # talks to the worker; stops infinite loops after 10 s
│   ├── js/app.js             # pages: dashboard, lesson, labs, quiz, interview, settings…
│   ├── js/ui.js              # helpers + Python syntax highlighter
│   ├── content/outline.js    # the 40-day map
│   ├── content/days/dayNN.js # one file per lesson
│   ├── content/diagnostic.js, interview-bank.js, projects.js
│   ├── sw.js                 # offline cache (GENERATED: don't edit by hand)
│   └── manifest.webmanifest  # makes it installable on phone
├── tests/core.test.mjs       # unit tests for core.js
├── tools/check_labs.py       # content checker: every lab solution passes, starter fails, outputs match
├── tools/build_assets.py     # regenerates sw.js + icons after content changes
└── supabase/schema.sql       # sync table + security rules
```

**Mastery rules:**
- **What it takes:** a lesson becomes *Mastered* only when all its required labs pass, the quiz is at least 80%, and the interview self-score is at least 8/10 (plus the weekly test, where there is one). Opening a page or watching a video never counts.
- **Revision:** a mastered lesson's questions come back after 1, 3 and 7 days. A revision scoring below 75% comes back 2 days later.
- **Missed days:** the plan moves forward one lesson per day from today. Weekdays are never doubled up.

**Grading labels:**
- **Auto-graded:** quizzes and browser labs (real Python runs real tests).
- **Your terminal output:** "💻 VS Code" labs are checked against the output you paste from your own terminal.
- **Self-scored:** interview answers are scored against a rubric. Paste your answer to Claude with "review my interview answer" for detailed feedback.

## 6. Testing

```powershell
node --test "tests/*.test.mjs"
```
```powershell
python tools/check_labs.py
```
- `core.test.mjs`: 13 tests covering progress persistence logic, quiz scoring, mastery criteria, streaks, revision scheduling, weak topics, missed-day re-planning, sync merge, migration, and export/import.
- `check_labs.py`: runs every browser lab's reference solution (must pass) and starter code (must fail), and checks every walkthrough prints exactly what the lesson claims.
- **Manual browser test, done before delivery:**
  - all 9 lessons render, and labs run in browser Python
  - a full mastery flow works, and progress survives a reload
  - **offline**: with the server stopped, lessons, progress and Python still worked
  - the phone layout fits 375 px

## 7. Adding or editing lessons

1. Edit or create `site/content/days/dayNN.js` (copy an existing day as a template), and set `built: true` in `site/content/outline.js`.
2. Inside lesson files, write a Python `\n` as `\\n` in normal JavaScript strings (the checker catches mistakes).
3. Run:
   ```powershell
   python tools/check_labs.py
   ```
   Then:
   ```powershell
   python tools/build_assets.py
   ```
4. Commit and push. Phones pick up the new lessons and show "Course updated: reload".

## 8. Troubleshooting

| Problem | Fix |
|---|---|
| Blank page / "failed to start" | Use `start.bat` (not double-clicking index.html). Check the browser console (F12). |
| "Loading Python…" never finishes | The first Python load needs internet. Try Settings → Prepare Python for offline. |
| Lab says "Stopped after 10s" | Your code has an infinite loop: check that `while` conditions can become False. |
| Badge says "⚠ Not saved" | Storage is blocked (private/incognito window). Use a normal window, and export a backup. |
| New lessons don't appear on phone | Reload once more: the site downloads updates in the background, then shows them on the next load. |
| `uv` not recognised | Close and reopen PowerShell after installing uv. |
| Sync error 401/403 | Sign out and sign in again. Check you ran `schema.sql`, and that you used the **anon** key. |
| Port 8040 busy | Edit `start.bat` and change `8040` to another number, such as `8041`. |

## 9. Limitations (honest)

- **Browser Python can't reach the network:** it runs Python 3.14 with the standard library, numpy and pandas, but no network calls and no pip packages like `requests` or LLM SDKs. Those labs run in VS Code, and you prove them by pasting your terminal output.
- **Videos need internet.** YouTube and Udemy can't be saved inside the site. The written lessons cover everything offline.
- **Udemy sections are named, not timestamped:** the lessons point to Udemy *section names* as listed on Udemy, so check each one when you open the course. Every YouTube link was verified to exist on 22 Dec 2026.
- **Interview grading:** answers are self-scored with a rubric; an AI review needs you to paste the answer to Claude.
