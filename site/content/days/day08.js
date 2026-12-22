import { py, sh, out, trace } from "../../js/ui.js";

export default {
  day: 8,
  title: "Iterators, generators, decorators & HTTP APIs",
  prerequisites: [{ label: "Day 5: functions are values", day: 5 }, { label: "Day 6: JSON & exceptions", day: 6 }],
  objectives: [
    "Explain iteration (<code>iter</code>/<code>next</code>) and write <b>generators</b> with <code>yield</code>, the same mechanism as LLM streaming",
    "Write practical <b>decorators</b> (<code>@timer</code>, <code>@retry</code>) with <code>functools.wraps</code>",
    "Describe an HTTP request/response: method, URL, headers, body, status code",
    "Call a REST API with <code>requests</code> using timeouts and status checks, and transform the JSON",
    "Keep secrets in <b>environment variables</b> / <code>.env</code>, never in code",
  ],
  why: {
    story: `<b>Three things you'll use in every LLM app from Day 13:</b>
${py`
for chunk in client.models.generate_content_stream(...):   # 1. a GENERATOR: text arrives piece by piece
    print(chunk.text, end="")

@retry(max_attempts=3)                                      # 2. a DECORATOR: adds retries to any function
def call_llm(prompt): ...

requests.post(url, headers={"Authorization": f"Bearer {os.environ['API_KEY']}"}, json=payload, timeout=30)
                                                            # 3. HTTP + an API key from the ENVIRONMENT
`}
      Under every LLM SDK there's an <b>HTTP request</b>. When something breaks (a 401, a 429, a timeout) you need to understand this layer to debug it. Decorators are also how frameworks work: <code>@app.get</code> in FastAPI, <code>@tool</code> in LangChain.`,
    uses: ["Streaming tokens to the user as they're generated (generators)", "Reading huge files lazily, batch by batch (generators)", "<code>@retry</code>, <code>@timer</code>, <code>@cache</code> around LLM calls (decorators)", "Calling any REST API: LLM providers, vector DBs, your own FastAPI service"],
    interview: ["\"What's the difference between a list comprehension and a generator expression?\" (memory)", "\"Explain how a decorator works\": very common in Python rounds", "\"Your LLM calls start failing with 429/401/timeout. What do you check?\""],
  },
  path: { past: ["Functions", "Files & JSON", "OOP"], now: "Generators, decorators & HTTP", next: ["Async & testing", "…", "LLM APIs (Day 13)", "Streaming (Day 16)"] },
  watch: [
    { kind: "YouTube (free)", primary: true, title: "Python Requests Tutorial: Request Web Pages, Download Images, POST Data, Read JSON, and More", by: "Corey Schafer", url: "https://www.youtube.com/watch?v=tb8gHvYlCFs", minutes: 25,
      objectives: ["What do <code>r.status_code</code>, <code>r.json()</code> and <code>r.raise_for_status()</code> do?", "How do you send query parameters and a JSON body?", "Why set a <code>timeout</code>?"] },
    { kind: "YouTube (free)", primary: true, title: "Python Tutorial: Generators - How to use them and the benefits you receive", by: "Corey Schafer", url: "https://www.youtube.com/watch?v=bD05uGo_sVI", minutes: 11,
      objectives: ["What's different about a function that uses <code>yield</code>?", "Why do generators use less memory?"] },
    { kind: "YouTube (free)", primary: true, title: "Python Tutorial: Decorators - Dynamically Alter The Functionality Of Your Functions", by: "Corey Schafer", url: "https://www.youtube.com/watch?v=FsAPt_9Bf3U", minutes: 30,
      part: "Watch up to the timing/logging decorator example (around the first 20 minutes).",
      objectives: ["What does the <code>@decorator</code> line actually do?", "Why do wrapper functions take <code>*args, **kwargs</code>?", "What problem does <code>functools.wraps</code> solve?"] },
    { kind: "Udemy", primary: false, title: "The Complete Python Bootcamp From Zero to Hero in Python", by: "Jose Portilla", url: "https://www.udemy.com/course/complete-python-bootcamp/", part: "Sections <b>Python Decorators</b> and <b>Python Generators</b>." },
  ],
  learn: [
    { id: "iter", title: "1. How a for-loop really works: iter() and next()", html: `
${py`
it = iter(["a", "b"])   # get an iterator from an iterable
next(it)                # 'a'
next(it)                # 'b'
next(it)                # raises StopIteration -> this is how a for-loop knows to stop
`}
<p>A <code>for</code> loop is just <code>iter()</code> once, then <code>next()</code> repeatedly until <code>StopIteration</code>. Anything that supports this is <b>iterable</b>: lists, strings, files, dicts, and generators.</p>` },
    { id: "gen", title: "2. Generators: produce values lazily with yield", html: `
${py`
def stream_words(text):
    for word in text.split():
        yield word              # hand back ONE value, pause here, resume on the next next()

g = stream_words("Refunds take seven days")
print(next(g))   # 'Refunds'
for w in g:      # continues from where it paused
    print(w)     # take, seven, days
`}
${trace(["Call", "Generator state", "Value given"], [["<code>stream_words(…)</code>", "created, <b>nothing runs yet</b>", "a generator object"], ["<code>next(g)</code>", "runs to the 1st yield, pauses", "'Refunds'"], ["loop: next(g)", "resumes, runs to the next yield", "'take', 'seven', 'days'"], ["next(g) again", "the function ends → StopIteration", "loop stops"]])}
<p><b>Why it matters:</b> a generator holds one item at a time, so you can process a 5 GB log file or 1 million documents without loading them all into memory. LLM <b>streaming</b> works the same way: the SDK yields chunks of text as the model produces them, so users see words appear immediately.</p>
<p><b>Generator expression</b> = a lazy comprehension with round brackets: <code>sum(len(d) for d in docs)</code> never builds a list.</p>
<div class="callout warn small">A generator can be consumed <b>only once</b>. Looping over it a second time gives nothing. If you need the items twice, make a list: <code>items = list(gen)</code>.</div>` },
    { id: "deco", title: "3. Decorators: wrap a function to add behaviour", html: `
${py`
import functools, time

def timer(func):
    @functools.wraps(func)              # keep func's name/docstring on the wrapper
    def wrapper(*args, **kwargs):       # accept any arguments…
        start = time.perf_counter()
        result = func(*args, **kwargs)  # …pass them through to the real function
        ms = (time.perf_counter() - start) * 1000
        print(f"{func.__name__} took {ms:.1f} ms")
        return result                   # ALWAYS return the result!
    return wrapper

@timer                                  # same as: embed = timer(embed)
def embed(texts):
    return [len(t) for t in texts]

embed(["a", "bb"])                      # prints: embed took 0.0 ms, returns [1, 2]
`}
<p>Step by step: <code>@timer</code> above <code>def embed</code> means "define embed, then replace it with <code>timer(embed)</code>". The name <code>embed</code> now points to <code>wrapper</code>, which runs extra code <b>around</b> the original. That's possible because functions are values (Day 5).</p>
<h4>Decorators with arguments (a "decorator factory")</h4>
${py`
def retry(max_attempts=3):
    def decorator(func):
        @functools.wraps(func)
        def wrapper(*args, **kwargs):
            for attempt in range(1, max_attempts + 1):
                try:
                    return func(*args, **kwargs)
                except ConnectionError:
                    if attempt == max_attempts:
                        raise                     # give up: re-raise the last error
        return wrapper
    return decorator

@retry(max_attempts=5)        # retry(5) returns a decorator, which then wraps the function
def call_api(): ...
`}
<p>Production libraries such as <b>tenacity</b> provide <code>@retry</code> with exponential backoff. Now you know what's inside.</p>` },
    { id: "http", title: "4. HTTP in 5 minutes", html: `
<div class="diagram"><svg viewBox="0 0 720 170" role="img" aria-label="Client sends an HTTP request, server returns a response"><g font-size="13" fill="currentColor">
<rect x="10" y="40" width="150" height="80" rx="10" fill="#4f46e5" fill-opacity=".15" stroke="#4f46e5"/><text x="85" y="76" text-anchor="middle" font-weight="600">Your Python</text><text x="85" y="96" text-anchor="middle" font-size="11">(client)</text>
<rect x="560" y="40" width="150" height="80" rx="10" fill="none" stroke="currentColor" opacity=".6"/><text x="635" y="76" text-anchor="middle" font-weight="600">API server</text><text x="635" y="96" text-anchor="middle" font-size="11">(LLM provider)</text>
<path d="M160 60H560" stroke="currentColor" opacity=".6"/><text x="360" y="52" text-anchor="middle">REQUEST: POST /v1/generate · headers (API key) · JSON body</text>
<path d="M560 105H160" stroke="currentColor" opacity=".6"/><text x="360" y="125" text-anchor="middle">RESPONSE: status 200 · headers · JSON body</text></g></svg></div>
${trace(["Part", "Meaning", "Example"], [
  ["Method", "What you want to do", "GET (read), POST (create/send), PUT/PATCH (update), DELETE"],
  ["URL", "Which resource", "<code>https://api.example.com/v1/todos/1</code>"],
  ["Query params", "Filters/options in the URL", "<code>?_limit=5</code>"],
  ["Headers", "Metadata: auth, content type", "<code>Authorization: Bearer &lt;key&gt;</code>"],
  ["Body", "Data you send (usually JSON)", "<code>{\"prompt\": \"Hi\"}</code>"],
  ["Status code", "How it went", "200 OK · 201 Created · 400 bad request · 401 bad key · 404 not found · 429 rate limited · 500/503 server error"],
])}
<p><b>REST</b> is a style for designing these APIs: resources are URLs, and HTTP methods are the actions. You'll build your own REST API with FastAPI on Day 34.</p>` },
    { id: "requests", title: "5. Calling an API with requests (the professional way)", html: `
${py`
import requests

def get_todo(todo_id: int) -> dict:
    url = f"https://jsonplaceholder.typicode.com/todos/{todo_id}"
    r = requests.get(url, timeout=10)    # ALWAYS set a timeout, or it can hang forever
    r.raise_for_status()                 # turns 4xx/5xx into an exception (requests.HTTPError)
    return r.json()                      # parse the JSON body into a dict

try:
    todo = get_todo(1)
    print(todo["title"])                 # delectus aut autem
except requests.Timeout:
    print("API too slow, try again later")
except requests.HTTPError as e:
    print("API error:", e.response.status_code)
`}
<p><code>jsonplaceholder.typicode.com</code> is a free fake API made for practice. Sending data: <code>requests.post(url, json={"title": "x"}, timeout=10)</code>, where <code>json=</code> serialises the dict and sets the Content-Type header for you.</p>
<div class="callout small">Today we use <b>requests</b> (simple, synchronous). On Day 9 you'll see <b>async</b>, where <code>httpx</code> is the usual choice. (httpx 1.0 is still in beta in Dec 2026, and some SDKs have switched to a fork called httpx2. The concepts are identical.)</div>` },
    { id: "env", title: "6. Secrets: environment variables and .env", html: `
${py`
import os
api_key = os.environ.get("GEMINI_API_KEY")       # read from the environment
if not api_key:
    raise RuntimeError("Set GEMINI_API_KEY (see README)")
`}
${sh`
# .env  (in your project folder; NEVER committed)
GEMINI_API_KEY=paste-your-key-here

# .gitignore must contain:
.env

> uv run --env-file .env main.py     # uv loads .env for this run
`}
<p>Why: if a key is in your code and you push to GitHub, bots find it within minutes and can run up charges on your account. Keys live in the environment; code only reads them. Commit a <code>.env.example</code> with <b>placeholder</b> values so others know which variables to set.</p>` },
  ],
  walkthrough: {
    intro: `<p>A generator that batches records lazily, plus a decorator that counts calls and times them. This is the shape of an embedding pipeline. Runs in the browser (no network needed). Save as <code>day08_pipeline.py</code>.</p>`,
    code: `import functools

def batched(items, size):
    batch = []
    for item in items:
        batch.append(item)
        if len(batch) == size:
            yield batch
            batch = []
    if batch:
        yield batch

def count_calls(func):
    @functools.wraps(func)
    def wrapper(*args, **kwargs):
        wrapper.calls += 1
        return func(*args, **kwargs)
    wrapper.calls = 0
    return wrapper

@count_calls
def fake_embed(texts):
    return [[len(t), t.count(" ")] for t in texts]

docs = (f"document number {i}" for i in range(1, 8))
vectors = []
for batch in batched(docs, size=3):
    vectors.extend(fake_embed(batch))

print(f"{len(vectors)} vectors from {fake_embed.calls} API calls")
print(vectors[0], fake_embed.__name__)`,
    lines: [
      ["3–11", "A generator: it builds a batch and <b>yields</b> it when full, then yields the leftover", "batches of 3, 3, 1"],
      ["13–19", "A decorator storing a counter on the wrapper function itself", "<code>wrapper.calls</code> starts at 0"],
      ["21–23", "<code>@count_calls</code> wraps our fake embedding function (it returns tiny 2-number \"vectors\")", "<code>[len, spaces]</code> per text"],
      ["25", "A <b>generator expression</b>: the 7 documents are created lazily", "nothing is in memory yet"],
      ["27–28", "Each batch triggers one \"API call\"", "3 calls"],
      ["31", "<code>functools.wraps</code> kept the real name", "<code>fake_embed</code>, not <code>wrapper</code>"],
    ],
    output: `7 vectors from 3 API calls
[17, 2] fake_embed`,
  },
  mistakes: [
    ["Looping over a generator twice", "The second loop does nothing (it's exhausted)", "<code>list(gen)</code> if you need it twice, or recreate it"],
    ["Decorator wrapper without <code>return result</code>", "The decorated function always returns None", "<code>return func(*args, **kwargs)</code>"],
    ["Forgetting <code>@functools.wraps</code>", "Logs and tracebacks show <code>wrapper</code> instead of the real name", "Always wrap with <code>functools.wraps(func)</code>"],
    ["<code>requests.get(url)</code> with no timeout", "Your app can hang forever on a slow server", "<code>timeout=10</code> (or similar)"],
    ["Not checking the status code", "You parse an error page as if it were data", "<code>r.raise_for_status()</code>"],
    ["API key in the source code", "Leaked keys and surprise bills", "Environment variables + <code>.env</code> in .gitignore"],
  ],
  realWorld: `<b>Real-world link:</b> when an LLM provider returns <b>429 Too Many Requests</b>, a production client retries with exponential backoff (a decorator), streams long answers to the UI (a generator), and logs the status code and latency of every HTTP call. You now know all three building blocks.`,
  labs: [
    { id: "d8-gen", kind: "guided", title: "A streaming generator",
      prompt: `<p>Write a generator <code>stream_tokens(text, chunk_size=4)</code> that yields the text in pieces of <code>chunk_size</code> characters (the last piece may be shorter), like an LLM streaming its answer. It must be a real generator (use <code>yield</code>), not a function returning a list.</p>`,
      starter: `def stream_tokens(text, chunk_size=4):
    pass

for piece in stream_tokens("Refunds take 7 days."):
    print(repr(piece))
`,
      tests: `
import inspect

def test_is_generator():
    assert inspect.isgenerator(stream_tokens("abc")), "Use yield so calling it returns a generator"

def test_chunks():
    assert list(stream_tokens("Refunds take 7 days.")) == ["Refu", "nds ", "take", " 7 d", "ays."]
    assert list(stream_tokens("abcde", chunk_size=2)) == ["ab", "cd", "e"]
    assert list(stream_tokens("")) == []

def test_rebuilds():
    t = "streaming makes long answers feel fast"
    assert "".join(stream_tokens(t, 5)) == t
`,
      hints: ["<code>for start in range(0, len(text), chunk_size):</code>", "<code>yield text[start:start + chunk_size]</code>"],
      solution: `def stream_tokens(text, chunk_size=4):
    for start in range(0, len(text), chunk_size):
        yield text[start:start + chunk_size]

for piece in stream_tokens("Refunds take 7 days."):
    print(repr(piece))` },
    { id: "d8-retry", kind: "independent", title: "Write a @retry decorator",
      prompt: `<p>Write <code>retry(max_attempts=3, exceptions=(ConnectionError,))</code>, a decorator factory. The wrapped function is called up to <code>max_attempts</code> times while it raises one of <code>exceptions</code>. If an attempt succeeds, return its result; if all attempts fail, <b>re-raise</b> the last error. Other exceptions must not be retried. Preserve the function name with <code>functools.wraps</code>.</p>`,
      starter: `import functools

def retry(max_attempts=3, exceptions=(ConnectionError,)):
    pass

calls = {"n": 0}

@retry(max_attempts=3)
def flaky():
    calls["n"] += 1
    if calls["n"] < 3:
        raise ConnectionError("temporary")
    return "ok"

print(flaky(), calls["n"])
`,
      tests: `
def test_succeeds_after_retries():
    state = {"n": 0}
    @retry(max_attempts=3)
    def f():
        state["n"] += 1
        if state["n"] < 3:
            raise ConnectionError("x")
        return "done"
    assert f() == "done" and state["n"] == 3

def test_gives_up():
    state = {"n": 0}
    @retry(max_attempts=2)
    def f():
        state["n"] += 1
        raise ConnectionError("down")
    try:
        f()
    except ConnectionError:
        assert state["n"] == 2, f"called {state['n']} times"
    else:
        raise AssertionError("should re-raise after the last attempt")

def test_other_errors_not_retried():
    state = {"n": 0}
    @retry(max_attempts=5)
    def f():
        state["n"] += 1
        raise ValueError("bug")
    try:
        f()
    except ValueError:
        pass
    assert state["n"] == 1, "ValueError is not in exceptions, so don't retry it"

def test_wraps_and_args():
    @retry()
    def add(a, b=1):
        "adds"
        return a + b
    assert add(2, b=3) == 5 and add.__name__ == "add" and add.__doc__ == "adds"
`,
      hints: ["Three levels: <code>retry(...)</code> returns <code>decorator(func)</code>, which returns <code>wrapper(*args, **kwargs)</code>.", "In the wrapper: <code>for attempt in range(1, max_attempts + 1): try: return func(*args, **kwargs)</code> …", "<code>except exceptions:</code> works with a tuple. On the last attempt, use a bare <code>raise</code> to re-raise."],
      solution: `import functools

def retry(max_attempts=3, exceptions=(ConnectionError,)):
    def decorator(func):
        @functools.wraps(func)
        def wrapper(*args, **kwargs):
            for attempt in range(1, max_attempts + 1):
                try:
                    return func(*args, **kwargs)
                except exceptions:
                    if attempt == max_attempts:
                        raise
        return wrapper
    return decorator

calls = {"n": 0}

@retry(max_attempts=3)
def flaky():
    calls["n"] += 1
    if calls["n"] < 3:
        raise ConnectionError("temporary")
    return "ok"

print(flaky(), calls["n"])`,
      explain: "Production version: add <code>time.sleep(base * 2 ** attempt + random.random())</code> between attempts (exponential backoff with jitter), and log each retry." },
    { id: "d8-transform", kind: "independent", title: "Transform an API response (offline sample)",
      prompt: `<p><code>RAW</code> contains real-shaped JSON from <code>https://jsonplaceholder.typicode.com/users</code> (trimmed). Write <code>transform(raw_json)</code> that returns a list of dicts <code>{"name", "email", "city", "company"}</code>, with the <b>email lower-cased</b>, sorted by name, and skipping users with no email.</p>`,
      starter: `import json

RAW = '''[
 {"id": 1, "name": "Leanne Graham", "email": "Sincere@april.biz", "address": {"city": "Gwenborough"}, "company": {"name": "Romaguera-Crona"}},
 {"id": 2, "name": "Ervin Howell", "email": "Shanna@melissa.tv", "address": {"city": "Wisokyburgh"}, "company": {"name": "Deckow-Crist"}},
 {"id": 3, "name": "Clementine Bauch", "email": "", "address": {"city": "McKenziehaven"}, "company": {"name": "Romaguera-Jacobson"}},
 {"id": 4, "name": "Chelsey Dietrich", "email": "Lucio_Hettinger@annie.ca", "address": {"city": "Roscoeview"}, "company": {"name": "Keebler LLC"}}
]'''

def transform(raw_json):
    pass

for row in transform(RAW):
    print(row)
`,
      tests: `
def test_transform():
    rows = transform(RAW)
    assert [r["name"] for r in rows] == ["Chelsey Dietrich", "Ervin Howell", "Leanne Graham"], [r["name"] for r in rows]
    assert rows[2] == {"name": "Leanne Graham", "email": "sincere@april.biz", "city": "Gwenborough", "company": "Romaguera-Crona"}

def test_returns_list_of_dicts():
    rows = transform(RAW)
    assert isinstance(rows, list) and all(set(r) == {"name", "email", "city", "company"} for r in rows)
`,
      hints: ["<code>users = json.loads(raw_json)</code>", "Nested access: <code>u[\"address\"][\"city\"]</code>, <code>u[\"company\"][\"name\"]</code>", "<code>sorted(rows, key=lambda r: r[\"name\"])</code>"],
      solution: `import json

RAW = '''[
 {"id": 1, "name": "Leanne Graham", "email": "Sincere@april.biz", "address": {"city": "Gwenborough"}, "company": {"name": "Romaguera-Crona"}},
 {"id": 2, "name": "Ervin Howell", "email": "Shanna@melissa.tv", "address": {"city": "Wisokyburgh"}, "company": {"name": "Deckow-Crist"}},
 {"id": 3, "name": "Clementine Bauch", "email": "", "address": {"city": "McKenziehaven"}, "company": {"name": "Romaguera-Jacobson"}},
 {"id": 4, "name": "Chelsey Dietrich", "email": "Lucio_Hettinger@annie.ca", "address": {"city": "Roscoeview"}, "company": {"name": "Keebler LLC"}}
]'''

def transform(raw_json):
    users = json.loads(raw_json)
    rows = [
        {
            "name": u["name"],
            "email": u["email"].lower(),
            "city": u.get("address", {}).get("city"),
            "company": u.get("company", {}).get("name"),
        }
        for u in users
        if u.get("email")
    ]
    return sorted(rows, key=lambda r: r["name"])

for row in transform(RAW):
    print(row)` },
    { id: "d8-http", kind: "local", title: "Call a real API from your laptop",
      prompt: `<p>The browser labs can't make real network calls, so this one runs on your machine (you installed <code>requests</code> on Day 5). Create <code>day08_api.py</code> with the <code>get_todo</code> example from Learn §5, add a line that prints the status code, and run it:</p>${sh`
> uv run day08_api.py
`}<p>Paste the output.</p>`,
      check: "delectus aut autem", success: "You called a real REST API with a timeout and error handling. Next stop: LLM APIs on Day 13.",
      failHelp: "Expected the todo title <code>delectus aut autem</code>. If you get a timeout, check your internet connection; if <code>ModuleNotFoundError</code>, run <code>uv add requests</code>.",
      hints: ["<code>r = requests.get(url, timeout=10); print(r.status_code); r.raise_for_status(); print(r.json()[\"title\"])</code>"] },
    { id: "d8-debug", kind: "debug", title: "Empty second pass + a decorator that eats results",
      prompt: `<p>Expected output:</p>${out`total chars: 13
longest: answer
log: shout called`}<p>But the "longest" line crashes and the decorated function returns None. Fix the 2 bugs, without removing the generator or the decorator.</p>`,
      starter: `import functools

log = []

def logged(func):
    @functools.wraps(func)
    def wrapper(*args, **kwargs):
        log.append(f"{func.__name__} called")
        func(*args, **kwargs)
    return wrapper

@logged
def shout(words):
    return max(words, key=len)

words = (w for w in ["ok", "answer", "yes", "no"])
print("total chars:", sum(len(w) for w in words))
print("longest:", shout(words))
print("log:", log[0])
`,
      tests: `
def test_output():
    assert __printed__.strip().splitlines() == ["total chars: 13", "longest: answer", "log: shout called"], __printed__

def test_wrapper_returns():
    assert shout(["a", "abc"]) == "abc"
`,
      hints: ["<code>words</code> is a generator: after <code>sum(...)</code> consumes it, it's empty. Make it a list.", "The wrapper calls <code>func</code> but doesn't <b>return</b> its result."],
      solution: `import functools

log = []

def logged(func):
    @functools.wraps(func)
    def wrapper(*args, **kwargs):
        log.append(f"{func.__name__} called")
        return func(*args, **kwargs)
    return wrapper

@logged
def shout(words):
    return max(words, key=len)

words = ["ok", "answer", "yes", "no"]
print("total chars:", sum(len(w) for w in words))
print("longest:", shout(words))
print("log:", log[0])` },
  ],
  quiz: [
    { id: "q1", q: "Calling a function that contains <code>yield</code>…", o: ["runs it fully", "returns a generator object without running the body yet", "raises an error", "returns None"], a: 1, e: "The body runs lazily on next().", tag: "generators", see: "gen" },
    { id: "q2", q: "Main advantage of generators?", o: ["They're faster at everything", "They produce items one at a time, using little memory", "They sort data", "They work on GPUs"], a: 1, e: "Lazy evaluation = constant memory.", tag: "generators", see: "gen" },
    { id: "q3", q: "<code>@timer</code> above <code>def f</code> means…", o: ["f = timer(f)", "timer = f(timer)", "f is called immediately", "nothing"], a: 0, e: "The decorator replaces the name with the wrapped function.", tag: "decorators", see: "deco" },
    { id: "q4", q: "Why use <code>functools.wraps</code>?", o: ["Speed", "To keep the original function's name/docstring on the wrapper", "To catch errors", "It's required syntax"], a: 1, e: "Otherwise every decorated function looks like 'wrapper'.", tag: "decorators", see: "deco" },
    { id: "q5", q: "HTTP 429 means…", o: ["Not found", "Unauthorized", "Too many requests (rate limited)", "Server error"], a: 2, e: "Slow down and retry with backoff.", tag: "http", see: "http" },
    { id: "q6", q: "HTTP 401 from an LLM API most likely means…", o: ["the model is down", "a missing/invalid API key", "a bad prompt", "you're offline"], a: 1, e: "401 = authentication failed.", tag: "http", see: "http" },
    { id: "q7", q: "What does <code>r.raise_for_status()</code> do?", o: ["Prints the status", "Raises an exception for 4xx/5xx responses", "Retries the request", "Returns JSON"], a: 1, e: "It turns error statuses into exceptions you can handle.", tag: "requests", see: "requests" },
    { id: "q8", q: "Where should an API key live?", o: ["In the code", "In an environment variable / .env file that is git-ignored", "In the README", "In a comment"], a: 1, e: "Never commit secrets.", tag: "security", see: "env" },
  ],
  interview: {
    q: "Your app's LLM calls suddenly start failing. Some get 429, some time out after a long hang, and a few get 401. Explain what each means and how you'd make the client resilient.",
    rubric: ["429 = rate limit → retry with exponential backoff + jitter, respect Retry-After, limit concurrency", "Hangs → always set a timeout; treat timeouts as retryable with a cap", "401 = auth problem (missing/expired/rotated key, wrong env var) → don't retry; alert/fix config", "Caps: max attempts/overall deadline so retries don't multiply cost or latency", "Observability: log status codes, latency and retry counts per call; maybe fall back to another model/provider"],
    answer: "<b>429</b> means we're <b>rate limited</b>: retry with exponential backoff plus jitter, honour <code>Retry-After</code> if present, and reduce concurrency or batch requests. <b>Hangs</b> mean there's no timeout: every call needs one (e.g. 30 s), and timeouts are retryable within a cap. <b>401</b> is <b>authentication</b>: retrying won't help, so I'd check that the key env var is set in that environment and hasn't expired or been rotated, then alert. I'd put this logic in one <code>@retry</code>-style wrapper with a maximum number of attempts and an overall deadline, so retries can't multiply cost or latency. I'd log status code, latency and attempt count for every call, and optionally <b>fall back</b> to a secondary model when the primary is saturated.",
    followup: "Why add random jitter to backoff when you have many clients?",
  },
};
