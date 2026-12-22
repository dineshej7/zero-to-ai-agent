import { py, sh, out, trace } from "../../js/ui.js";

export default {
  day: 9,
  title: "Async, testing with pytest, Git/GitHub & Project 1",
  prerequisites: [{ label: "Day 8: functions as values, HTTP", day: 8 }, { label: "Day 1: Git basics", day: 1 }],
  objectives: [
    "Explain why <b>async</b> helps with slow I/O like LLM calls, and use <code>async def</code>, <code>await</code>, <code>asyncio.gather</code>",
    "Write and run <b>pytest</b> tests, including edge cases and parametrised tests",
    "Judge test quality: do your tests actually catch bugs?",
    "Work with Git branches and push your project to <b>GitHub</b> (your public portfolio)",
    "Start <b>Project 1: DataCheck</b> with a clean project structure",
  ],
  why: {
    story: `<b>An LLM call takes 1–5 seconds, and most of that time your program is just waiting.</b> If you need to summarise 50 documents one after another, that's 50 × 3 s = 2.5 minutes. With <b>async</b>, you send them all and wait for all of them together: about 3–5 seconds (within rate limits). That's the difference between a usable product and a broken one.<br><br>
      And as soon as you change a prompt, a model or a chunking setting, you need <b>tests</b> to tell you whether anything broke. In GenAI, tests grow into <b>evaluation suites</b> (Days 22 and 32). Today you start the habit, and you put your work on <b>GitHub</b>, which is where interviewers will look.`,
    uses: ["Running many LLM/embedding calls concurrently (async)", "FastAPI endpoints are async (Day 34)", "Unit tests for parsers, chunkers and prompt builders; regression tests for LLM behaviour", "GitHub: portfolio, CI (Day 36), collaboration"],
    interview: ["\"Concurrency vs parallelism, and when is async useful?\" is a common Python/backend question", "EPAM's reported senior AI interview included an <b>async Python coding</b> task", "\"How do you test an LLM application?\" Start from unit tests, then evals"],
  },
  path: { past: ["Functions", "Files & errors", "OOP", "HTTP"], now: "Async + testing + GitHub", next: ["Project 1", "ML foundations", "LLM APIs", "…"] },
  watch: [
    { kind: "YouTube (free)", primary: true, title: "Python Tutorial: AsyncIO - Complete Guide to Asynchronous Programming with Animations", by: "Corey Schafer", url: "https://www.youtube.com/watch?v=oAkLSJNr5zY", minutes: 35,
      part: "Watch until the <code>gather</code> / tasks examples. The rest is optional depth.",
      objectives: ["What is the event loop doing while a coroutine is <code>await</code>ing?", "Why doesn't async speed up CPU-heavy work?", "What does <code>asyncio.gather</code> return?"] },
    { kind: "YouTube (free)", primary: true, title: "Git and GitHub for Beginners - Crash Course", by: "freeCodeCamp.org", url: "https://www.youtube.com/watch?v=RGOj5yH7evk", minutes: 30,
      part: "The parts on <b>branches</b>, <b>remotes</b>, <b>push</b> and <b>pull requests</b> (skip what you already did on Day 1).",
      objectives: ["What is a branch, and why not work directly on main?", "What does <code>git push -u origin main</code> do?", "What is a pull request?"] },
    { kind: "YouTube (free)", primary: false, title: "Python Tutorial: Unit Testing Your Code with the unittest Module", by: "Corey Schafer", url: "https://www.youtube.com/watch?v=6tNS--WetLI", minutes: 25,
      part: "For the <i>ideas</i> of unit testing. We use <b>pytest</b>, which needs much less boilerplate (plain <code>assert</code>).",
      objectives: ["What makes a good test case?", "Why test edge cases?"] },
  ],
  learn: [
    { id: "async", title: "1. Async: waiting efficiently", html: `
<div class="diagram"><svg viewBox="0 0 720 170" role="img" aria-label="Sequential calls take 3 seconds, concurrent calls take 1 second"><g font-size="12" fill="currentColor">
<text x="10" y="20" font-weight="600">Sequential (3 calls × 1 s = 3 s)</text>
<rect x="10" y="30" width="200" height="22" rx="4" fill="#4f46e5" fill-opacity=".35"/><text x="110" y="45" text-anchor="middle">call 1 (waiting)</text>
<rect x="210" y="30" width="200" height="22" rx="4" fill="#4f46e5" fill-opacity=".35"/><text x="310" y="45" text-anchor="middle">call 2 (waiting)</text>
<rect x="410" y="30" width="200" height="22" rx="4" fill="#4f46e5" fill-opacity=".35"/><text x="510" y="45" text-anchor="middle">call 3 (waiting)</text>
<text x="10" y="90" font-weight="600">Concurrent with asyncio.gather (≈ 1 s)</text>
<rect x="10" y="100" width="200" height="18" rx="4" fill="#0f7b3f" fill-opacity=".45"/><text x="110" y="113" text-anchor="middle">call 1</text>
<rect x="10" y="122" width="200" height="18" rx="4" fill="#0f7b3f" fill-opacity=".45"/><text x="110" y="135" text-anchor="middle">call 2</text>
<rect x="10" y="144" width="200" height="18" rx="4" fill="#0f7b3f" fill-opacity=".45"/><text x="110" y="157" text-anchor="middle">call 3</text>
<text x="240" y="135">all three wait at the same time</text></g></svg></div>
${py`
import asyncio, time

async def fake_llm_call(i: int) -> str:     # 'async def' defines a coroutine
    await asyncio.sleep(1)                   # 'await' = pause HERE and let other work run
    return f"answer {i}"

async def main():
    start = time.perf_counter()
    answers = await asyncio.gather(*(fake_llm_call(i) for i in range(3)))   # run all 3 concurrently
    print(answers, f"{time.perf_counter() - start:.1f}s")    # ['answer 0', 'answer 1', 'answer 2'] 1.0s

asyncio.run(main())                          # start the event loop
`}
${trace(["Concept", "Meaning"], [
  ["coroutine (<code>async def</code>)", "A function that can pause at <code>await</code> points. Calling it returns a coroutine object; it runs when awaited"],
  ["<code>await x</code>", "\"Wait for x, and meanwhile let the event loop run other coroutines\""],
  ["event loop", "The scheduler that switches between waiting coroutines (<code>asyncio.run</code> starts it)"],
  ["<code>asyncio.gather(...)</code>", "Run several coroutines concurrently and return their results in order"],
])}
<p><b>When async helps:</b> I/O-bound work: HTTP/LLM calls, databases, files. <b>When it doesn't:</b> CPU-bound work like big maths, because only one thing runs at a time. For real HTTP in async code use an async client (e.g. <code>httpx.AsyncClient</code>; LLM SDKs ship async clients too). Calling a <i>blocking</i> function like <code>time.sleep</code> or <code>requests.get</code> inside async code freezes everything. A classic bug.</p>
<div class="callout warn small">Real APIs have <b>rate limits</b>: don't gather 1,000 calls at once. Limit concurrency with <code>asyncio.Semaphore(10)</code>; you'll do this on Day 16.</div>` },
    { id: "pytest", title: "2. pytest: tests are just functions with assert", html: `
${py`
# src/textutils.py
def normalize_email(raw: str) -> str | None:
    email = raw.strip().lower()
    if email.count("@") != 1:
        return None
    user, domain = email.split("@")
    return email if user and domain else None
`}
${py`
# tests/test_textutils.py
import pytest
from textutils import normalize_email

def test_normalizes_case_and_spaces():
    assert normalize_email("  Asha@Example.COM ") == "asha@example.com"

def test_rejects_missing_at():
    assert normalize_email("asha.example.com") is None

@pytest.mark.parametrize("bad", ["a@", "@b.com", "a@@b.com", "a@b@c.com", ""])
def test_rejects_malformed(bad):
    assert normalize_email(bad) is None
`}
${sh`
> uv add --dev pytest
> uv run pytest -q
.......                                                    [100%]
7 passed in 0.02s
`}
<ul><li>pytest finds files named <code>test_*.py</code> and functions named <code>test_*</code> automatically.</li>
<li>A plain <code>assert</code> is enough; when one fails, pytest shows both values.</li>
<li><code>@pytest.mark.parametrize</code> runs one test with many inputs, perfect for edge cases.</li>
<li><code>tmp_path</code> (a built-in fixture) gives each test a temporary folder for file tests: <code>def test_x(tmp_path): (tmp_path / "a.csv").write_text(...)</code>.</li></ul>` },
    { id: "good-tests", title: "3. What makes a test good?", html: `
${trace(["Principle", "Example"], [
  ["Test behaviour, not implementation", "Assert on the returned email, not on which string methods were called"],
  ["One reason to fail per test", "<code>test_rejects_missing_at</code> fails only for that reason"],
  ["Cover edge cases", "empty string, extra spaces, two @s, Unicode, very long input"],
  ["Fast and deterministic", "No real network or LLM calls in unit tests: use fakes (Day 7's FakeProvider)"],
  ["Readable names", "The test name says what's expected"],
])}
<p><b>How do you know your tests are good?</b> Break the code on purpose (remove <code>.strip()</code>) and check that a test fails. If nothing fails, your tests aren't protecting you. That's the idea behind <b>mutation testing</b>, and it's exactly what today's main lab checks.</p>
<p><b>Link to GenAI:</b> you can't <code>assert reply == "exact text"</code> for an LLM, because outputs vary. Instead you test the deterministic parts (parsers, chunkers, prompt builders) with pytest, and evaluate the model's behaviour with <b>eval sets</b> and metrics (Day 22, Day 32).</p>` },
    { id: "git", title: "4. Git branches and GitHub", html: `
${sh`
> git switch -c feature/email-checks      # create + move to a new branch
  ... edit, test ...
> git add .
> git commit -m "Add email normalisation with tests"
> git switch main
> git merge feature/email-checks          # bring the work into main
`}
<p><b>Why branches?</b> <code>main</code> should always work. You experiment on a branch, and merge when the tests pass. On teams, you open a <b>pull request</b> so others can review the change before it's merged.</p>
<h4>Put your project on GitHub</h4>
<ol><li>Create a free account at github.com (if you don't have one) → <b>New repository</b> → name it <code>genai-course</code> → <b>don't</b> add a README (you already have one).</li>
<li>Connect and push:</li></ol>
${sh`
> git remote add origin https://github.com/YOUR-USERNAME/genai-course.git
> git push -u origin main
`}
<div class="callout warn small"><b>Before your first push</b>, run <code>git status</code> and check <code>.gitignore</code> contains <code>.env</code> and <code>.venv</code>. Public repos are scanned for leaked keys within minutes.</div>` },
    { id: "project", title: "5. Project 1 kickoff: DataCheck", html: `
<p>Days 4–6 gave you all the pieces: loops and dicts for the checks, functions and modules for structure, CSV/JSON plus error handling for I/O, and today's tests. Project 1 combines them into a real command-line tool.</p>
${sh`
> cd $HOME
> uv init --package datacheck        # --package creates the src/ layout
> cd datacheck
> uv add requests
> uv add --dev pytest ruff
> git init ; git add . ; git commit -m "Project 1: scaffold"
`}
<p>Read the full spec (requirements, architecture, folder layout, acceptance criteria) on the <a href="#/projects">Projects page</a>. <b>Today's goal is milestone M1</b> (repo + README stub + first push). The remaining milestones run over the next days, with Jan 2–3 (weekend) as the main build time.</p>
<div class="callout small">You get the scaffold and hints, not the finished code. When you're stuck, paste your code to Claude with "review my code". You'll get feedback on correctness, readability and edge cases, not a solution to copy.</div>` },
  ],
  walkthrough: {
    intro: `<p>Concurrent "LLM calls" with a concurrency limit. This exact pattern scales to real APIs. Save as <code>day09_async.py</code> and run it locally (the browser labs don't run <code>asyncio.run</code>).</p>`,
    code: `import asyncio
import time

async def summarize(doc_id: int, limiter: asyncio.Semaphore) -> str:
    async with limiter:
        await asyncio.sleep(0.5)
        return f"summary of doc {doc_id}"

async def main() -> None:
    limiter = asyncio.Semaphore(3)
    start = time.perf_counter()
    results = await asyncio.gather(*(summarize(i, limiter) for i in range(6)))
    elapsed = time.perf_counter() - start
    print(len(results), results[0])
    print(f"sequential would take ~{6 * 0.5:.1f}s; concurrent took {elapsed:.1f}s")

asyncio.run(main())`,
    lines: [
      ["4", "<code>async def</code> = a coroutine; it receives a shared Semaphore", ""],
      ["5", "<code>async with limiter</code>: at most 3 coroutines can be inside this block at once", "protects against rate limits"],
      ["6", "<code>await</code> a pretend half-second LLM call; the event loop runs others meanwhile", ""],
      ["10", "Allow 3 concurrent calls", ""],
      ["12", "Start all 6 coroutines; gather returns the results <b>in order</b>", "6 summaries"],
      ["15", "Two \"waves\" of 3 calls × 0.5 s each", "≈ 1.0 s instead of 3.0 s"],
    ],
    output: `6 summary of doc 0
sequential would take ~3.0s; concurrent took 1.0s`,
  },
  mistakes: [
    ["Calling an <code>async def</code> function without <code>await</code>", "You get a coroutine object, nothing runs (plus a \"never awaited\" warning)", "<code>await f()</code> inside async code, or <code>asyncio.run(f())</code> at the top"],
    ["<code>time.sleep()</code> / <code>requests.get()</code> inside async code", "Blocks the whole event loop: no concurrency", "<code>await asyncio.sleep()</code>, an async HTTP client"],
    ["Gathering 1,000 API calls at once", "Instant 429 rate-limit errors", "<code>asyncio.Semaphore(n)</code>"],
    ["Tests that call real LLM APIs", "Slow, flaky, and they cost money", "Fakes/mocks in unit tests; real calls only in eval runs"],
    ["Pushing .env to GitHub", "Leaked keys", "Check <code>.gitignore</code> and <code>git status</code> before pushing"],
  ],
  realWorld: `<b>Real-world link:</b> ingestion pipelines embed thousands of chunks with async batches plus a semaphore, and CI runs <code>pytest</code> on every push (Day 36). From Day 22 your RAG evaluation also runs as a test suite, so a bad prompt change fails the build instead of reaching users.`,
  labs: [
    { id: "d9-tests", kind: "guided", title: "Write tests that catch real bugs",
      prompt: `<p><code>normalize_email</code> is already correct. Your job is to write <b>at least 3 test functions</b> (names starting with <code>test_</code>) using plain <code>assert</code>. The checker then:</p>
      <ol><li>runs your tests on the correct code (they must all pass), and</li>
      <li>runs them on <b>3 secretly broken versions</b> (one forgets <code>strip()</code>, one forgets <code>lower()</code>, one accepts <code>"a@"</code> or <code>"a@b@c"</code>). Your tests must <b>catch each bug</b> (at least one test fails).</li></ol>`,
      starter: `def normalize_email(raw):
    """Strip spaces and lower-case. Return None unless there's exactly one '@'
    with something on both sides."""
    email = raw.strip().lower()
    if email.count("@") != 1:
        return None
    user, domain = email.split("@")
    if not user or not domain:
        return None
    return email

# Write your tests below. Example shape:
# def test_something():
#     assert normalize_email("...") == "..."
`,
      tests: `
def _user_tests():
    return [f for n, f in list(globals().items()) if n.startswith("test_") and not n.startswith("test_check") and callable(f)]

def _failures_with(impl):
    tests = _user_tests()
    g = tests[0].__globals__
    original = g["normalize_email"]
    g["normalize_email"] = impl
    try:
        failed = 0
        for t in tests:
            try:
                t()
            except Exception:
                failed += 1
        return failed
    finally:
        g["normalize_email"] = original

def _no_strip(raw):
    email = raw.lower()
    if email.count("@") != 1: return None
    u, d = email.split("@")
    return email if u and d else None

def _no_lower(raw):
    email = raw.strip()
    if email.count("@") != 1: return None
    u, d = email.split("@")
    return email if u and d else None

def _loose(raw):
    email = raw.strip().lower()
    return email if "@" in email else None

def test_check_you_wrote_3_tests():
    assert len(_user_tests()) >= 3, f"You wrote {len(_user_tests())} test function(s); write at least 3"

def test_check_pass_on_correct_code():
    assert _failures_with(normalize_email) == 0, "Some of your tests fail on the CORRECT code. Check your expected values"

def test_check_catches_missing_strip():
    assert _failures_with(_no_strip) > 0, "No test caught a version that forgets strip(). Add a test with spaces around the email"

def test_check_catches_missing_lower():
    assert _failures_with(_no_lower) > 0, "No test caught a version that forgets lower(). Add a test with capital letters"

def test_check_catches_loose_validation():
    assert _failures_with(_loose) > 0, "No test caught a version that accepts 'a@' or 'a@b@c'. Test invalid emails return None"
`,
      hints: ["Test 1: an email with spaces and capitals → the clean lower-case version.", "Test 2: invalid inputs → None, e.g. <code>\"a@\"</code>, <code>\"@b.com\"</code>, <code>\"a@b@c.com\"</code>, <code>\"no-at-sign\"</code>.", "One test can contain several asserts, but separate tests give clearer failures."],
      solution: `def normalize_email(raw):
    """Strip spaces and lower-case. Return None unless there's exactly one '@'
    with something on both sides."""
    email = raw.strip().lower()
    if email.count("@") != 1:
        return None
    user, domain = email.split("@")
    if not user or not domain:
        return None
    return email

def test_strips_spaces():
    assert normalize_email("  asha@example.com  ") == "asha@example.com"

def test_lowercases():
    assert normalize_email("Asha@Example.COM") == "asha@example.com"

def test_rejects_malformed():
    for bad in ["a@", "@b.com", "a@b@c.com", "no-at-sign", ""]:
        assert normalize_email(bad) is None, bad`,
      explain: "This is <b>mutation testing</b> by hand: good tests fail when the code is wrong. Coverage percentages can't tell you that; mutations can." },
    { id: "d9-debug", kind: "debug", title: "A test that can never fail",
      prompt: `<p>These "tests" all pass, even though <code>chunk_text</code> is broken: it drops the last partial chunk. Fix the <b>tests</b> so they really check the behaviour (with <code>assert</code>), then fix the <b>function</b>. A 10-character text with size 4 must give <code>["abcd", "efgh", "ij"]</code>.</p>`,
      starter: `def chunk_text(text, size):
    return [text[i:i + size] for i in range(0, len(text) - size + 1, size)]

def test_chunks():
    chunk_text("abcdefghij", 4) == ["abcd", "efgh", "ij"]

def test_rebuilds_text():
    result = chunk_text("hello world", 3)
    if "".join(result) != "hello world":
        print("mismatch")
`,
      tests: `
def test_check_function_fixed():
    assert chunk_text("abcdefghij", 4) == ["abcd", "efgh", "ij"], chunk_text("abcdefghij", 4)
    assert chunk_text("", 3) == []

def test_check_tests_use_assert():
    import inspect
    src1 = inspect.getsource(globals()["test_chunks"])
    src2 = inspect.getsource(globals()["test_rebuilds_text"])
    assert "assert" in src1 and "assert" in src2, "Both tests need an assert, or they can never fail"
`,
      hints: ["A comparison on its own line computes True/False and throws it away. You need <code>assert</code> in front.", "Printing \"mismatch\" doesn't make a test fail. Use <code>assert</code>.", "The range stops at <code>len(text) - size + 1</code>, which skips the last partial chunk. Use <code>range(0, len(text), size)</code>."],
      solution: `def chunk_text(text, size):
    return [text[i:i + size] for i in range(0, len(text), size)]

def test_chunks():
    assert chunk_text("abcdefghij", 4) == ["abcd", "efgh", "ij"]

def test_rebuilds_text():
    result = chunk_text("hello world", 3)
    assert "".join(result) == "hello world"` },
    { id: "d9-async", kind: "local", title: "Feel the async speed-up",
      prompt: `<p>Run the walkthrough code on your laptop:</p>${sh`
> uv run day09_async.py
`}<p>Then change <code>Semaphore(3)</code> to <code>Semaphore(1)</code> and run it again. What happens to the time, and why? Paste <b>both</b> outputs.</p>`,
      check: "concurrent took 1\\.\\d+s[\\s\\S]*concurrent took 3\\.\\d+s|concurrent took 3\\.\\d+s[\\s\\S]*concurrent took 1\\.\\d+s", success: "With Semaphore(1) only one call runs at a time, so it's sequential again (3 s). The semaphore is the dial between speed and rate-limit safety.",
      failHelp: "Paste both runs: one showing ~1.0s and one showing ~3.0s.",
      hints: ["Run it once, change the 3 to 1, save, and run it again. Copy both terminal outputs into the box."] },
    { id: "d9-pytest", kind: "local", title: "Run pytest on your machine",
      prompt: `<p>In your <code>genai-course</code> project, create <code>textutils.py</code> and <code>tests/test_textutils.py</code> from Learn §2 (put your tests from the lab above in too). Then:</p>${sh`
> uv add --dev pytest
> uv run pytest -q
`}<p>Paste the output.</p>`,
      check: "\\b\\d+ passed", success: "Real pytest, running on your machine. On Day 36 GitHub Actions will run this automatically on every push.",
      failHelp: "Expected something like <code>7 passed in 0.02s</code>. If you see <code>ModuleNotFoundError: textutils</code>, add an empty <code>tests/__init__.py</code>, or run from the project root.",
      hints: ["If pytest can't import <code>textutils</code>, run <code>uv run python -m pytest -q</code> from the project root (that puts the current folder on the path)."] },
    { id: "d9-github", kind: "local", title: "Push to GitHub (portfolio milestone)",
      prompt: `<p>Create the <code>genai-course</code> repository on GitHub and push (Learn §4). Then run:</p>${sh`
> git remote -v
> git log --oneline -3
`}<p>Paste the output. (Your GitHub username will appear. That's fine: it stays on your device and in your own sync.)</p>`,
      check: "github\\.com[:/][^\\s]+", success: "Your work is on GitHub. Keep committing daily: a steady history is a positive signal to reviewers.",
      failHelp: "Expected a line with <code>github.com/&lt;you&gt;/genai-course.git</code>. If the push asks for a password, GitHub needs a Personal Access Token or the GitHub Desktop/Credential Manager sign-in (Git for Windows includes Credential Manager).",
      hints: ["\"rejected: fetch first\" means you created the repo WITH a README on GitHub. Run <code>git pull origin main --allow-unrelated-histories</code>, then push again."] },
  ],
  quiz: [
    { id: "q1", q: "Async is most useful for…", o: ["heavy maths on the CPU", "many slow network/LLM calls (I/O waiting)", "sorting lists", "reading one small file"], a: 1, e: "Async overlaps the waiting time of I/O.", tag: "async", see: "async" },
    { id: "q2", q: "Calling <code>fetch()</code> (an <code>async def</code>) without <code>await</code> returns…", o: ["the result", "a coroutine object that hasn't run", "None", "an error immediately"], a: 1, e: "You must await it (or run it via the event loop).", tag: "async", see: "async" },
    { id: "q3", q: "Three 1-second <code>await asyncio.sleep(1)</code> calls in <code>asyncio.gather</code> take about…", o: ["3 s", "1 s", "0 s", "6 s"], a: 1, e: "They wait concurrently.", tag: "async", see: "async" },
    { id: "q4", q: "What's wrong with <code>requests.get()</code> inside an <code>async def</code>?", o: ["Nothing", "It blocks the event loop, so other coroutines can't run", "It's a SyntaxError", "It's slower to type"], a: 1, e: "Use an async HTTP client.", tag: "async", see: "async" },
    { id: "q5", q: "How does pytest find tests?", o: ["You register them in a list", "Files test_*.py and functions test_*", "Any function", "Only classes"], a: 1, e: "By naming convention.", tag: "pytest", see: "pytest" },
    { id: "q6", q: "A test without an <code>assert</code> (or raised error)…", o: ["fails", "always passes, so it checks nothing", "is skipped", "is a SyntaxError"], a: 1, e: "It can never fail.", tag: "testing", see: "good-tests" },
    { id: "q7", q: "Best way to unit-test code that calls an LLM?", o: ["Call the real API every time", "Inject a fake provider with fixed replies", "Don't test it", "Test in production"], a: 1, e: "Fast, free, deterministic. Real model quality goes in eval runs.", tag: "testing", see: "good-tests" },
    { id: "q8", q: "Why create a branch for a new feature?", o: ["Branches make code faster", "To keep main working while you experiment and review", "GitHub requires it", "To delete history"], a: 1, e: "main stays stable; you merge when the tests pass.", tag: "git", see: "git" },
  ],
  interview: {
    q: "You need to summarise 500 documents with an LLM API that allows 60 requests per minute. How would you design the Python code for speed, reliability and cost?",
    rubric: ["Async/concurrency for the I/O-bound calls (gather/tasks), with a concurrency limit (Semaphore) and/or a rate limiter matched to 60 RPM", "Retries with exponential backoff for 429/timeouts, plus timeouts on every call", "Idempotency/checkpointing: save results as you go so a crash doesn't redo (and re-pay for) finished docs", "Cost awareness: estimate tokens/cost first, pick a cheap model, cache, batch where supported", "Observability: log per-document status, latency, tokens; a summary at the end and a list of failures to re-run"],
    answer: "The calls are I/O-bound, so I'd use <b>async</b> with an async client and <code>asyncio.gather</code>, behind a <b>rate limiter</b>: a semaphore plus pacing to stay under 60 requests per minute, so about 8–9 minutes minimum for 500 docs. Each call gets a <b>timeout</b> and <b>retry with exponential backoff</b> for 429s and timeouts, with a max attempt count. I'd make the job <b>resumable</b>: write each summary to disk (JSONL) as it completes and skip docs that already have one, so a crash doesn't re-pay for finished work. Before running, I'd <b>estimate cost</b> (tokens × price), choose the cheapest model that meets quality on a small sample, and check whether the provider has a cheaper <b>batch API</b> for non-urgent jobs. I'd log per-document status, latency and tokens, and finish with a summary plus a list of failures to re-run.",
    followup: "How would you check the summaries are actually good, not just produced?",
  },
};
