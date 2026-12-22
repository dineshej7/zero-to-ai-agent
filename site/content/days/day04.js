import { py, out, trace } from "../../js/ui.js";

export default {
  day: 4,
  title: "Loops, comprehensions & combining it all",
  prerequisites: [{ label: "Day 2: conditions", day: 2 }, { label: "Day 3: lists & dicts", day: 3 }],
  objectives: [
    "Repeat work over any collection with <code>for</code>, and use <code>range</code>, <code>enumerate</code>, <code>zip</code>",
    "Use <code>while</code> for retry-style loops, and always guarantee they end",
    "Control loops with <code>break</code> and <code>continue</code>",
    "Apply the 4 accumulator patterns: total, count, best-so-far, group-by",
    "Write list/dict/set comprehensions, and know when <i>not</i> to",
    "Weekend: build a complete data-quality report from raw records",
  ],
  why: {
    story: `<b>A RAG system ingests 1,000 policy documents.</b> For each document: skip it if it's empty, split it into chunks, count the tokens, embed each chunk in batches of 100 (because APIs have limits), and retry when the API times out. Every one of those steps is a loop.<br><br>
      Loops are where single concepts turn into <b>programs that process real data</b>. This is also the day the course starts <b>combining</b> concepts: strings + dicts + conditions + loops in one program.`,
    uses: ["Processing every document/chunk during ingestion", "Batching API calls (e.g. 100 texts per embedding request)", "Retry loops with a maximum number of attempts", "Aggregating evaluation results (average score, failures per category)"],
    interview: ["Live-coding rounds are mostly loops + dicts (counting, grouping, de-duplicating)", "\"How do you avoid an infinite loop / runaway agent?\" Same answer: a guaranteed exit condition + max iterations", "Readable comprehensions vs unreadable one-liners is a code-quality signal"],
  },
  path: { past: ["Variables", "Strings", "Collections"], now: "Loops", next: ["Functions", "Files", "OOP", "…", "Ingestion pipelines"] },
  watch: [
    { kind: "YouTube (free)", primary: true, title: "Python Tutorial for Beginners 7: Loops and Iterations - For/While Loops", by: "Corey Schafer", url: "https://www.youtube.com/watch?v=6iF8Xb7Z3wQ", minutes: 11,
      objectives: ["What do <code>break</code> and <code>continue</code> each do?", "How do you loop a fixed number of times?", "What makes a <code>while</code> loop stop?"] },
    { kind: "YouTube (free)", primary: true, title: "Python Tutorial: Comprehensions - How they work and why you should be using them", by: "Corey Schafer", url: "https://www.youtube.com/watch?v=3dt4OGnU5sM", minutes: 18,
      objectives: ["Rewrite one for-loop from the video as a comprehension yourself", "How do you add an <code>if</code> filter to a comprehension?", "How does a dict comprehension differ from a list comprehension?"] },
    { kind: "Udemy", primary: false, title: "The Complete Python Bootcamp From Zero to Hero in Python", by: "Jose Portilla", url: "https://www.udemy.com/course/complete-python-bootcamp/",
      part: "Section <b>Python Statements</b> → <b>for Loops</b>, <b>while Loops</b>, <b>Useful Operators</b> (range, enumerate, zip), <b>List Comprehensions</b>." },
  ],
  learn: [
    { id: "for", title: "1. for loops: do this for each item", html: `
${py`
chunks = ["Refunds take 7 days.", "", "Passwords reset via email."]
for chunk in chunks:
    print(len(chunk), chunk)
`}
${trace(["Iteration", "chunk", "Printed"], [["1", "\"Refunds take 7 days.\"", "20 Refunds take 7 days."], ["2", "\"\"", "0 "], ["3", "\"Passwords reset via email.\"", "26 Passwords reset via email."]])}
<p>The loop variable (<code>chunk</code>) is a new name tag that moves to the next item on each iteration. You can loop over any <b>iterable</b>: lists, strings (character by character), dicts (keys), sets, files (line by line).</p>
<h4>The three helpers</h4>
${py`
for i in range(3):                    # 0, 1, 2  (stop is excluded, like slicing)
    ...
for i, chunk in enumerate(chunks, start=1):   # (1, 'Refunds…'), (2, ''), …
    print(f"chunk {i}: {chunk!r}")
for q, a in zip(questions, answers):          # pairs items from two lists
    ...
for key, value in usage.items():              # dicts: loop over key/value pairs
    ...
`}` },
    { id: "while", title: "2. while loops, and how to make sure they end", html: `
${py`
attempt = 0
max_attempts = 3
success = False
while not success and attempt < max_attempts:
    attempt += 1                      # MUST change something the condition depends on
    print(f"calling API, attempt {attempt}")
    success = attempt == 2           # pretend the 2nd call works
print("ok" if success else "gave up")
`}
${trace(["Check", "attempt", "success", "Condition", "Action"], [["1", "0", "False", "True", "attempt→1, still failing"], ["2", "1", "False", "True", "attempt→2, success→True"], ["3", "2", "True", "<b>False</b>", "loop ends → prints ok"]])}
<p>Use <code>while</code> when you <b>don't know in advance</b> how many repetitions you need: retries, polling, or an agent loop that runs "until the task is done". The golden rule: always add a <b>maximum</b> (here <code>max_attempts</code>). Day 26's agent loop uses this exact guard to stop agents from running forever.</p>` },
    { id: "control", title: "3. break and continue", html: `
${py`
for chunk in chunks:
    if not chunk:
        continue              # skip this one, go to the next item
    if "password" in chunk.lower():
        print("found it:", chunk)
        break                 # stop the whole loop
`}
<p><code>continue</code> = "skip the rest of this iteration". <code>break</code> = "leave the loop now". Use <code>continue</code> to filter out bad records early (empty text, missing fields), which keeps the main logic un-nested and readable.</p>` },
    { id: "patterns", title: "4. The 4 accumulator patterns (most coding interviews use these)", html: `
${py`
docs = [
    {"source": "hr", "tokens": 120},
    {"source": "it", "tokens": 300},
    {"source": "hr", "tokens": 80},
]
total = 0                 # 1. TOTAL
count_big = 0             # 2. COUNT matching
biggest = None            # 3. BEST-SO-FAR
by_source = {}            # 4. GROUP-BY into a dict
for d in docs:
    total += d["tokens"]
    if d["tokens"] > 100:
        count_big += 1
    if biggest is None or d["tokens"] > biggest["tokens"]:
        biggest = d
    by_source[d["source"]] = by_source.get(d["source"], 0) + d["tokens"]
`}
${trace(["After doc", "total", "count_big", "biggest", "by_source"], [
  ["start", "0", "0", "None", "{}"],
  ["hr 120", "120", "1", "hr/120", "{'hr': 120}"],
  ["it 300", "420", "2", "it/300", "{'hr': 120, 'it': 300}"],
  ["hr 80", "500", "2", "it/300", "{'hr': 200, 'it': 300}"],
])}
<p>The group-by line is worth memorising: <code>counts[key] = counts.get(key, 0) + 1</code>. Python also has <code>collections.Counter</code> for counting, but interviewers often want to see that you can do it by hand first.</p>` },
    { id: "nested", title: "5. Nested loops", html: `
${py`
words_a = ["refund", "payment"]
words_b = ["money back", "refund policy", "login"]
for a in words_a:
    for b in words_b:
        if a in b:
            print(f"{a!r} found in {b!r}")
`}
<p>The inner loop runs <b>completely</b> for each item of the outer loop: 2 × 3 = 6 checks. With 10,000 × 10,000 items that's 100 million checks, which is why later you'll use vector indexes instead of comparing everything with everything.</p>` },
    { id: "comp", title: "6. Comprehensions: build a collection in one readable line", html: `
${py`
# loop version
lengths = []
for c in chunks:
    if c:
        lengths.append(len(c))

# comprehension version: [expression  for item in iterable  if condition]
lengths = [len(c) for c in chunks if c]                  # list: [20, 26]
by_id = {d["source"]: d["tokens"] for d in docs}         # dict (a later key overwrites an earlier one!)
sources = {d["source"] for d in docs}                    # set: {'hr', 'it'}
total = sum(d["tokens"] for d in docs)                   # generator expression inside sum()
`}
<p>Read a comprehension <b>right to left</b>: "for each c in chunks, if c is non-empty, take len(c)". Use one when it fits on a line and reads clearly. If you need several conditions, a try/except or side effects such as printing, write a normal loop instead. Clear beats clever.</p>` },
  ],
  walkthrough: {
    intro: `<p>A mini ingestion report: it combines loops, conditions, dicts, strings and comprehensions. Save as <code>day04_ingest.py</code>.</p>`,
    code: `documents = [
    {"id": "d1", "source": "hr", "text": "Leave policy: 24 days per year."},
    {"id": "d2", "source": "it", "text": ""},
    {"id": "d3", "source": "hr", "text": "Remote work allowed 2 days a week."},
    {"id": "d4", "source": "finance", "text": "Refunds are processed in 7 days."},
]

processed = []
skipped = []
words_by_source = {}

for i, doc in enumerate(documents, start=1):
    text = doc["text"].strip()
    if not text:
        skipped.append(doc["id"])
        continue
    n_words = len(text.split())
    processed.append((doc["id"], n_words))
    words_by_source[doc["source"]] = words_by_source.get(doc["source"], 0) + n_words

longest = max(processed, key=lambda pair: pair[1])
ids = [doc_id for doc_id, _ in processed]

print(f"processed {len(processed)}: {ids} | skipped: {skipped}")
print(f"words by source: {words_by_source}")
print(f"longest: {longest}")`,
    lines: [
      ["12", "<code>enumerate</code> gives a counter <i>and</i> the item", "i = 1, 2, 3, 4"],
      ["13–16", "Clean the text, then skip empty docs with <code>continue</code>", "d2 → <code>skipped = ['d2']</code>"],
      ["17", "Words = the pieces after splitting on whitespace", "d1 → 6 words"],
      ["18", "Store a <b>tuple</b> (id, words)", "<code>[('d1', 6), ('d3', 7), ('d4', 6)]</code>"],
      ["19", "The group-by pattern", "<code>{'hr': 13, 'finance': 6}</code>"],
      ["21", "<code>max</code> with a <code>key</code>: compare by the word count (pair[1]). <code>lambda</code> is a tiny inline function (more on Day 5)", "<code>('d3', 7)</code>"],
      ["22", "Comprehension with tuple unpacking; <code>_</code> means \"I don't need this value\"", "<code>['d1', 'd3', 'd4']</code>"],
    ],
    output: `processed 3: ['d1', 'd3', 'd4'] | skipped: ['d2']
words by source: {'hr': 13, 'finance': 6}
longest: ('d3', 7)`,
  },
  mistakes: [
    ["Forgetting to update the counter in a <code>while</code> loop", "Infinite loop: the program hangs", "Change the condition variable in every iteration + add a max"],
    ["Changing a list while looping over it (<code>remove</code> inside <code>for</code>)", "Items get skipped silently", "Build a new list: <code>[x for x in items if keep(x)]</code>"],
    ["<code>range(1, 10)</code> expecting 10 numbers", "Gives 1–9 (stop excluded)", "<code>range(1, 11)</code>"],
    ["<code>counts[key] += 1</code> on a new key", "<code>KeyError</code>", "<code>counts[key] = counts.get(key, 0) + 1</code>"],
    ["Huge nested comprehensions", "Unreadable and hard to debug", "Use a normal loop with clear variable names"],
  ],
  realWorld: `<b>Real-world link:</b> embedding APIs accept at most N texts per request. The batching code you'll write in the lab is exactly what runs in production ingestion pipelines, and the retry <code>while</code> loop with a max is how you survive rate limits (HTTP 429) on Day 16.`,
  labs: [
    { id: "d4-count", kind: "guided", title: "Count words and find the most common",
      prompt: `<p>Given the text in the starter, build <code>counts</code>, a dict mapping each <b>lower-cased</b> word (with <code>.,!?</code> removed) to how many times it appears. Then find <code>top_word</code>, the most frequent word. Print <code>top: refund (3)</code>.</p>`,
      starter: `text = "Refund please. I asked for a refund twice! Where is my refund?"

counts = {}
for word in text.split():
    clean = word
    # 1. lower-case and strip punctuation .,!?
    # 2. add to counts with the group-by pattern

top_word = None
print(f"top: {top_word} ({counts.get(top_word)})")
`,
      tests: `
def test_counts():
    assert counts.get("refund") == 3, f"counts['refund'] = {counts.get('refund')}"
    assert counts.get("please") == 1
    assert "Refund" not in counts and "refund?" not in counts, "Normalise words before counting"

def test_top():
    assert top_word == "refund"

def test_output():
    assert __printed__.strip() == "top: refund (3)", __printed__
`,
      hints: ["<code>clean = word.lower().strip(\".,!?\")</code> strips those characters from both ends.", "<code>counts[clean] = counts.get(clean, 0) + 1</code>", "<code>top_word = max(counts, key=counts.get)</code> loops over the keys and compares their counts."],
      solution: `text = "Refund please. I asked for a refund twice! Where is my refund?"

counts = {}
for word in text.split():
    clean = word.lower().strip(".,!?")
    counts[clean] = counts.get(clean, 0) + 1

top_word = max(counts, key=counts.get)
print(f"top: {top_word} ({counts.get(top_word)})")` },
    { id: "d4-batch", kind: "independent", title: "Batch texts for an embedding API",
      prompt: `<p>An embedding API accepts at most <code>batch_size</code> texts per request. Split <code>texts</code> into a list of batches (a list of lists), <b>skipping empty or whitespace-only texts</b>. With the starter data and <code>batch_size = 3</code>, <code>batches</code> must be:</p>${out`[['a', 'b', 'c'], ['d', 'e', 'f'], ['g']]`}<p>Then print <code>3 requests needed</code>. Your code must still work if <code>batch_size</code> or <code>texts</code> change.</p>`,
      starter: `texts = ["a", "b", " ", "c", "d", "", "e", "f", "g"]
batch_size = 3

batches = []
# your code here

print(f"{len(batches)} requests needed")
`,
      tests: `
def test_batches():
    assert batches == [["a", "b", "c"], ["d", "e", "f"], ["g"]], f"batches = {batches!r}"

def test_output():
    assert __printed__.strip() == "3 requests needed"

def test_generic():
    assert "range(0" in __code__.replace(" ", "") or "range(" in __code__ or "append" in __code__, "Use a loop so it works for any input"
`,
      hints: ["First remove the empty texts: <code>clean = [t for t in texts if t.strip()]</code>", "<code>range(0, len(clean), batch_size)</code> gives the start positions 0, 3, 6…", "For each start position, slice: <code>clean[start:start + batch_size]</code>. Slicing past the end is safe."],
      solution: `texts = ["a", "b", " ", "c", "d", "", "e", "f", "g"]
batch_size = 3

clean = [t for t in texts if t.strip()]
batches = []
for start in range(0, len(clean), batch_size):
    batches.append(clean[start:start + batch_size])

print(f"{len(batches)} requests needed")`,
      explain: "As a one-liner: <code>[clean[i:i+n] for i in range(0, len(clean), n)]</code>. Python 3.12+ also has <code>itertools.batched(clean, n)</code>, which is good to mention in interviews." },
    { id: "d4-debug", kind: "debug", title: "The retry loop that never stops",
      prompt: `<p>This should try at most 3 times, print each attempt, and finally print <code>gave up after 3 attempts</code>. Right now it either loops forever (the site stops it after 10 s) or prints the wrong count. Fix the 2 bugs.</p>`,
      starter: `def flaky_call(n):
    return False          # the API is down: always fails

attempt = 0
max_attempts = 3
ok = False
while not ok or attempt < max_attempts:
    print(f"attempt {attempt}")
    ok = flaky_call(attempt)

print(f"gave up after {attempt} attempts" if not ok else "success")
`,
      tests: `
def test_output():
    lines = __printed__.strip().splitlines()
    assert lines == ["attempt 1", "attempt 2", "attempt 3", "gave up after 3 attempts"], f"Printed: {lines}"
`,
      hints: ["Does anything inside the loop change <code>attempt</code>?", "\"Keep going while not ok <b>or</b> attempts remain\" means it keeps going even after running out of attempts. Should it be <code>and</code>?", "Increase <code>attempt</code> <b>before</b> printing so the first line says attempt 1."],
      solution: `def flaky_call(n):
    return False          # the API is down: always fails

attempt = 0
max_attempts = 3
ok = False
while not ok and attempt < max_attempts:
    attempt += 1
    print(f"attempt {attempt}")
    ok = flaky_call(attempt)

print(f"gave up after {attempt} attempts" if not ok else "success")` },
    { id: "d4-quality", kind: "independent", title: "Weekend mini-project: data-quality report", required: false,
      prompt: `<p>Your data-governance skills in code. Build a <code>report</code> dict for the customer records in the starter with exactly these keys:</p>
      <ul><li><code>"total"</code>: number of records</li><li><code>"missing_email"</code>: list of ids whose email is missing, None or empty</li>
      <li><code>"invalid_email"</code>: list of ids whose email is present but has no <code>@</code> or no <code>.</code> after the @</li>
      <li><code>"duplicate_ids"</code>: sorted list of ids that appear more than once</li><li><code>"bad_age"</code>: list of ids whose age isn't an int between 0 and 120</li>
      <li><code>"by_country"</code>: dict country → count (use <code>"unknown"</code> when the country is missing)</li></ul>
      <p>Print <code>quality score: 14%</code> (only 1 of the 7 records is fully clean!), the percentage of records with <b>no</b> problems at all (ignoring country). Lists keep the order records appear in.</p>`,
      starter: `records = [
    {"id": 1, "email": "asha@example.com", "age": 31, "country": "IN"},
    {"id": 2, "email": "", "age": 45, "country": "IN"},
    {"id": 3, "email": "ravi@example", "age": 29},
    {"id": 4, "email": "li@example.cn", "age": -1, "country": "CN"},
    {"id": 1, "email": "asha@example.com", "age": 31, "country": "IN"},
    {"id": 5, "email": "sam@example.co.uk", "age": 40, "country": "UK"},
    {"id": 6, "age": 250, "country": "IN"},
]

report = {}
# your code here

`,
      tests: `
def test_keys():
    assert set(report) == {"total", "missing_email", "invalid_email", "duplicate_ids", "bad_age", "by_country"}, sorted(report)

def test_values():
    assert report["total"] == 7
    assert report["missing_email"] == [2, 6], report["missing_email"]
    assert report["invalid_email"] == [3], report["invalid_email"]
    assert report["duplicate_ids"] == [1], report["duplicate_ids"]
    assert report["bad_age"] == [4, 6], report["bad_age"]
    assert report["by_country"] == {"IN": 4, "unknown": 1, "CN": 1, "UK": 1}, report["by_country"]

def test_score():
    assert __printed__.strip() == "quality score: 14%", f"Printed {__printed__.strip()!r}: only id 5 has no problems, and 1/7 = 14%"
`,
      hints: ["Loop once over the records. Use <code>r.get(\"email\")</code> so a missing key doesn't crash.", "Duplicates: count ids with a dict (group-by), then keep those with a count &gt; 1.", "Valid email check: <code>\"@\" in e and \".\" in e.split(\"@\")[1]</code>. Valid age: <code>isinstance(age, int) and 0 &lt;= age &lt;= 120</code>.", "A record is 'clean' if its id is not in any problem list. Count clean records ÷ total × 100."],
      solution: `records = [
    {"id": 1, "email": "asha@example.com", "age": 31, "country": "IN"},
    {"id": 2, "email": "", "age": 45, "country": "IN"},
    {"id": 3, "email": "ravi@example", "age": 29},
    {"id": 4, "email": "li@example.cn", "age": -1, "country": "CN"},
    {"id": 1, "email": "asha@example.com", "age": 31, "country": "IN"},
    {"id": 5, "email": "sam@example.co.uk", "age": 40, "country": "UK"},
    {"id": 6, "age": 250, "country": "IN"},
]

missing_email, invalid_email, bad_age = [], [], []
id_counts, by_country = {}, {}

for r in records:
    rid = r["id"]
    email = r.get("email")
    if not email:
        missing_email.append(rid)
    elif "@" not in email or "." not in email.split("@")[1]:
        invalid_email.append(rid)
    age = r.get("age")
    if not (isinstance(age, int) and 0 <= age <= 120):
        bad_age.append(rid)
    id_counts[rid] = id_counts.get(rid, 0) + 1
    country = r.get("country", "unknown")
    by_country[country] = by_country.get(country, 0) + 1

duplicate_ids = sorted(i for i, c in id_counts.items() if c > 1)
report = {
    "total": len(records),
    "missing_email": missing_email,
    "invalid_email": invalid_email,
    "duplicate_ids": duplicate_ids,
    "bad_age": bad_age,
    "by_country": by_country,
}

problem_ids = set(missing_email) | set(invalid_email) | set(duplicate_ids) | set(bad_age)
clean = [r for r in records if r["id"] not in problem_ids]
print(f"quality score: {len(clean) / len(records):.0%}")`,
      explain: "Design question for you: is a duplicated record 'bad' in both copies, or only the second one? There's no universal answer; data-quality rules are <b>business decisions</b>. Write down your choice in the README. That's exactly the kind of judgement interviewers want to hear." },
  ],
  quiz: [
    { id: "q1", q: "How many numbers does <code>range(2, 8, 2)</code> produce?", o: ["3 (2, 4, 6)", "4 (2, 4, 6, 8)", "6", "8"], a: 0, e: "Start 2, step 2, stop BEFORE 8: 2, 4, 6.", tag: "loops", see: "for" },
    { id: "q2", q: "What does <code>continue</code> do?", o: ["Exits the loop", "Skips to the next iteration", "Restarts the loop from the start", "Pauses the program"], a: 1, e: "continue skips the rest of the current iteration.", tag: "loop control", see: "control" },
    { id: "q3", q: "<code>[x * 2 for x in [1, 2, 3] if x != 2]</code> is…", o: ["[2, 4, 6]", "[2, 6]", "[1, 3]", "[4]"], a: 1, e: "Filter out 2, then double 1 and 3.", tag: "comprehensions", see: "comp" },
    { id: "q4", q: "Safest way to count occurrences in a dict?", o: ["counts[k] += 1", "counts[k] = counts.get(k, 0) + 1", "counts.add(k)", "counts[k] = 1"], a: 1, e: "get with a default handles keys you haven't seen yet.", tag: "accumulators", see: "patterns" },
    { id: "q5", q: "Why must a retry while-loop have a max attempts limit?", o: ["Python requires it", "Otherwise a permanent failure means an infinite loop (and a large API bill)", "It makes code faster", "It isn't needed"], a: 1, e: "The same reason agents get step limits on Day 26.", tag: "while loops", see: "while" },
    { id: "q6", q: "<code>for i, x in enumerate([\"a\", \"b\"]):</code>. The first pair is…", o: ["(1, 'a')", "(0, 'a')", "('a', 0)", "0"], a: 1, e: "enumerate starts at 0 unless you pass start=1.", tag: "loops", see: "for" },
    { id: "q7", q: "A 1,000-item list compared with another 1,000-item list using nested loops does about…", o: ["2,000 checks", "1,000 checks", "1,000,000 checks", "10 checks"], a: 2, e: "n × m = 1,000,000. That's why large-scale search needs indexes.", tag: "nested loops", see: "nested" },
    { id: "q8", q: "<code>{d[\"k\"]: d[\"v\"] for d in rows}</code> when two rows share the same k…", o: ["Raises an error", "Keeps the first value", "The later value overwrites the earlier one", "Stores both in a list"], a: 2, e: "Dict keys are unique, so the last assignment wins. That's a silent data-loss risk!", tag: "comprehensions", see: "comp" },
  ],
  interview: {
    q: "Live-coding style: given a list of support tickets (dicts with <code>category</code> and <code>resolved</code> fields), how would you compute the resolution rate per category? Talk through your approach and edge cases.",
    rubric: ["One pass over the data with a dict accumulating totals and resolved counts per category", "Uses .get(..., default) or similar to handle new keys", "Computes rate = resolved / total per category at the end", "Handles edge cases: missing category (→ 'unknown'), missing/None resolved, empty input (no division by zero)", "Mentions complexity O(n) and/or a cleaner tool (collections.Counter/defaultdict, or pandas groupby at scale)"],
    answer: "I'd do a <b>single pass</b>: keep a dict <code>stats[category] = [total, resolved]</code>, initialised with <code>.get</code> or a <code>defaultdict</code>. For each ticket: <code>cat = t.get('category') or 'unknown'</code>, increment the total, and increment resolved if <code>t.get('resolved') is True</code>. At the end, <code>rate = resolved / total</code> per category. Since every seen category has total ≥ 1 there's no division by zero, and an empty input just returns an empty dict. This is O(n) time and O(k) memory for k categories. For very large data I'd use pandas <code>groupby</code>; in an interview I'd write the loop first to show the logic, then mention the library.",
    followup: "How would you return the categories sorted by worst resolution rate first?",
  },
  weekend: {
    title: "Weekend block: data-quality mini-project + catch-up",
    html: `<p>Use your extra 2 hours to:</p><ol>
      <li><b>Complete the "Weekend mini-project: data-quality report" lab</b> in the Practice section. This is the core of Project 1 (Day 9), so it's worth doing properly.</li>
      <li>Copy your working solution into <code>genai-course/day04_quality.py</code>, run it with <code>uv run</code>, and commit it: <code>git add . ; git commit -m "Day 4: data quality report"</code>.</li>
      <li>Clear any revision quizzes due (dashboard → Revision).</li>
      <li>Rewatch any part of Days 1–3 that felt shaky, and write 3 lines in your notes about what clicked this week.</li></ol>`,
    checks: [{ id: "wk-quality", label: "Data-quality mini-project passes all tests" }, { id: "wk-commit", label: "Committed it to Git" }, { id: "wk-review", label: "Cleared due revisions + wrote my weekly notes" }],
  },
};
