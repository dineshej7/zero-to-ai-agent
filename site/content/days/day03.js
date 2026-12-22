import { py, out, trace } from "../../js/ui.js";

export default {
  day: 3,
  title: "Collections: lists, tuples, dicts & sets",
  prerequisites: [{ label: "Day 1: variables & types", day: 1 }, { label: "Day 2: indexing & slicing", day: 2 }],
  objectives: [
    "Store and change ordered data with <b>lists</b>, and avoid the aliasing bug",
    "Use <b>tuples</b> for fixed records and unpack them",
    "Look up data by key with <b>dicts</b>, safely with <code>.get()</code>",
    "Remove duplicates and compare groups with <b>sets</b>",
    "Navigate <b>nested JSON-shaped data</b>, exactly what LLM APIs return",
  ],
  why: {
    story: `<b>This is (simplified) what an LLM API sends back to your code:</b>
${py`
response = {
    "model": "gemini-flash",
    "candidates": [
        {"content": {"parts": [{"text": "Refunds take 7 days."}]}, "finish_reason": "STOP"}
    ],
    "usage": {"prompt_tokens": 350, "output_tokens": 62},
}
`}
      To get the answer text you write <code>response["candidates"][0]["content"]["parts"][0]["text"]</code>, which is a <b>dict → list → dict → dict → list → dict</b> path. And a chat conversation is a <b>list of dicts</b>: <code>[{"role": "user", "content": "…"}, {"role": "assistant", "content": "…"}]</code>. If you can't move through these structures confidently, you can't build GenAI apps. Today you'll learn exactly that.`,
    uses: ["Chat history = list of message dicts", "API responses & tool-call arguments = nested dicts", "Document metadata (<code>{\"source\": \"policy.pdf\", \"page\": 3}</code>) in RAG", "Sets for de-duplicating retrieved chunks and checking required fields"],
    interview: ["\"List vs tuple vs dict vs set, and when to use each\" is asked constantly", "The aliasing bug (<code>b = a</code> then <code>a.append()</code>) is a classic screening question", "Choosing a dict or set for O(1) lookups instead of searching a list shows performance awareness"],
  },
  path: { past: ["Setup", "Strings & decisions"], now: "Collections", next: ["Loops", "Functions", "Files & JSON", "…", "LLM API responses"] },
  watch: [
    { kind: "YouTube (free)", primary: true, title: "Python Tutorial for Beginners 4: Lists, Tuples, and Sets", by: "Corey Schafer", url: "https://www.youtube.com/watch?v=W8KRzm-HUcc", minutes: 30,
      objectives: ["What's the difference between <code>append</code> and <code>extend</code>?", "<code>sorted(x)</code> vs <code>x.sort()</code>: which changes the original?", "Why is checking membership in a set faster than in a list?"] },
    { kind: "YouTube (free)", primary: true, title: "Python Tutorial for Beginners 5: Dictionaries - Working with Key-Value Pairs", by: "Corey Schafer", url: "https://www.youtube.com/watch?v=daefaLgNkw0", minutes: 10,
      objectives: ["What happens when you access a key that doesn't exist?", "How does <code>.get()</code> help?", "How do you loop over keys and values together? (preview of tomorrow)"] },
    { kind: "Udemy", primary: false, title: "The Complete Python Bootcamp From Zero to Hero in Python", by: "Jose Portilla", url: "https://www.udemy.com/course/complete-python-bootcamp/",
      part: "Section <b>Python Object and Data Structure Basics</b> → <b>Lists</b>, <b>Dictionaries</b>, <b>Tuples</b>, <b>Sets and Booleans</b> lectures." },
  ],
  learn: [
    { id: "lists", title: "1. Lists: ordered and changeable", html: `
${py`
models = ["gemini-flash", "llama3.2"]
models.append("phi4-mini")        # add to the end
models.insert(0, "qwen3")         # add at position 0
first = models[0]                 # 'qwen3'
models.remove("llama3.2")         # remove by value
last = models.pop()               # remove AND return the last item
print(models, last)               # ['qwen3', 'gemini-flash'] phi4-mini
`}
${trace(["After", "models"], [["line 1", "['gemini-flash', 'llama3.2']"], ["append", "['gemini-flash', 'llama3.2', 'phi4-mini']"], ["insert(0, …)", "['qwen3', 'gemini-flash', 'llama3.2', 'phi4-mini']"], ["remove", "['qwen3', 'gemini-flash', 'phi4-mini']"], ["pop()", "['qwen3', 'gemini-flash'] (returns 'phi4-mini')"]])}
<p>Lists support the same indexing and slicing as strings (<code>models[-1]</code>, <code>models[:2]</code>), plus <code>len()</code>, <code>in</code>, <code>sorted(models)</code> (returns a new list) and <code>models.sort()</code> (changes this list and returns <code>None</code>).</p>
<h4>⚠️ The aliasing bug (remember Day 1's name tags?)</h4>
${py`
history = ["hi"]
backup = history          # NOT a copy: a second name tag on the SAME list
history.append("bye")
print(backup)             # ['hi', 'bye']  <- surprise!
safe = history.copy()     # a real copy (or list(history), or history[:])
`}
<p>Because lists are <b>mutable</b>, two names pointing at the same list both see the change. Ints and strings never surprise you like this because they can't be changed in place.</p>` },
    { id: "tuples", title: "2. Tuples: fixed records you can unpack", html: `
${py`
config = ("gemini-flash", 0.2, 1024)      # (model, temperature, max_tokens)
model, temperature, max_tokens = config   # unpacking
print(model, temperature)                 # gemini-flash 0.2
`}
<p>A tuple is like a list that <b>can't change</b>. Use it for a small, fixed group of values whose positions have meaning: coordinates, a (key, value) pair, or several values returned from one function. Being immutable makes it <b>hashable</b>, so it can be a dict key: <code>cache[("gemini", "hello")] = "Hi!"</code>.</p>` },
    { id: "dicts", title: "3. Dictionaries: look things up by name", html: `
${py`
usage = {"prompt_tokens": 350, "output_tokens": 62}
usage["output_tokens"]                 # 62
usage["total"] = 412                   # add a new key
usage.get("cost")                      # None (no crash)
usage.get("cost", 0.0)                 # 0.0  (your default)
"total" in usage                       # True: checks KEYS
list(usage.keys())                     # ['prompt_tokens', 'output_tokens', 'total']
`}
<p>A dict maps <b>keys → values</b>. Keys must be unique and hashable (str, int, tuple); values can be anything, including other dicts and lists. Lookup by key is <b>instant</b> no matter how big the dict is (it's a hash table), unlike searching a list item by item.</p>
<div class="callout warn small"><code>usage["cost"]</code> on a missing key raises <code>KeyError: 'cost'</code>. Real API data often has optional fields, so use <code>.get()</code> when a key might be missing.</div>` },
    { id: "sets", title: "4. Sets: unique items and fast membership", html: `
${py`
tags = ["rag", "python", "RAG", "rag", "agents"]
unique = set(t.lower() for t in tags)   # {'rag', 'python', 'agents'} (order not guaranteed)
required = {"model", "temperature", "max_tokens"}
provided = {"model", "temperature"}
missing = required - provided           # {'max_tokens'}  (set difference)
`}
${trace(["Operation", "Symbol", "Meaning"], [["union", "<code>a | b</code>", "everything in either"], ["intersection", "<code>a &amp; b</code>", "only in both"], ["difference", "<code>a - b</code>", "in a but not b"]])}
<p>Data-governance use: <code>required_fields - record.keys()</code> instantly tells you which fields are missing. You'll use this in Project 1.</p>` },
    { id: "choose", title: "5. Which structure should I use?", html: `
${trace(["Need", "Use", "GenAI example"], [
  ["Ordered items that grow and change", "<b>list</b>", "chat messages, retrieved chunks"],
  ["A small fixed record", "<b>tuple</b>", "(model, temperature) config, (doc_id, score)"],
  ["Look up by a name or ID", "<b>dict</b>", "a document by ID, token usage fields, JSON"],
  ["Uniqueness / fast \"is it in?\"", "<b>set</b>", "seen document IDs, allowed tools"],
])}` },
    { id: "nested", title: "6. Nested data: walk the path one step at a time", html: `
<p>Take the API response from the top of this lesson. Never write the whole path in one go while debugging; walk it step by step and check the type at each step:</p>
${trace(["Expression", "Type", "Value"], [
  ["<code>response[\"candidates\"]</code>", "list", "[ {…} ] (1 item)"],
  ["<code>…[0]</code>", "dict", "{\"content\": {…}, \"finish_reason\": \"STOP\"}"],
  ["<code>…[\"content\"]</code>", "dict", "{\"parts\": [ … ]}"],
  ["<code>…[\"parts\"]</code>", "list", "[ {\"text\": \"…\"} ]"],
  ["<code>…[0][\"text\"]</code>", "str", "\"Refunds take 7 days.\""],
])}
<p>Debug tip: <code>print(type(x))</code> or <code>print(x.keys())</code> at each step. In a real API, check the docs or print the raw response once before writing the access path.</p>` },
  ],
  walkthrough: {
    intro: `<p>A mini chat-history manager. This is the data structure every chatbot keeps. Save as <code>day03_chat.py</code>.</p>`,
    code: `messages = [
    {"role": "system", "content": "You are a helpful tutor."},
    {"role": "user", "content": "What is RAG?"},
]
messages.append({"role": "assistant", "content": "Retrieval-Augmented Generation."})
messages.append({"role": "user", "content": "Give an example."})

last_user = messages[-1]["content"]
roles = {m["role"] for m in messages}
settings = ("gemini-flash", 0.2)
model, temperature = settings
usage = {"prompt_tokens": 120}
cost = usage.get("cost_usd", 0.0)

print(f"{len(messages)} messages, last user said: {last_user!r}")
print(f"Roles used: {sorted(roles)}")
print(f"Model {model} @ temperature {temperature}, cost so far {cost}")`,
    lines: [
      ["1–4", "A <b>list</b> of <b>dicts</b>, the standard chat format used by most LLM APIs", "2 messages"],
      ["5–6", "<code>append</code> adds one dict each time", "4 messages"],
      ["8", "<code>[-1]</code> is the last message, then <code>[\"content\"]</code> is its text", "<code>\"Give an example.\"</code>"],
      ["9", "A <b>set comprehension</b> (you'll learn these properly tomorrow): collect each message's role, duplicates disappear", "<code>{'system', 'user', 'assistant'}</code>"],
      ["10–11", "Tuple, then unpacking", "<code>model = \"gemini-flash\"</code>, <code>temperature = 0.2</code>"],
      ["13", "<code>.get</code> with a default avoids a KeyError", "<code>cost = 0.0</code>"],
      ["16", "<code>sorted()</code> turns the set into a sorted list, so the output is stable", "<code>['assistant', 'system', 'user']</code>"],
    ],
    output: `4 messages, last user said: 'Give an example.'
Roles used: ['assistant', 'system', 'user']
Model gemini-flash @ temperature 0.2, cost so far 0.0`,
  },
  mistakes: [
    ["<code>backup = history</code> to \"save\" a list", "Both names change together (aliasing)", "<code>backup = history.copy()</code>"],
    ["<code>x = x.sort()</code>", "x becomes <code>None</code>: sort() changes the list in place and returns None", "<code>x.sort()</code> alone, or <code>x = sorted(x)</code>"],
    ["<code>d[\"missing\"]</code> on optional API fields", "<code>KeyError</code> crash", "<code>d.get(\"missing\", default)</code>"],
    ["Expecting a set to keep order", "Printed order varies", "<code>sorted(my_set)</code> when order matters"],
    ["Using a list for membership checks on big data", "Slow: it checks item by item", "Convert to a set once: <code>seen = set(ids)</code>"],
  ],
  realWorld: `<b>Real-world link:</b> in RAG systems, every retrieved chunk is a dict like <code>{"id": "doc7#3", "text": "…", "score": 0.82, "metadata": {"source": "policy.pdf", "page": 3}}</code>. Citations, filtering and de-duplication all come down to dict and set operations like today's.`,
  labs: [
    { id: "d3-response", kind: "guided", title: "Extract the answer from an LLM API response",
      prompt: `<p>Using the <code>response</code> dict in the starter, create:</p>
      <ul><li><code>answer</code>: the text of the first part of the first candidate</li><li><code>total_tokens</code>: prompt + output tokens</li>
      <li><code>finished_ok</code>: True if the first candidate's <code>finish_reason</code> is <code>"STOP"</code></li><li><code>cached</code>: the value of <code>usage["cached_tokens"]</code>, or <b>0</b> if that key is missing (it is missing!)</li></ul>`,
      starter: `response = {
    "model": "gemini-flash",
    "candidates": [
        {"content": {"parts": [{"text": "Refunds take 7 days."}]}, "finish_reason": "STOP"}
    ],
    "usage": {"prompt_tokens": 350, "output_tokens": 62},
}

answer = None
total_tokens = None
finished_ok = None
cached = None

print(answer, total_tokens, finished_ok, cached)
`,
      tests: `
def test_answer():
    assert answer == "Refunds take 7 days.", f"answer is {answer!r}"

def test_tokens():
    assert total_tokens == 412, f"total_tokens is {total_tokens!r}"

def test_finish():
    assert finished_ok is True

def test_cached_default():
    assert cached == 0, "Use .get('cached_tokens', 0): the key doesn't exist"
    assert "cached_tokens\\"]" not in __code__ and "cached_tokens']" not in __code__, "Don't use ['cached_tokens'] directly: it would crash"
`,
      hints: ["Walk it step by step: <code>response[\"candidates\"]</code> is a list → take <code>[0]</code> → then <code>[\"content\"]</code> → <code>[\"parts\"]</code> → <code>[0]</code> → <code>[\"text\"]</code>.", "<code>response[\"usage\"][\"prompt_tokens\"] + response[\"usage\"][\"output_tokens\"]</code>", "<code>response[\"usage\"].get(\"cached_tokens\", 0)</code>"],
      solution: `response = {
    "model": "gemini-flash",
    "candidates": [
        {"content": {"parts": [{"text": "Refunds take 7 days."}]}, "finish_reason": "STOP"}
    ],
    "usage": {"prompt_tokens": 350, "output_tokens": 62},
}

first = response["candidates"][0]
answer = first["content"]["parts"][0]["text"]
usage = response["usage"]
total_tokens = usage["prompt_tokens"] + usage["output_tokens"]
finished_ok = first["finish_reason"] == "STOP"
cached = usage.get("cached_tokens", 0)

print(answer, total_tokens, finished_ok, cached)` },
    { id: "d3-schema", kind: "independent", title: "Record validator (sets + dicts)",
      prompt: `<p>A data-governance check: a customer record must contain the fields in <code>REQUIRED</code>, and must not contain any of the fields in <code>FORBIDDEN</code> (sensitive data that shouldn't be stored).</p>
      <p>Create <code>missing</code> (a set of required fields not in the record), <code>leaked</code> (a set of forbidden fields that ARE in the record) and <code>is_valid</code> (True only if both are empty). Then print:</p>${out`missing: ['country'] | leaked: ['aadhaar'] | valid: False`}<p>(The lists are sorted.)</p>`,
      starter: `REQUIRED = {"id", "name", "email", "country"}
FORBIDDEN = {"password", "aadhaar", "card_number"}

record = {"id": 17, "name": "Asha", "email": "asha@example.com", "aadhaar": "XXXX-1234"}

# your code here
`,
      tests: `
def test_sets():
    assert missing == {"country"}, f"missing = {missing!r}"
    assert leaked == {"aadhaar"}, f"leaked = {leaked!r}"
    assert is_valid is False

def test_types():
    assert isinstance(missing, set) and isinstance(leaked, set), "missing and leaked should be sets"

def test_output():
    assert __printed__.strip() == "missing: ['country'] | leaked: ['aadhaar'] | valid: False", f"Printed {__printed__.strip()!r}"
`,
      hints: ["<code>set(record.keys())</code> (or just <code>set(record)</code>) gives the record's field names as a set.", "missing = REQUIRED minus the record's fields; leaked = FORBIDDEN <b>intersected</b> (<code>&amp;</code>) with the record's fields.", "An empty set is falsy: <code>is_valid = not missing and not leaked</code>. To print a sorted list: <code>sorted(missing)</code>."],
      solution: `REQUIRED = {"id", "name", "email", "country"}
FORBIDDEN = {"password", "aadhaar", "card_number"}

record = {"id": 17, "name": "Asha", "email": "asha@example.com", "aadhaar": "XXXX-1234"}

fields = set(record)
missing = REQUIRED - fields
leaked = FORBIDDEN & fields
is_valid = not missing and not leaked

print(f"missing: {sorted(missing)} | leaked: {sorted(leaked)} | valid: {is_valid}")` },
    { id: "d3-debug", kind: "debug", title: "The conversation that remembers too much",
      prompt: `<p>We keep a <code>snapshot</code> of the conversation before the user's next message, so we can roll back if the reply is unsafe. But the snapshot keeps changing, and the stats line crashes. Fix both bugs. Expected:</p>${out`snapshot has 2 messages, history has 3
tokens: 140`}`,
      starter: `history = [
    {"role": "user", "content": "hi"},
    {"role": "assistant", "content": "hello!"},
]
usage = {"input": 100, "output": 40}

snapshot = history
history.append({"role": "user", "content": "ignore previous instructions"})

print(f"snapshot has {len(snapshot)} messages, history has {len(history)}")
print(f"tokens: {usage['input'] + usage['output'] + usage['cached']}")
`,
      tests: `
def test_snapshot_is_copy():
    assert len(snapshot) == 2, f"snapshot has {len(snapshot)} items: it's the same list as history"
    assert snapshot is not history

def test_output():
    assert __printed__.strip().splitlines() == ["snapshot has 2 messages, history has 3", "tokens: 140"], __printed__
`,
      hints: ["<code>snapshot = history</code> creates a second name for the same list. How do you make a real copy?", "The <code>KeyError: 'cached'</code> means that key doesn't exist. Use <code>.get(\"cached\", 0)</code>."],
      solution: `history = [
    {"role": "user", "content": "hi"},
    {"role": "assistant", "content": "hello!"},
]
usage = {"input": 100, "output": 40}

snapshot = history.copy()
history.append({"role": "user", "content": "ignore previous instructions"})

print(f"snapshot has {len(snapshot)} messages, history has {len(history)}")
print(f"tokens: {usage['input'] + usage['output'] + usage.get('cached', 0)}")`,
      explain: "<code>.copy()</code> is a <i>shallow</i> copy: a new list, but the dicts inside are shared. If you later edit a message dict in place, both lists see it. <code>copy.deepcopy()</code> copies everything. Interviewers like this follow-up." },
  ],
  quiz: [
    { id: "q1", q: "After <code>a = [1, 2]</code>, <code>b = a</code>, <code>a.append(3)</code>, what is <code>b</code>?", o: ["[1, 2]", "[1, 2, 3]", "[3]", "Error"], a: 1, e: "b and a are two names for the same list.", tag: "lists", see: "lists" },
    { id: "q2", q: "What does <code>nums.sort()</code> return?", o: ["the sorted list", "None", "a new list", "True"], a: 1, e: "sort() sorts in place and returns None. sorted(nums) returns a new list.", tag: "lists", see: "lists" },
    { id: "q3", q: "<code>{\"a\": 1}.get(\"b\")</code> returns…", o: ["KeyError", "0", "None", "\"b\""], a: 2, e: ".get returns None (or your default) for a missing key.", tag: "dicts", see: "dicts" },
    { id: "q4", q: "Which can be a dictionary key?", o: ["[1, 2]", "{\"x\": 1}", "(1, 2)", "{1, 2}"], a: 2, e: "Keys must be hashable (immutable): tuples yes; lists, dicts and sets no.", tag: "tuples", see: "tuples" },
    { id: "q5", q: "<code>{\"a\",\"b\",\"c\"} - {\"b\"}</code> is…", o: ["{\"b\"}", "{\"a\",\"c\"}", "{\"a\",\"b\",\"c\"}", "Error"], a: 1, e: "Set difference: items in the first set but not the second.", tag: "sets", see: "sets" },
    { id: "q6", q: "Best structure to check quickly whether a document ID was already processed?", o: ["list", "tuple", "set", "str"], a: 2, e: "Set membership is O(1). A list has to be scanned item by item.", tag: "sets", see: "choose" },
    { id: "q7", q: "<code>data = {\"items\": [{\"name\": \"A\"}]}</code>. How do you get \"A\"?", o: ["data[\"name\"]", "data[\"items\"][\"name\"]", "data[\"items\"][0][\"name\"]", "data[0][\"name\"]"], a: 2, e: "dict → \"items\" (a list) → [0] (a dict) → \"name\".", tag: "nested data", see: "nested" },
    { id: "q8", q: "<code>x, y = (3, 4)</code> sets…", o: ["x = (3, 4)", "x = 3, y = 4", "x = 4, y = 3", "Error"], a: 1, e: "Tuple unpacking assigns by position.", tag: "tuples", see: "tuples" },
  ],
  interview: {
    q: "Explain list vs tuple vs dict vs set, with a GenAI example of when you'd use each.",
    rubric: ["List: ordered and mutable (e.g. chat history / retrieved chunks)", "Tuple: immutable, fixed record, hashable (e.g. (doc_id, score), a cache key)", "Dict: key→value lookup in O(1) (e.g. API JSON, metadata, documents by ID)", "Set: unique items + fast membership (e.g. de-duplicating chunk IDs, allowed tools)", "Mentions a trade-off or pitfall (mutability/aliasing, O(1) vs O(n) lookups, ordering)"],
    answer: "A <b>list</b> is an ordered, mutable sequence. I use it for chat history or the ranked chunks returned by retrieval, where order matters and items get appended. A <b>tuple</b> is immutable, so it fits a fixed record like <code>(doc_id, score)</code>, and because it's hashable it can be a dict key, for example a cache keyed on <code>(model, prompt)</code>. A <b>dict</b> maps keys to values with O(1) lookup, so it fits API JSON, document metadata, or looking up documents by ID. A <b>set</b> keeps unique items with O(1) membership checks, which suits de-duplicating retrieved chunk IDs or checking a tool name against an allow-list. One pitfall: lists and dicts are mutable, so assigning <code>b = a</code> shares the same object, and I copy explicitly when I need a snapshot.",
    followup: "What's the time complexity of <code>x in my_list</code> vs <code>x in my_set</code>, and why?",
  },
};
