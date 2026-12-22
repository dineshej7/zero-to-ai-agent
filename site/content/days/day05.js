import { py, sh, out, trace } from "../../js/ui.js";

export default {
  day: 5,
  title: "Functions, modules, packages & environments",
  prerequisites: [{ label: "Day 4: loops", day: 4 }, { label: "Day 1: uv project", day: 1 }],
  objectives: [
    "Write functions with parameters, defaults and keyword arguments, and <b>return</b> results (not print them)",
    "Explain variable <b>scope</b>: why a variable inside a function isn't visible outside",
    "Avoid the mutable-default-argument trap",
    "Split code into <b>modules</b>, and use <code>if __name__ == \"__main__\":</code>",
    "Add packages with <code>uv add</code> and explain <code>pyproject.toml</code>, <code>uv.lock</code> and <code>.venv</code>",
  ],
  why: {
    story: `<b>Every LLM application is a chain of small functions:</b>
${py`
def answer(question: str) -> str:
    context = retrieve(question)            # find relevant docs
    prompt = build_prompt(question, context) # assemble the prompt
    reply = call_llm(prompt)                 # talk to the model
    return add_citations(reply, context)     # post-process
`}
      Each function does <b>one job</b>, can be <b>tested alone</b>, and can be <b>swapped</b> (a different LLM, a better retriever) without touching the rest. Frameworks like LangChain and LangGraph are mostly ways of composing functions like these. If you understand functions deeply, frameworks stop being magic.`,
    uses: ["<code>build_prompt()</code>, <code>call_llm()</code>, <code>parse_reply()</code>: the core pipeline", "Tools for agents are just Python functions with clear inputs and outputs (Day 17, Day 26)", "Packages: <code>uv add google-genai pydantic chromadb</code>", "Modules keep a project readable: <code>ingest.py</code>, <code>retrieve.py</code>, <code>api.py</code>"],
    interview: ["\"What's wrong with <code>def f(items=[])</code>?\" is a top-10 Python interview question", "Return vs print: returning values makes code testable", "Reproducible environments (lock files) separate engineers from notebook users"],
  },
  path: { past: ["Variables", "Strings", "Collections", "Loops"], now: "Functions & modules", next: ["Files & errors", "OOP", "APIs", "…", "LLM pipelines"] },
  watch: [
    { kind: "YouTube (free)", primary: true, title: "Python Tutorial for Beginners 8: Functions", by: "Corey Schafer", url: "https://www.youtube.com/watch?v=9Os0o3wzS_I", minutes: 22,
      objectives: ["What's the difference between a function <i>returning</i> a value and <i>printing</i> it?", "What are <code>*args</code> and <code>**kwargs</code> used for?", "How do default argument values work?"] },
    { kind: "YouTube (free)", primary: true, title: "Python Tutorial for Beginners 9: Import Modules and Exploring The Standard Library", by: "Corey Schafer", url: "https://www.youtube.com/watch?v=CqvZ3vGoGs0", minutes: 22,
      objectives: ["What happens when you <code>import</code> a module (where does Python look)?", "<code>import x</code> vs <code>from x import y</code>: which do you prefer and why?", "Name 3 standard-library modules and what they do"] },
    { kind: "YouTube (free)", primary: false, title: "Python Tutorial: UV - A Faster, All-in-One Package Manager", by: "Corey Schafer", url: "https://www.youtube.com/watch?v=AMdG7IjgSPM", minutes: 15,
      part: "The <b>second half</b>: adding/removing packages, the lock file, dependency groups.", objectives: ["What's in <code>uv.lock</code>, and why commit it?", "What's a dev dependency?"] },
    { kind: "Udemy", primary: false, title: "The Complete Python Bootcamp From Zero to Hero in Python", by: "Jose Portilla", url: "https://www.udemy.com/course/complete-python-bootcamp/",
      part: "Section <b>Methods and Functions</b> (incl. <b>*args and **kwargs</b>, <b>Lambda Expressions, Map and Filter</b>, <b>Nested Statements and Scope</b>) and section <b>Modules and Packages</b>." },
  ],
  learn: [
    { id: "def", title: "1. Defining and calling functions", html: `
${py`
def estimate_tokens(text):
    """Rough rule of thumb: ~4 characters per token in English."""
    return len(text) // 4

n = estimate_tokens("How do I reset my password?")
print(n)   # 6
`}
${trace(["Step", "What happens"], [
  ["1. <code>def</code>", "Python stores the function under the name <code>estimate_tokens</code>. Nothing inside runs yet."],
  ["2. call", "<code>estimate_tokens(\"How do…\")</code> creates a fresh local variable <code>text</code> pointing to that string"],
  ["3. body", "<code>len(text)</code> = 27, then <code>27 // 4</code> = 6"],
  ["4. <code>return</code>", "Sends 6 back to the caller and ends the function. <code>n</code> now points to 6"],
])}
<p>The triple-quoted string is a <b>docstring</b>: it documents what the function does, and VS Code shows it on hover. Write one for every function you share.</p>
<h4>return vs print</h4>
<p><code>print</code> shows a value to a human and then it's gone. <code>return</code> gives the value back to the <b>code</b>, so it can be stored, tested, or passed to the next function. A function with no <code>return</code> gives back <code>None</code>. Rule: functions that compute something should <b>return</b>; only the outermost layer prints.</p>` },
    { id: "params", title: "2. Parameters: positional, default, keyword", html: `
${py`
def estimate_cost(tokens, price_per_1k=0.0003, currency="USD"):
    cost = tokens / 1000 * price_per_1k
    return f"{cost:.6f} {currency}"

estimate_cost(412)                          # uses both defaults -> '0.000124 USD'
estimate_cost(412, 0.002)                   # positional override
estimate_cost(412, currency="INR")          # keyword: skip to the one you need
estimate_cost(tokens=412, price_per_1k=0.01)
`}
<ul><li>Parameters with defaults must come <b>after</b> those without.</li>
<li><b>Keyword arguments</b> make calls self-documenting: <code>call_llm(prompt, temperature=0.2, max_tokens=500)</code>. LLM SDKs use them everywhere.</li>
<li><code>*args</code> collects extra positional arguments into a tuple; <code>**kwargs</code> collects extra keyword arguments into a dict. You'll see <code>**kwargs</code> in SDKs that pass options through.</li></ul>
<h4>Type hints (preview of Day 7)</h4>
${py`
def estimate_cost(tokens: int, price_per_1k: float = 0.0003) -> float:
    return tokens / 1000 * price_per_1k
`}
<p>Hints don't change how the code runs; they document intent and let VS Code and tools catch mistakes. Pydantic (Day 15) and FastAPI (Day 34) use them to <b>validate data automatically</b>.</p>` },
    { id: "scope", title: "3. Scope: where a variable is visible", html: `
${py`
model = "gemini-flash"          # global (module-level)

def call(prompt):
    model = "llama3.2"          # a NEW local variable; it doesn't touch the global
    retries = 3                 # local
    return f"{model}: {prompt}"

print(call("hi"))   # llama3.2: hi
print(model)        # gemini-flash   (unchanged)
print(retries)      # NameError: retries only exists inside call()
`}
<p>Python looks names up in order: <b>L</b>ocal → <b>E</b>nclosing function → <b>G</b>lobal → <b>B</b>uilt-in (LEGB). Each call gets fresh local variables, which disappear when it returns. Pass data in as <b>parameters</b> and out with <b>return</b>; avoid changing globals from inside functions (the <code>global</code> keyword exists, but needing it is usually a design smell).</p>` },
    { id: "trap", title: "4. The mutable default trap", html: `
${py`
def add_message(msg, history=[]):     # ❌ the [] is created ONCE, when def runs
    history.append(msg)
    return history

print(add_message("a"))   # ['a']
print(add_message("b"))   # ['a', 'b']   <- user B sees user A's chat!
`}
<p>Default values are evaluated <b>once</b>, when the function is defined, not on every call. So every call without <code>history</code> shares the <i>same</i> list. In a chatbot server, that leaks one user's conversation into another's: a real privacy bug.</p>
${py`
def add_message(msg, history=None):   # ✅ the standard fix
    if history is None:
        history = []
    history.append(msg)
    return history
`}` },
    { id: "lambda", title: "5. Functions are values (and lambda)", html: `
${py`
def shout(s): return s.upper()
f = shout              # no parentheses: the function itself, not a call
print(f("hi"))         # HI

chunks = [("d1", 0.42), ("d2", 0.91), ("d3", 0.67)]
best_first = sorted(chunks, key=lambda pair: pair[1], reverse=True)
# [('d2', 0.91), ('d3', 0.67), ('d1', 0.42)]
`}
<p>Functions can be stored in variables, passed to other functions (<code>key=</code>), and returned. <code>lambda</code> makes a tiny unnamed function for one expression. Sorting retrieved chunks by score, as above, is something you'll do in every RAG system. This idea (functions as values) is also the basis of decorators (Day 8) and agent tools (Day 26).</p>` },
    { id: "modules", title: "6. Modules, packages and if __name__ == \"__main__\"", html: `
<p>A <b>module</b> is just a <code>.py</code> file. A <b>package</b> is a folder of modules (traditionally with an <code>__init__.py</code>). Splitting code makes it readable and reusable.</p>
${sh`
genai-course/
├── pyproject.toml
├── textutils.py       # module: your helper functions
└── main.py            # uses them
`}
${py`
# textutils.py
def estimate_tokens(text: str) -> int:
    return len(text) // 4

if __name__ == "__main__":       # only runs when you run THIS file directly
    print(estimate_tokens("quick self-test"))
`}
${py`
# main.py
from textutils import estimate_tokens
print(estimate_tokens("Hello world, this is a prompt"))   # 7
`}
<p>When Python runs a file directly, its <code>__name__</code> is <code>"__main__"</code>; when it's imported, <code>__name__</code> is the module's name. So the self-test runs with <code>uv run textutils.py</code> but <b>not</b> when <code>main.py</code> imports it.</p>
<p><b>Standard library</b> (built in, nothing to install): <code>math</code>, <code>random</code>, <code>datetime</code>, <code>json</code>, <code>csv</code>, <code>pathlib</code>, <code>logging</code>, <code>collections</code>, <code>itertools</code>, <code>asyncio</code>, <code>re</code>…</p>` },
    { id: "uv", title: "7. Third-party packages with uv", html: `
${sh`
> uv add requests            # installs it into .venv AND records it in pyproject.toml + uv.lock
> uv add --dev pytest ruff   # tools only needed for development
> uv remove requests
> uv sync                    # recreate .venv exactly from uv.lock (e.g. after git clone)
> uv run main.py             # run with the project's environment
`}
${trace(["File/folder", "What it is", "Commit to Git?"], [
  ["<code>pyproject.toml</code>", "What your project needs (name, Python version, dependencies)", "✅ yes"],
  ["<code>uv.lock</code>", "The <b>exact</b> versions resolved, so everyone gets the same install", "✅ yes"],
  ["<code>.venv/</code>", "The installed packages themselves (large, machine-specific)", "❌ no (already in .gitignore)"],
])}
<p>Why this matters in GenAI: libraries like LangChain change fast. Without a lock file, your project can break next month when a new version installs. With <code>uv.lock</code> it's <b>reproducible</b>, which is an interview keyword.</p>` },
  ],
  walkthrough: {
    intro: `<p>A small, testable prompt pipeline built from functions. Save as <code>day05_prompt.py</code>.</p>`,
    code: `def clean(text: str) -> str:
    return " ".join(text.split())

def estimate_tokens(text: str) -> int:
    return max(1, len(text) // 4)

def build_prompt(question: str, context: list[str] | None = None, style: str = "concise") -> str:
    if context is None:
        context = []
    lines = [f"Answer in a {style} way."]
    if context:
        lines.append("Use ONLY this context:")
        lines += [f"- {c}" for c in context]
    lines.append(f"Question: {clean(question)}")
    return "\\n".join(lines)

prompt = build_prompt("  How long do   refunds take? ", context=["Refunds take 7 days."])
print(prompt)
print("tokens ~", estimate_tokens(prompt))`,
    lines: [
      ["1–2", "<code>split()</code> breaks on any whitespace, and <code>\" \".join</code> rebuilds the text with single spaces", "<code>\"How long do refunds take?\"</code>"],
      ["4–5", "<code>max(1, …)</code> ensures at least 1 token, even for very short text", "a defensive edge case"],
      ["7", "Type hints: <code>list[str] | None</code> means \"a list of strings, or None\"", "the safe default pattern from §4"],
      ["10", "Start a list of prompt lines", "<code>['Answer in a concise way.']</code>"],
      ["11–13", "Only add the context block if there's context; <code>+=</code> extends the list", "adds 2 lines"],
      ["15", "Join with newlines, and <b>return</b> the string (no printing inside)", "a 4-line prompt"],
      ["17", "A keyword argument for clarity", ""],
    ],
    output: `Answer in a concise way.
Use ONLY this context:
- Refunds take 7 days.
Question: How long do refunds take?
tokens ~ 26`,
    after: `<div class="callout small"><b>Connect it:</b> this <code>build_prompt</code> is the "augmented" part of Retrieval-Augmented Generation. On Day 21 the <code>context</code> list will come from your retriever, and the "Use ONLY this context" instruction is a grounding technique you'll evaluate.</div>`,
  },
  mistakes: [
    ["Printing inside a function instead of returning", "The caller gets <code>None</code>, so you can't test or reuse the value", "<code>return</code> the value; print at the top level"],
    ["<code>def f(x, items=[])</code>", "State leaks between calls (and between users!)", "<code>items=None</code>, then create the list inside"],
    ["Calling without parentheses: <code>result = estimate_tokens</code>", "<code>result</code> is the function itself, not a number", "<code>estimate_tokens(text)</code>"],
    ["Naming your file <code>json.py</code> or <code>random.py</code>", "Your file <i>shadows</i> the standard library, causing strange import errors", "Use specific names: <code>json_tools.py</code>"],
    ["<code>pip install</code> into the wrong Python", "\"ModuleNotFoundError\" even though you installed it", "<code>uv add</code> + <code>uv run</code> always use the project's .venv"],
  ],
  realWorld: `<b>Real-world link:</b> when you give an LLM a <b>tool</b> (Day 17), you hand it a Python function plus a description of its parameters. The model decides when to call it and with which arguments. Clear names, type hints and docstrings directly improve how well the model uses your tools.`,
  labs: [
    { id: "d5-cost", kind: "guided", title: "A cost function with defaults",
      prompt: `<p>Write <code>estimate_cost(prompt_tokens, output_tokens, input_price=0.10, output_price=0.40)</code>. Prices are <b>USD per 1 million tokens</b> (realistic for small models). It must <b>return</b> the cost as a float, rounded to 6 decimals. Don't print inside the function.</p>
      <p>Example: <code>estimate_cost(350, 62)</code> → (350 × 0.10 + 62 × 0.40) / 1,000,000 = <code>5.98e-05</code>, which is 0.0000598.</p>`,
      starter: `def estimate_cost(prompt_tokens, output_tokens, input_price=0.10, output_price=0.40):
    # return the cost in USD, rounded to 6 decimals
    pass

print(estimate_cost(350, 62))
`,
      tests: `
def test_default_prices():
    assert estimate_cost(350, 62) == 6e-05 or abs(estimate_cost(350, 62) - 0.00006) < 1e-9, estimate_cost(350, 62)

def test_custom_prices():
    assert estimate_cost(1_000_000, 0, input_price=2.0) == 2.0
    assert estimate_cost(0, 1_000_000, output_price=8.0) == 8.0

def test_returns_not_prints():
    import io, sys
    buf = io.StringIO(); old = sys.stdout; sys.stdout = buf
    try:
        value = estimate_cost(10, 10)
    finally:
        sys.stdout = old
    assert isinstance(value, float), "Return a float"
    assert buf.getvalue() == "", "Don't print inside the function: return the value"
`,
      hints: ["Cost = (prompt_tokens × input_price + output_tokens × output_price) / 1_000_000", "<code>round(value, 6)</code> rounds to 6 decimals. Note 0.0000598 rounds to 0.00006.", "Replace <code>pass</code> with <code>return round(…, 6)</code>"],
      solution: `def estimate_cost(prompt_tokens, output_tokens, input_price=0.10, output_price=0.40):
    """Cost in USD. Prices are per 1 million tokens."""
    cost = (prompt_tokens * input_price + output_tokens * output_price) / 1_000_000
    return round(cost, 6)

print(estimate_cost(350, 62))` },
    { id: "d5-router", kind: "independent", title: "Pick the cheapest model that fits",
      prompt: `<p>Write <code>choose_model(prompt_tokens, needs_reasoning=False, models=MODELS)</code> that returns the <b>name</b> of the cheapest model that:</p>
      <ul><li>has <code>context_window</code> ≥ <code>prompt_tokens</code>, and</li><li>has <code>reasoning</code> True if <code>needs_reasoning</code> is True.</li></ul>
      <p>If no model fits, return <code>None</code>. (This is "model routing", a real cost-control technique covered again on Day 16.)</p>`,
      starter: `MODELS = [
    {"name": "big-reasoner", "price": 2.00, "context_window": 200_000, "reasoning": True},
    {"name": "flash-lite",   "price": 0.10, "context_window": 32_000,  "reasoning": False},
    {"name": "flash",        "price": 0.30, "context_window": 1_000_000, "reasoning": True},
]

def choose_model(prompt_tokens, needs_reasoning=False, models=MODELS):
    pass

print(choose_model(5_000))
print(choose_model(5_000, needs_reasoning=True))
print(choose_model(2_000_000))
`,
      tests: `
def test_cheapest():
    assert choose_model(5_000) == "flash-lite"

def test_reasoning():
    assert choose_model(5_000, needs_reasoning=True) == "flash"

def test_context():
    assert choose_model(100_000) == "flash"
    assert choose_model(2_000_000) is None

def test_custom_models():
    mine = [{"name": "a", "price": 1, "context_window": 10, "reasoning": False}]
    assert choose_model(5, models=mine) == "a"
    assert choose_model(5, needs_reasoning=True, models=mine) is None
`,
      hints: ["Filter first: <code>fits = [m for m in models if m[\"context_window\"] &gt;= prompt_tokens and (m[\"reasoning\"] or not needs_reasoning)]</code>", "If <code>fits</code> is empty, return None.", "<code>min(fits, key=lambda m: m[\"price\"])[\"name\"]</code>"],
      solution: `MODELS = [
    {"name": "big-reasoner", "price": 2.00, "context_window": 200_000, "reasoning": True},
    {"name": "flash-lite",   "price": 0.10, "context_window": 32_000,  "reasoning": False},
    {"name": "flash",        "price": 0.30, "context_window": 1_000_000, "reasoning": True},
]

def choose_model(prompt_tokens, needs_reasoning=False, models=MODELS):
    fits = [
        m for m in models
        if m["context_window"] >= prompt_tokens and (m["reasoning"] or not needs_reasoning)
    ]
    if not fits:
        return None
    return min(fits, key=lambda m: m["price"])["name"]

print(choose_model(5_000))
print(choose_model(5_000, needs_reasoning=True))
print(choose_model(2_000_000))` },
    { id: "d5-debug", kind: "debug", title: "Two users, one shared chat history",
      prompt: `<p>Each user's session should start with an empty history. Instead, user B sees user A's messages, and <code>summary</code> is <code>None</code>. Fix both bugs. Expected output:</p>${out`A: ['hi from A']
B: ['hi from B']
summary: 2 messages total`}`,
      starter: `def add_message(text, history=[]):
    history.append(text)
    return history

def summarize(*histories):
    total = sum(len(h) for h in histories)
    print(f"{total} messages total")

a = add_message("hi from A")
b = add_message("hi from B")
print("A:", a)
print("B:", b)
summary = summarize(a, b)
print("summary:", summary)
`,
      tests: `
def test_independent_histories():
    x = add_message("one")
    y = add_message("two")
    assert x == ["one"] and y == ["two"], f"x={x}, y={y}"

def test_explicit_history_still_works():
    h = ["old"]
    assert add_message("new", h) == ["old", "new"]

def test_output():
    assert __printed__.strip().splitlines() == ["A: ['hi from A']", "B: ['hi from B']", "summary: 2 messages total"], __printed__
`,
      hints: ["The default <code>[]</code> is created once and shared by every call. Use <code>history=None</code> and create a new list inside.", "<code>summarize</code> prints instead of returning, so <code>summary</code> is None. Return the string instead."],
      solution: `def add_message(text, history=None):
    if history is None:
        history = []
    history.append(text)
    return history

def summarize(*histories):
    total = sum(len(h) for h in histories)
    return f"{total} messages total"

a = add_message("hi from A")
b = add_message("hi from B")
print("A:", a)
print("B:", b)
summary = summarize(a, b)
print("summary:", summary)` },
    { id: "d5-uv", kind: "local", title: "Add a real package with uv",
      prompt: `<p>In your <code>genai-course</code> folder:</p>${sh`
> uv add requests
> uv run python -c "import requests; print('requests', requests.__version__)"
`}<p>Open <code>pyproject.toml</code> and find <code>requests</code> under <code>dependencies</code>. Then commit <code>pyproject.toml</code> and <code>uv.lock</code>. Paste the output of the second command.</p>`,
      check: "requests\\s+2\\.\\d+", success: "requests is installed in your project's .venv and recorded in the lock file. You'll use it on Day 8.",
      failHelp: "Expected something like <code>requests 2.32.x</code>. Make sure you're inside the project folder (the one with <code>pyproject.toml</code>).",
      hints: ["If you get ModuleNotFoundError, you probably ran plain <code>python</code> instead of <code>uv run python</code>."] },
  ],
  quiz: [
    { id: "q1", q: "A function with no <code>return</code> statement returns…", o: ["0", "\"\"", "None", "the last printed value"], a: 2, e: "Every function returns something; by default that's None.", tag: "functions", see: "def" },
    { id: "q2", q: "<code>def f(a, b=2): return a * b</code>. What is <code>f(3, b=5)</code>?", o: ["6", "15", "10", "Error"], a: 1, e: "The keyword argument overrides the default: 3 × 5.", tag: "parameters", see: "params" },
    { id: "q3", q: "Why is <code>def f(x, cache={})</code> dangerous?", o: ["Dicts can't be defaults", "The same dict is shared across all calls", "It's slower", "It raises a SyntaxError"], a: 1, e: "Defaults are evaluated once, at definition time.", tag: "mutable defaults", see: "trap" },
    { id: "q4", q: "A variable created inside a function is…", o: ["global", "local to that call", "shared by all functions", "a constant"], a: 1, e: "Locals exist only during that call (LEGB lookup).", tag: "scope", see: "scope" },
    { id: "q5", q: "Code under <code>if __name__ == \"__main__\":</code> runs when…", o: ["the module is imported", "the file is run directly", "always", "never"], a: 1, e: "When imported, __name__ is the module's name, so the block is skipped.", tag: "modules", see: "modules" },
    { id: "q6", q: "Which file pins the EXACT installed versions?", o: ["pyproject.toml", "uv.lock", ".venv", "README.md"], a: 1, e: "pyproject says what you need; uv.lock records exactly what was resolved.", tag: "packaging", see: "uv" },
    { id: "q7", q: "<code>sorted(pairs, key=lambda p: p[1], reverse=True)</code> sorts by…", o: ["first item, ascending", "second item, descending", "length", "alphabetically"], a: 1, e: "The key picks p[1]; reverse=True puts the highest first.", tag: "lambda", see: "lambda" },
    { id: "q8", q: "Should <code>.venv/</code> be committed to Git?", o: ["Yes, always", "No: it's machine-specific and rebuilt with uv sync", "Only on Windows", "Only if it's small"], a: 1, e: "Commit pyproject.toml + uv.lock; others recreate .venv with uv sync.", tag: "packaging", see: "uv" },
  ],
  interview: {
    q: "Your teammate's chatbot server sometimes shows one user's previous messages to a different user. The code has <code>def get_history(user_id, history=[])</code>. Explain the root cause and the fix, using the incident format (Symptom → Root cause → Fix → Prevention).",
    rubric: ["Symptom stated: cross-user data leakage (a privacy/security issue, not just a bug)", "Root cause: default values are evaluated once at function definition, so the list is shared across calls", "Fix: history=None plus create a new list inside (or store history per user in a dict/DB)", "Prevention: a unit test with two users, plus a linter rule (ruff B006) and code review", "Mentions impact/severity and checking logs for affected users"],
    answer: "<b>Symptom:</b> users see other users' messages. That's a <b>data leak</b>, so I'd treat it as a high-severity incident. <b>Root cause:</b> Python evaluates default arguments <b>once</b>, when the function is defined, so <code>history=[]</code> is a single list shared by every call that doesn't pass one. Every user appends to the same list. <b>Fix:</b> use <code>history=None</code> and create a new list inside the function, or better, store history per <code>user_id</code> in a dict or database. <b>Validation:</b> a unit test that creates two users and asserts their histories are independent. <b>Prevention:</b> enable the linter rule (ruff <code>B006</code> flags mutable defaults), add the test to CI, and check the logs to find which users were affected.",
    followup: "If history is stored in a module-level dict keyed by user_id, what problem appears when you run 4 server processes?",
  },
  weekend: {
    title: "Weekend block: refactor your data-quality report into a module",
    html: `<p>Turn yesterday's mini-project into reusable functions. This becomes the start of <b>Project 1</b>.</p>${sh`
genai-course/
├── quality.py     # functions: check_emails(records), find_duplicates(records), check_ages(records), build_report(records)
└── day05_main.py  # imports build_report, runs it on the sample data, prints the report
`}<ol>
      <li>Each check gets its own function that <b>returns</b> a list of ids (no printing).</li>
      <li><code>build_report(records)</code> calls them and returns the report dict.</li>
      <li>Add an <code>if __name__ == "__main__":</code> self-test in <code>quality.py</code>.</li>
      <li>Run <code>uv run day05_main.py</code>, then commit: <code>git commit -am "Refactor quality checks into module"</code> (or add new files first with <code>git add .</code>).</li></ol>
      <div class="callout small">Stuck? That's normal: it's the first time you're combining several concepts. Do one function at a time and run after each one.</div>`,
    checks: [{ id: "wk-module", label: "quality.py has separate check functions that return values" }, { id: "wk-run", label: "day05_main.py runs and prints the same report as Day 4" }, { id: "wk-commit", label: "Committed to Git" }],
  },
};
