import { py, out, trace } from "../../js/ui.js";

export default {
  day: 2,
  title: "Operators, strings & making decisions",
  prerequisites: [{ label: "Day 1: variables, types, f-strings", day: 1 }],
  objectives: [
    "Compare values and combine conditions with <code>and</code>, <code>or</code>, <code>not</code>",
    "Index and slice strings, and predict the result before running",
    "Clean messy text with string methods (<code>strip</code>, <code>lower</code>, <code>replace</code>, <code>split</code>, <code>join</code>)",
    "Read user input and convert it to the right type",
    "Write <code>if / elif / else</code> logic that routes a request to the right place",
  ],
  why: {
    story: `<b>A customer types:</b> <code>"   My PAYMENT failed twice!!   "</code><br><br>
      Before any AI sees this, a real system <b>cleans</b> it (removes spaces, lower-cases it) and <b>decides</b> what to do: send it to the billing team? Mark it urgent? Block it because it contains a password?<br><br>
      Those decisions are <code>if</code> statements on cleaned strings. Even in agent systems, the most reliable parts are often plain <b>deterministic rules</b>, and senior engineers know when a simple <code>if</code> beats an LLM call (it's free, instant and predictable).`,
    uses: ["Cleaning prompts and documents before sending them to an LLM", "Guardrails: <code>if \"password\" in text: block()</code>", "Routing: send billing questions to one workflow and tech questions to another", "Parsing model output: <code>reply.strip().lower().startswith(\"yes\")</code>"],
    interview: ["\"When would you use a rule instead of an LLM?\" is a favourite senior question: cost, latency, determinism", "String handling bugs (case, whitespace) are a top cause of failed keyword matching and bad retrieval", "Clean conditional logic is how interviewers judge code readability"],
  },
  path: { past: ["Setup + variables"], now: "Strings & decisions", next: ["Collections", "Loops", "Functions", "…", "Guardrails & routing"] },
  watch: [
    { kind: "YouTube (free)", primary: true, title: "Python Tutorial for Beginners 2: Strings - Working with Textual Data", by: "Corey Schafer", url: "https://www.youtube.com/watch?v=k9TUPpGqYTo", minutes: 21,
      objectives: ["What does slicing <code>message[0:5]</code> return, and is index 5 included?", "Which method replaces text, and does it change the original string?", "Why are f-strings preferred over <code>+</code> concatenation?"] },
    { kind: "YouTube (free)", primary: true, title: "Python Tutorial for Beginners 6: Conditionals and Booleans - If, Else, and Elif Statements", by: "Corey Schafer", url: "https://www.youtube.com/watch?v=DZwmZ8Usvnk", minutes: 16,
      objectives: ["What's the difference between <code>==</code> and <code>is</code>?", "Which values count as False (\"falsy\")?", "How do <code>and</code>/<code>or</code> combine conditions?"] },
    { kind: "Udemy", primary: false, title: "The Complete Python Bootcamp From Zero to Hero in Python", by: "Jose Portilla", url: "https://www.udemy.com/course/complete-python-bootcamp/",
      part: "Section <b>Python Object and Data Structure Basics</b> → the lectures on <b>Strings</b>, <b>String Indexing and Slicing</b>, <b>String Properties and Methods</b>, <b>Print Formatting</b>; then <b>Python Comparison Operators</b> and the <b>if, elif, else</b> lecture in <b>Python Statements</b>." },
  ],
  learn: [
    { id: "ops", title: "1. Comparison and logical operators", html: `
<p>A comparison asks a yes/no question and gives back a <b>bool</b>.</p>
${trace(["Operator", "Meaning", "Example", "Result"], [
  ["<code>==</code>", "equal", "<code>3 == 3.0</code>", "True"], ["<code>!=</code>", "not equal", "<code>\"a\" != \"A\"</code>", "True (case matters)"],
  ["<code>&lt; &gt; &lt;= &gt;=</code>", "order", "<code>0.83 &gt;= 0.8</code>", "True"], ["<code>in</code>", "contains", "<code>\"pay\" in \"payment\"</code>", "True"],
])}
<p><b>Combining:</b> <code>and</code> (both must be True), <code>or</code> (at least one), <code>not</code> (flip).</p>
${py`
confidence = 0.55
has_sources = True
needs_review = confidence < 0.6 or not has_sources   # True or False -> True
`}
<p><b>Short-circuit:</b> Python stops as soon as it knows the answer. In <code>a or b</code>, if <code>a</code> is True, <code>b</code> is never even evaluated. That's useful: <code>if text and text[0] == "#"</code> won't crash on an empty string.</p>
<p><b>Truthiness:</b> in an <code>if</code>, these count as False: <code>False</code>, <code>None</code>, <code>0</code>, <code>0.0</code>, <code>""</code>, <code>[]</code>, <code>{}</code>. Everything else is True. So <code>if answer:</code> means "if answer is not empty/None".</p>` },
    { id: "strings", title: "2. Strings are sequences: indexing & slicing", html: `
<p>A string is an <b>ordered sequence of characters</b>. Each character has a position (index), starting at <b>0</b>. Negative indexes count from the end.</p>
${trace(["Character", "G", "e", "n", "A", "I"], [["Index", "0", "1", "2", "3", "4"], ["Negative index", "-5", "-4", "-3", "-2", "-1"]])}
${py`
word = "GenAI"
word[0]     # 'G'
word[-1]    # 'I'
word[0:3]   # 'Gen'  -> start at 0, STOP BEFORE 3
word[3:]    # 'AI'   -> from 3 to the end
word[::-1]  # 'IAneG' -> step -1 = reversed
`}
<p>The rule to remember: <code>s[start:stop]</code> includes <code>start</code> and <b>excludes</b> <code>stop</code>. So the length of a slice is <code>stop - start</code>.</p>
<p><b>Strings are immutable</b>: you can't change one in place. <code>word[0] = "g"</code> raises a <code>TypeError</code>. Methods always return a <b>new</b> string, so you must save the result: <code>word = word.lower()</code>.</p>` },
    { id: "methods", title: "3. String methods you'll use constantly", html: `
${trace(["Method", "Example", "Result"], [
  ["<code>.strip()</code>", "<code>\"  hi  \".strip()</code>", "<code>\"hi\"</code> (spaces/newlines removed from both ends)"],
  ["<code>.lower()</code> / <code>.upper()</code>", "<code>\"PayMent\".lower()</code>", "<code>\"payment\"</code>"],
  ["<code>.replace(a, b)</code>", "<code>\"a-b-c\".replace(\"-\", \" \")</code>", "<code>\"a b c\"</code>"],
  ["<code>.split(sep)</code>", "<code>\"a,b,c\".split(\",\")</code>", "<code>[\"a\", \"b\", \"c\"]</code> (a list)"],
  ["<code>sep.join(list)</code>", "<code>\" \".join([\"a\", \"b\"])</code>", "<code>\"a b\"</code>"],
  ["<code>.startswith()</code> / <code>.endswith()</code>", "<code>\"report.pdf\".endswith(\".pdf\")</code>", "<code>True</code>"],
  ["<code>.find(x)</code>", "<code>\"hello\".find(\"l\")</code>", "<code>2</code> (or -1 if not found)"],
  ["<code>.count(x)</code>", "<code>\"banana\".count(\"a\")</code>", "<code>3</code>"],
  ["<code>len(s)</code>", "<code>len(\"GenAI\")</code>", "<code>5</code>"],
])}
<h4>Method chaining: watch the value change</h4>
${py`
raw = "   My PAYMENT failed twice!!   "
clean = raw.strip().lower().replace("!!", "")
`}
${trace(["Step", "Value"], [["<code>raw</code>", "<code>\"   My PAYMENT failed twice!!   \"</code>"], ["<code>.strip()</code>", "<code>\"My PAYMENT failed twice!!\"</code>"], ["<code>.lower()</code>", "<code>\"my payment failed twice!!\"</code>"], ["<code>.replace(\"!!\", \"\")</code>", "<code>\"my payment failed twice\"</code>"]])}` },
    { id: "input", title: "4. input(): text always comes in as a str", html: `
${py`
age_text = input("Your age: ")   # user types 30
print(type(age_text))           # <class 'str'>  even though it looks like a number
age = int(age_text)             # now it's an int: 30
print(age + 1)                  # 31
`}
<p><code>input()</code> pauses, waits for the user to type and press Enter, and always returns a <b>string</b>. Convert it with <code>int()</code> or <code>float()</code> before doing maths. The same is true for anything read from files, web forms or API query parameters: <b>text in, convert deliberately</b>.</p>
<div class="callout small">In the browser labs, the input is pre-typed for you (shown above the editor). In VS Code you type it yourself.</div>` },
    { id: "if", title: "5. Decisions: if / elif / else", html: `
${py`
score = 72
if score >= 80:
    level = "mastered"
elif score >= 60:
    level = "almost"
else:
    level = "revise"
print(level)   # almost
`}
<ul><li>Python checks conditions <b>top to bottom</b> and runs the <b>first</b> block that's True, then skips the rest.</li>
<li>The <b>indentation</b> (4 spaces) defines what belongs to each block. It isn't decoration, it's syntax.</li>
<li><b>Order matters:</b> if you checked <code>score &gt;= 60</code> first, a score of 95 would be labelled "almost". Put the most specific condition first.</li></ul>
<p><b>One-line version</b> (a conditional expression), good for simple choices:</p>
${py`
priority = "high" if "urgent" in clean else "normal"
`}` },
    { id: "router", title: "6. Putting it together: a rule-based router", html: `
<p>This is the pattern behind "<b>routing</b>" in GenAI systems (Day 27). First try cheap, deterministic rules; only send unclear cases to an LLM.</p>
<div class="diagram"><svg viewBox="0 0 700 150" role="img" aria-label="message is cleaned then routed to billing, account or general"><g font-size="13" fill="currentColor">
<rect x="10" y="55" width="130" height="40" rx="8" fill="none" stroke="currentColor" opacity=".6"/><text x="75" y="80" text-anchor="middle">raw message</text>
<path d="M140 75H190" stroke="currentColor" opacity=".5"/>
<rect x="190" y="55" width="130" height="40" rx="8" fill="#4f46e5" fill-opacity=".15" stroke="#4f46e5"/><text x="255" y="80" text-anchor="middle">clean (strip/lower)</text>
<path d="M320 75H370" stroke="currentColor" opacity=".5"/>
<polygon points="430,35 490,75 430,115 370,75" fill="none" stroke="#4f46e5"/><text x="430" y="80" text-anchor="middle">if / elif</text>
<path d="M490 75L540 25M490 75H540M490 75L540 125" stroke="currentColor" opacity=".5"/>
<text x="548" y="30">billing</text><text x="548" y="80">account</text><text x="548" y="130">general (→ LLM later)</text></g></svg></div>` },
  ],
  walkthrough: {
    intro: `<p>Save as <code>day02_router.py</code> and run it with <code>uv run day02_router.py</code>.</p>`,
    code: `message = "   My PAYMENT failed twice!!   "

clean = message.strip().lower()
words = clean.split()

if "payment" in clean or "refund" in clean:
    team = "billing"
elif "password" in clean or "login" in clean:
    team = "account"
else:
    team = "general"

urgent = "twice" in clean or "urgent" in clean
priority = "high" if urgent else "normal"

print(f"Cleaned: {clean!r}")
print(f"Words: {len(words)} | first word: {words[0]}")
print(f"Route to: {team} | priority: {priority}")`,
    lines: [
      ["1", "The raw text, with spaces and mixed case", "<code>\"   My PAYMENT failed twice!!   \"</code>"],
      ["3", "Chain: strip the spaces, then lower-case", "<code>clean = \"my payment failed twice!!\"</code>"],
      ["4", "<code>split()</code> with no argument splits on any whitespace", "<code>words = [\"my\", \"payment\", \"failed\", \"twice!!\"]</code>"],
      ["6", "<code>in</code> checks for a substring; <code>or</code> means either", "<code>\"payment\" in clean</code> → True, so team = \"billing\""],
      ["8–11", "Skipped, because the first condition was already True", "Only one branch ever runs"],
      ["13", "A bool from two substring checks", "<code>urgent = True</code> (\"twice\" was found)"],
      ["14", "Conditional expression", "<code>priority = \"high\"</code>"],
      ["16", "<code>!r</code> shows the value with quotes, handy for spotting hidden spaces", "<code>'my payment failed twice!!'</code>"],
    ],
    output: `Cleaned: 'my payment failed twice!!'
Words: 4 | first word: my
Route to: billing | priority: high`,
    after: `<div class="callout small"><b>Limitation (and a teaser):</b> "I can't get my money back" contains neither "payment" nor "refund", so it goes to <i>general</i>. Keyword rules miss synonyms. On Day 18 you'll fix this with embeddings, which match <b>meaning</b>, not words.</div>`,
  },
  mistakes: [
    ["Forgetting to save a method result: <code>text.strip()</code>", "Nothing changes: strings are immutable", "<code>text = text.strip()</code>"],
    ["Case-sensitive matching: <code>\"Refund\" in \"refund please\"</code>", "False, so the rule silently doesn't fire", "Lower-case both sides before comparing"],
    ["Wrong elif order: a general check first", "Specific branches never run", "Most specific condition first"],
    ["<code>if x == \"a\" or \"b\":</code>", "Always True (<code>\"b\"</code> is truthy on its own)", "<code>if x == \"a\" or x == \"b\":</code> or <code>if x in (\"a\", \"b\"):</code>"],
    ["Doing maths on <code>input()</code> directly", "<code>TypeError</code> or string repetition", "Convert: <code>int(input())</code>"],
  ],
  realWorld: `<b>Real-world link:</b> production GenAI systems put a cheap rule layer <i>before</i> the LLM: block obvious prompt-injection phrases, redact things that look like card numbers, route FAQ-type questions to cached answers. It cuts cost and latency, and it's fully testable.`,
  labs: [
    { id: "d2-email", kind: "guided", title: "Normalise an email address",
      prompt: `<p>Data from forms is messy. Given <code>raw = "  Asha.Rao@Example.COM "</code>, create:</p>
      <ul><li><code>email</code>: stripped and lower-cased → <code>"asha.rao@example.com"</code></li>
      <li><code>username</code>: the part before <code>@</code> → <code>"asha.rao"</code></li>
      <li><code>domain</code>: the part after <code>@</code> → <code>"example.com"</code></li>
      <li><code>is_company</code>: True if the domain ends with <code>".com"</code></li></ul>
      <p>Then print: <code>asha.rao at example.com (company: True)</code></p>`,
      starter: `raw = "  Asha.Rao@Example.COM "

email = raw
username = ""
domain = ""
is_company = False

print(f"{username} at {domain} (company: {is_company})")
`,
      tests: `
def test_email():
    assert email == "asha.rao@example.com", f"email is {email!r}"

def test_parts():
    assert username == "asha.rao", f"username is {username!r}"
    assert domain == "example.com", f"domain is {domain!r}"

def test_is_company():
    assert is_company is True

def test_output():
    assert __printed__.strip() == "asha.rao at example.com (company: True)", f"Printed {__printed__.strip()!r}"
`,
      hints: ["<code>email = raw.strip().lower()</code>", "<code>email.split(\"@\")</code> returns a list of 2 parts: index 0 is the username, index 1 is the domain. Or use <code>email.find(\"@\")</code> with slicing.", "<code>domain.endswith(\".com\")</code> returns a bool."],
      solution: `raw = "  Asha.Rao@Example.COM "

email = raw.strip().lower()
username = email.split("@")[0]
domain = email.split("@")[1]
is_company = domain.endswith(".com")

print(f"{username} at {domain} (company: {is_company})")` },
    { id: "d2-grade", kind: "independent", title: "Quiz result classifier (with input)",
      prompt: `<p>Read a score with <code>input()</code> (the test types <code>72</code>, and other values too). Print exactly one line:</p>
      <ul><li><code>80</code> or more → <code>Mastered</code></li><li><code>60</code>–<code>79</code> → <code>Almost: revise weak topics</code></li><li>below 60 → <code>Revise the lesson</code></li><li>if the input isn't a number between 0 and 100 → <code>Invalid score</code></li></ul>`,
      stdin: "72\n",
      starter: `text = input("Score: ")

# your code here
`,
      tests: `
def out_for(value):
    return run_with_input(value + "\\n").replace("Score: ", "").strip()

def test_72():
    assert out_for("72") == "Almost: revise weak topics", out_for("72")

def test_boundaries():
    assert out_for("80") == "Mastered"
    assert out_for("79") == "Almost: revise weak topics"
    assert out_for("60") == "Almost: revise weak topics"
    assert out_for("59") == "Revise the lesson"

def test_invalid():
    assert out_for("abc") == "Invalid score", "Non-numbers should print 'Invalid score'"
    assert out_for("150") == "Invalid score", "Scores above 100 are invalid"
    assert out_for("-5") == "Invalid score"
`,
      hints: ["Check that the text is a number first: <code>text.strip().isdigit()</code> is True only for digits like \"72\" (and False for \"-5\" or \"abc\").", "Only after that check, convert: <code>score = int(text)</code>, then check the range <code>0 &lt;= score &lt;= 100</code>.", "Structure: <code>if not valid: print(\"Invalid score\")</code>, <code>elif score &gt;= 80: …</code>, <code>elif score &gt;= 60: …</code>, <code>else: …</code>"],
      solution: `text = input("Score: ").strip()

if not text.isdigit() or not 0 <= int(text) <= 100:
    print("Invalid score")
elif int(text) >= 80:
    print("Mastered")
elif int(text) >= 60:
    print("Almost: revise weak topics")
else:
    print("Revise the lesson")`,
      explain: "Thanks to short-circuiting, <code>int(text)</code> is only evaluated when <code>text.isdigit()</code> is True, so <code>\"abc\"</code> never reaches <code>int()</code>." },
    { id: "d2-debug", kind: "debug", title: "The router that sends everything to 'general'",
      prompt: `<p>For <code>"I need a REFUND for order 77"</code> this should print <code>billing</code>. For <code>"forgot my password"</code> → <code>account</code>. It has 3 logic bugs and <b>no error messages</b>. Read it like an interviewer would.</p>`,
      starter: `def route(message):
    text = message.strip()
    if "help" in text or "general":
        return "general"
    if "Refund" in text or "payment" in text:
        return "billing"
    elif "password" in text and "login" in text:
        return "account"
    return "general"

print(route("I need a REFUND for order 77"))
print(route("forgot my password"))
`,
      tests: `
def test_billing():
    assert route("I need a REFUND for order 77") == "billing"
    assert route("Payment failed") == "billing"

def test_account():
    assert route("forgot my password") == "account"
    assert route("Login not working") == "account"

def test_general():
    assert route("What are your opening hours?") == "general"
    assert route("help me please") == "general"
`,
      hints: ["<code>or \"general\"</code>: a non-empty string is always truthy, so that condition is always True. Does the help check even need to be first?", "\"REFUND\" vs \"Refund\": lower-case the text once at the start and compare with lower-case keywords.", "Should password AND login both be required, or either one?"],
      solution: `def route(message):
    text = message.strip().lower()
    if "refund" in text or "payment" in text:
        return "billing"
    elif "password" in text or "login" in text:
        return "account"
    return "general"`,
      explain: "Note the first function you've seen with <code>def</code>/<code>return</code>. You'll learn them properly on Day 5; for now, read <code>route(x)</code> as 'run these rules on x and give back the team'." },
  ],
  quiz: [
    { id: "q1", q: "What is <code>\"GenAI\"[1:4]</code>?", o: ["\"Gen\"", "\"enA\"", "\"enAI\"", "\"GenA\""], a: 1, e: "Start at index 1 ('e'), stop before index 4: e, n, A.", tag: "slicing", see: "strings" },
    { id: "q2", q: "After <code>s = \" Hi \"</code> and <code>s.strip()</code> (with no assignment), <code>s</code> is…", o: ["\"Hi\"", "\" Hi \"", "None", "Error"], a: 1, e: "Strings are immutable; strip() returned a new string that was thrown away.", tag: "string methods", see: "strings" },
    { id: "q3", q: "Which is True?", o: ["\"Refund\" in \"refund please\"", "\"fund\" in \"refund please\"", "\"please\" == \"Please\"", "\"\" is truthy"], a: 1, e: "Substring checks are case-sensitive; \"fund\" appears inside \"refund\". The empty string is falsy.", tag: "operators", see: "ops" },
    { id: "q4", q: "<code>\"a,b,,c\".split(\",\")</code> returns…", o: ["[\"a\",\"b\",\"c\"]", "[\"a\",\"b\",\"\",\"c\"]", "\"a b c\"", "Error"], a: 1, e: "Splitting on a comma keeps the empty string between two commas. Real CSV data does this!", tag: "string methods", see: "methods" },
    { id: "q5", q: "What does <code>input()</code> return when the user types 42?", o: ["the int 42", "the float 42.0", "the str \"42\"", "None"], a: 2, e: "input() always returns a string. Convert with int().", tag: "input", see: "input" },
    { id: "q6", q: "With <code>score = 95</code>, what prints?", code: "if score >= 60:\n    print(\"almost\")\nelif score >= 80:\n    print(\"mastered\")", o: ["almost", "mastered", "both", "nothing"], a: 0, e: "The first True branch wins and the rest are skipped. The order is wrong for this logic.", tag: "conditionals", see: "if" },
    { id: "q7", q: "<code>if x == \"a\" or \"b\":</code> is buggy because…", o: ["or isn't allowed in if", "\"b\" on its own is always truthy, so the condition is always True", "strings can't be compared", "it needs elif"], a: 1, e: "It parses as (x == \"a\") or (\"b\"). Write x in (\"a\", \"b\").", tag: "operators", see: "ops" },
    { id: "q8", q: "Which value is falsy?", o: ["\"0\"", "[0]", "0.0", "\" \""], a: 2, e: "0.0 is falsy. \"0\", [0] and \" \" are non-empty, so they're truthy.", tag: "operators", see: "ops" },
  ],
  interview: {
    q: "A support bot routes messages using keyword rules, but some refund requests end up in the 'general' queue. How would you debug it, and when would you replace the rules with an LLM or embeddings?",
    rubric: ["Collects failing examples first (logs) instead of guessing", "Checks normalisation: case, whitespace, punctuation, rule order", "Explains the core limit: synonyms and paraphrases (\"money back\") aren't keyword matches", "Proposes a hybrid: keep cheap rules for clear cases, use embeddings/LLM classification for the rest", "Mentions measuring: a small labelled test set and accuracy before/after"],
    answer: "First I'd <b>collect the misrouted messages</b> from the logs, so I work from evidence. Then I'd check the boring causes: case sensitivity, extra whitespace or punctuation, and <b>rule order</b> (a broad rule firing before a specific one). If those are fine, the real limit is that keywords can't handle <b>paraphrases</b>: \"I want my money back\" never says \"refund\". I'd keep the cheap rules for unambiguous cases (they're free, instant and testable) and send everything else to <b>embedding similarity or an LLM classifier</b>. I'd build a small <b>labelled test set</b> of about 50 messages and measure routing accuracy before and after, so I can prove the change helped and catch regressions.",
    followup: "How would you keep the LLM classifier's cost under control if traffic grows 10×?",
  },
};
