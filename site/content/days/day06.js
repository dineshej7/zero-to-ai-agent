import { py, sh, out, trace } from "../../js/ui.js";

export default {
  day: 6,
  title: "Files, JSON, CSV, errors, debugging & logging",
  prerequisites: [{ label: "Day 5: functions", day: 5 }, { label: "Day 3: dicts & lists", day: 3 }],
  objectives: [
    "Read and write text files safely with <code>with</code>, <code>encoding=\"utf-8\"</code> and <code>pathlib</code>",
    "Convert between Python objects and <b>JSON</b>, and read/write <b>CSV</b> with <code>csv.DictReader</code>",
    "Handle errors with <code>try / except / else / finally</code>, catching <b>specific</b> exceptions",
    "Raise your own errors with clear messages",
    "Read a traceback, use the VS Code debugger, and log with the <code>logging</code> module instead of <code>print</code>",
  ],
  why: {
    story: `<b>You ask an LLM to "reply in JSON".</b> 97 times out of 100 you get valid JSON. Once it wraps it in <code>\`\`\`json</code> fences, once it adds a friendly sentence first, and once it gets cut off mid-object because it hit the token limit. If your code does <code>json.loads(reply)</code> with no error handling, your app crashes three times in every hundred requests.<br><br>
      Today's skills (files, JSON, exceptions, logging) are exactly what turns a demo into something that survives real traffic. RAG ingestion is also file reading: PDFs, text, CSV exports.`,
    uses: ["Parsing JSON replies from LLMs and tool calls (with fallback when they're malformed)", "Ingesting documents from disk for RAG", "Saving evaluation results to JSON/CSV to compare experiments", "Logging every request (model, tokens, latency, errors) for debugging in production"],
    interview: ["\"How do you handle malformed LLM output?\" comes up in nearly every applied GenAI interview", "Bare <code>except:</code> is a red flag in code reviews", "Production-incident questions start with \"what do your logs show?\""],
  },
  path: { past: ["Collections", "Loops", "Functions"], now: "Files, JSON & errors", next: ["OOP", "HTTP APIs", "Testing", "…", "Structured outputs"] },
  watch: [
    { kind: "YouTube (free)", primary: true, title: "Python Tutorial: Using Try/Except Blocks for Error Handling", by: "Corey Schafer", url: "https://www.youtube.com/watch?v=NIWwJbo-9_8", minutes: 10,
      objectives: ["Why catch specific exceptions instead of everything?", "When do the <code>else</code> and <code>finally</code> blocks run?", "How do you raise your own exception?"] },
    { kind: "YouTube (free)", primary: true, title: "Python Tutorial: Working with JSON Data using the json Module", by: "Corey Schafer", url: "https://www.youtube.com/watch?v=9N6a-VLBa2I", minutes: 20,
      objectives: ["<code>loads</code> vs <code>load</code>, <code>dumps</code> vs <code>dump</code>: what's the 's'?", "Which Python types map to JSON objects and arrays?", "How do you pretty-print JSON?"] },
    { kind: "YouTube (free)", primary: false, title: "Python Tutorial: Logging Basics - Logging to Files, Setting Levels, and Formatting", by: "Corey Schafer", url: "https://www.youtube.com/watch?v=-ARI4Cz-awo", minutes: 14,
      objectives: ["What are the 5 log levels, in order?", "How do you send logs to a file?"] },
    { kind: "YouTube (free)", primary: false, title: "Python Tutorial: CSV Module - How to Read, Parse, and Write CSV Files", by: "Corey Schafer", url: "https://www.youtube.com/watch?v=q5uM4VKywbA", minutes: 16,
      objectives: ["Why use <code>DictReader</code> instead of splitting lines on commas yourself?"] },
    { kind: "Udemy", primary: false, title: "The Complete Python Bootcamp From Zero to Hero in Python", by: "Jose Portilla", url: "https://www.udemy.com/course/complete-python-bootcamp/",
      part: "Section <b>Errors and Exceptions Handling</b> (+ the <b>Files</b> lecture in <b>Python Object and Data Structure Basics</b>)." },
  ],
  learn: [
    { id: "files", title: "1. Files: open, read, write (the safe way)", html: `
${py`
from pathlib import Path

Path("notes.txt").write_text("line 1\\nline 2\\n", encoding="utf-8")   # quick write

with open("notes.txt", encoding="utf-8") as f:     # 'r' (read) is the default mode
    for line in f:                                 # a file is iterable, line by line
        print(line.strip())

with open("log.txt", "a", encoding="utf-8") as f:  # 'a' appends, 'w' OVERWRITES
    f.write("new entry\\n")
`}
<ul><li><b><code>with</code></b> closes the file automatically, even if an error happens inside. Always use it.</li>
<li><b><code>encoding="utf-8"</code></b>: on Windows the old default could break on ₹, é or Tamil text. (Python 3.15 makes UTF-8 the default everywhere; writing it explicitly is still good practice.)</li>
<li><b>Modes</b>: <code>"r"</code> read · <code>"w"</code> write (empties the file first!) · <code>"a"</code> append · add <code>"b"</code> for binary (PDFs, images).</li>
<li><b><code>pathlib.Path</code></b> is the modern way to handle paths: <code>Path("data") / "docs" / "a.txt"</code> works on Windows and Linux alike. Also: <code>.exists()</code>, <code>.suffix</code>, <code>.glob("*.pdf")</code>, <code>.read_text()</code>.</li></ul>` },
    { id: "json", title: "2. JSON: the language of APIs and LLMs", html: `
${trace(["Python", "JSON"], [["dict", "object <code>{ }</code>"], ["list / tuple", "array <code>[ ]</code>"], ["str", "string (double quotes only)"], ["int / float", "number"], ["True / False", "true / false"], ["None", "null"]])}
${py`
import json
data = {"model": "flash", "tokens": 412, "cached": None}
text = json.dumps(data)               # dict -> JSON string: '{"model": "flash", "tokens": 412, "cached": null}'
back = json.loads(text)               # JSON string -> dict
with open("run.json", "w", encoding="utf-8") as f:
    json.dump(data, f, indent=2)      # dict -> file (pretty)
with open("run.json", encoding="utf-8") as f:
    again = json.load(f)              # file -> dict
`}
<p>Memory trick: the <b>s</b> in <code>loads</code>/<code>dumps</code> stands for <b>string</b>. Without the s, they work with files.</p>` },
    { id: "csv", title: "3. CSV with DictReader / DictWriter", html: `
${py`
import csv
with open("customers.csv", encoding="utf-8", newline="") as f:
    rows = list(csv.DictReader(f))     # each row is a dict keyed by the header
# rows[0] -> {'id': '1', 'name': 'Asha', 'age': '31'}   <- every value is a STRING
`}
<p>Two traps: (1) all CSV values come in as <b>strings</b>, so convert them deliberately (and handle failures); (2) never split lines on <code>","</code> yourself, because quoted fields like <code>"Rao, Asha"</code> contain commas. <code>newline=""</code> is the documented way to open CSV files.</p>` },
    { id: "errors", title: "4. Exceptions: try / except / else / finally", html: `
${py`
def parse_age(text):
    try:
        age = int(text)                     # might raise ValueError
    except ValueError:
        print(f"not a number: {text!r}")
        return None
    else:
        return age                          # runs only if NO exception happened
    finally:
        print("checked", text)              # ALWAYS runs (cleanup, metrics)
`}
${trace(["Call", "Flow", "Returns"], [["<code>parse_age(\"31\")</code>", "try ✓ → else → finally", "31"], ["<code>parse_age(\"abc\")</code>", "try ✗ ValueError → except → finally", "None"]])}
<h4>Catch specific exceptions</h4>
<p><code>except:</code> (bare) or <code>except Exception:</code> also catches your own typos (<code>NameError</code>, <code>KeyError</code>), so bugs become silent wrong answers. Catch only what you <b>expect and can handle</b>: <code>FileNotFoundError</code>, <code>ValueError</code>, <code>json.JSONDecodeError</code>, <code>KeyError</code>…</p>
<h4>Raise your own</h4>
${py`
def set_temperature(t: float) -> float:
    if not 0 <= t <= 2:
        raise ValueError(f"temperature must be between 0 and 2, got {t}")
    return t
`}
<p>Fail <b>early and loudly</b> with a message that says what was wrong and what was expected. This is "validation at the boundary", which Pydantic automates on Day 15.</p>` },
    { id: "debug", title: "5. Debugging: read the traceback bottom-up, then use breakpoints", html: `
${out`
Traceback (most recent call last):
  File "main.py", line 12, in <module>
    report = build_report(rows)
  File "main.py", line 7, in build_report
    total += row["tokens"]
TypeError: unsupported operand type(s) for +=: 'int' and 'str'
`}
<ol><li><b>Last line first</b>: the error type and message. Here an int is being added to a str, so <code>row["tokens"]</code> is the string <code>"412"</code> (from a CSV!).</li>
<li><b>The line above</b> shows exactly where (line 7, in <code>build_report</code>).</li>
<li>The lines higher up show <b>how you got there</b> (the call chain).</li></ol>
<p><b>VS Code debugger:</b> click left of a line number to set a red-dot <b>breakpoint</b>, press <span class="kbd">F5</span> → "Python File". The program pauses there, and you can inspect every variable, then step line by line (<span class="kbd">F10</span>). It's far faster than adding prints. Quick print-debug trick: <code>print(f"{row=}")</code> prints <code>row={'tokens': '412'}</code>.</p>` },
    { id: "logging", title: "6. logging: print() for professionals", html: `
${py`
import logging, sys
logging.basicConfig(
    level=logging.INFO,                                   # show INFO and above
    format="%(asctime)s %(levelname)s %(name)s: %(message)s",
    handlers=[logging.FileHandler("app.log", encoding="utf-8"), logging.StreamHandler(sys.stdout)],
    force=True,                                           # (re)configure even if already set
)
log = logging.getLogger("ingest")
log.debug("details for developers")        # hidden at INFO level
log.info("loaded %d documents", 42)
log.warning("document %s is empty, skipping", "d7")
try:
    1 / 0
except ZeroDivisionError:
    log.exception("division failed")        # ERROR + the full traceback
`}
${trace(["Level", "Use it for"], [["DEBUG", "Detailed internals while developing"], ["INFO", "Normal events: request received, 42 docs loaded"], ["WARNING", "Something odd, but we continue (empty doc skipped, retrying)"], ["ERROR", "An operation failed"], ["CRITICAL", "The app can't continue"]])}
<p>Why not print? Logs have <b>levels</b> (turn detail up or down without editing code), <b>timestamps</b>, the <b>source</b>, and they can go to files or monitoring systems. On Day 36 the same idea feeds a tracing dashboard for every LLM call.</p>` },
  ],
  walkthrough: {
    intro: `<p>Safely process "LLM replies" that should be JSON, save the good ones and report the bad ones. Save as <code>day06_parse.py</code>.</p>`,
    code: `import json
import logging
import sys

logging.basicConfig(level=logging.INFO, format="%(levelname)s %(message)s", stream=sys.stdout, force=True)
log = logging.getLogger("parser")

replies = [
    '{"sentiment": "negative", "urgent": true}',
    '\`\`\`json\\n{"sentiment": "positive", "urgent": false}\\n\`\`\`',
    'Sure! Here is the JSON: {"sentiment": "neutral"',
]

def parse_reply(text):
    cleaned = text.strip().removeprefix("\`\`\`json").removesuffix("\`\`\`").strip()
    try:
        return json.loads(cleaned)
    except json.JSONDecodeError as e:
        log.warning("could not parse reply (%s): %r", e.msg, text[:30])
        return None

results = [parse_reply(r) for r in replies]
good = [r for r in results if r is not None]

with open("parsed.json", "w", encoding="utf-8") as f:
    json.dump(good, f, indent=2)

with open("parsed.json", encoding="utf-8") as f:
    saved = json.load(f)

print(f"parsed {len(good)}/{len(replies)}; saved {len(saved)} records")
print(saved[1]["sentiment"])`,
    lines: [
      ["5", "Configure logging once, at the start. <code>force=True</code> replaces any earlier config", "logs go to the terminal (stdout)"],
      ["8–12", "Three realistic replies: clean, wrapped in markdown fences, and broken/truncated", ""],
      ["15", "Strip spaces and the <code>```json</code> fences (<code>removeprefix</code>/<code>removesuffix</code> exist since Python 3.9)", "reply 2 → <code>{\"sentiment\": \"positive\", …}</code>"],
      ["16–20", "Try to parse; on <code>JSONDecodeError</code> (only that one!), log a warning with context and return None", "reply 3 → None + a WARNING line"],
      ["22–23", "Parse all, keep the successes", "<code>good</code> has 2 dicts"],
      ["25–29", "Write to a file, then read it back to prove the round trip works", "<code>saved == good</code>"],
    ],
    output: `WARNING could not parse reply (Expecting value): 'Sure! Here is the JSON: {"sent'
parsed 2/3; saved 2 records
positive`,
    after: `<div class="callout small"><b>Next level (Day 15):</b> instead of hoping for JSON, you'll use the API's <b>structured output</b> mode plus a Pydantic schema, and <b>retry</b> with the error message when validation fails. Today's try/except is the foundation.</div>`,
  },
  mistakes: [
    ["Opening with <code>\"w\"</code> when you meant to add", "The file is emptied first, so you lose data", "<code>\"a\"</code> to append; double-check modes"],
    ["Forgetting <code>encoding=\"utf-8\"</code> on Windows", "<code>UnicodeDecodeError</code> on ₹, é or Tamil text", "Always pass <code>encoding=\"utf-8\"</code>"],
    ["<code>except: pass</code>", "Bugs vanish and the output is silently wrong", "Catch specific exceptions; log them"],
    ["Doing maths on CSV values directly", "TypeError, or \"10\" + \"5\" = \"105\"", "Convert with int()/float() inside try/except"],
    ["<code>json.loads</code> on a file object (or <code>json.load</code> on a string)", "TypeError / AttributeError", "<b>s</b> = string: loads/dumps; no s = file"],
  ],
  realWorld: `<b>Real-world link:</b> a production GenAI service logs one line per LLM call, e.g. <code>INFO model=flash prompt_tokens=350 output_tokens=62 latency_ms=840 status=ok</code>. When users complain that answers got worse or slower, those logs are the first thing you search.`,
  labs: [
    { id: "d6-safe", kind: "guided", title: "safe_json(): never crash on bad LLM output",
      prompt: `<p>Write <code>safe_json(text)</code> that returns a <b>dict</b> or <b>None</b>:</p>
      <ul><li>strip whitespace and optional <code>\`\`\`json</code> / <code>\`\`\`</code> fences</li><li>parse with <code>json.loads</code></li>
      <li>return <code>None</code> if parsing fails (catch only <code>json.JSONDecodeError</code>) <b>or</b> if the result isn't a dict (e.g. a list)</li></ul>`,
      starter: `import json

def safe_json(text):
    pass

print(safe_json('{"ok": true}'))
print(safe_json('\`\`\`json\\n{"a": 1}\\n\`\`\`'))
print(safe_json('not json'))
`,
      tests: `
def test_plain():
    assert safe_json('{"ok": true}') == {"ok": True}

def test_fenced():
    assert safe_json('\`\`\`json\\n{"a": 1}\\n\`\`\`') == {"a": 1}
    assert safe_json('  \`\`\`\\n{"b": 2}\\n\`\`\`  ') == {"b": 2}

def test_invalid():
    assert safe_json("not json") is None
    assert safe_json('{"cut off": ') is None

def test_not_a_dict():
    assert safe_json("[1, 2, 3]") is None, "A list isn't the object we asked for"

def test_specific_except():
    assert "except:" not in __code__.replace(" ", ""), "Don't use a bare except"
`,
      hints: ["<code>t = text.strip()</code>, then <code>t.removeprefix(\"```json\").removeprefix(\"```\").removesuffix(\"```\").strip()</code>", "Wrap only the <code>json.loads</code> call in <code>try</code> / <code>except json.JSONDecodeError: return None</code>", "<code>return data if isinstance(data, dict) else None</code>"],
      solution: `import json

def safe_json(text):
    t = text.strip().removeprefix("\`\`\`json").removeprefix("\`\`\`").removesuffix("\`\`\`").strip()
    try:
        data = json.loads(t)
    except json.JSONDecodeError:
        return None
    return data if isinstance(data, dict) else None

print(safe_json('{"ok": true}'))
print(safe_json('\`\`\`json\\n{"a": 1}\\n\`\`\`'))
print(safe_json('not json'))` },
    { id: "d6-csv", kind: "independent", title: "CSV → clean JSON with an error report",
      prompt: `<p>The starter writes <code>customers.csv</code> for you. Read it with <code>csv.DictReader</code> and for each row:</p>
      <ul><li>convert <code>age</code> to int. If that fails, or the age isn't between 0 and 120, add <code>(line_number, "bad age: &lt;value&gt;")</code> to <code>errors</code> (data rows start at line 2, because line 1 is the header)</li>
      <li>if <code>email</code> is empty, add <code>(line_number, "missing email")</code></li><li>rows with no errors go into <code>clean</code> as dicts with <code>age</code> as an <b>int</b></li></ul>
      <p>Write <code>clean</code> to <code>clean.json</code> (indent=2) and print <code>3 clean, 4 errors</code> (one row has two problems).</p>`,
      starter: `import csv, json
from pathlib import Path

Path("customers.csv").write_text(
    "id,name,email,age\\n"
    "1,Asha,asha@example.com,31\\n"
    "2,Ravi,,45\\n"
    "3,Li,li@example.cn,abc\\n"
    "4,Sam,sam@example.com,40\\n"
    '5,"Rao, Meena",meena@example.com,29\\n'
    "6,Kumar,,250\\n",
    encoding="utf-8",
)

clean = []
errors = []
# your code here

`,
      tests: `
import json as _json
from pathlib import Path as _P

def test_clean_rows():
    ids = [r["id"] for r in clean]
    assert ids == ["1", "4", "5"], f"clean ids = {ids}"
    assert all(isinstance(r["age"], int) for r in clean), "age must be converted to int"
    assert clean[2]["name"] == "Rao, Meena", "Use csv.DictReader so quoted commas work"

def test_errors():
    assert (3, "missing email") in errors, errors
    assert (4, "bad age: abc") in errors, errors
    assert (7, "bad age: 250") in errors and (7, "missing email") in errors, errors
    assert len(errors) == 4, f"{len(errors)} errors: {errors}"

def test_file():
    saved = _json.loads(_P("clean.json").read_text(encoding="utf-8"))
    assert saved == clean

def test_output():
    assert __printed__.strip() == "3 clean, 4 errors", __printed__
`,
      hints: ["<code>for line_no, row in enumerate(csv.DictReader(f), start=2):</code> gives the real file line numbers.", "Collect problems for <i>this</i> row in a small list <code>row_errors</code>; if it's empty, append the row to <code>clean</code>, otherwise extend <code>errors</code>.", "<code>try: age = int(row[\"age\"]) except ValueError: age = None</code>, then check <code>age is None or not 0 &lt;= age &lt;= 120</code>."],
      solution: `import csv, json
from pathlib import Path

Path("customers.csv").write_text(
    "id,name,email,age\\n"
    "1,Asha,asha@example.com,31\\n"
    "2,Ravi,,45\\n"
    "3,Li,li@example.cn,abc\\n"
    "4,Sam,sam@example.com,40\\n"
    '5,"Rao, Meena",meena@example.com,29\\n'
    "6,Kumar,,250\\n",
    encoding="utf-8",
)

clean = []
errors = []
with open("customers.csv", encoding="utf-8", newline="") as f:
    for line_no, row in enumerate(csv.DictReader(f), start=2):
        row_errors = []
        try:
            age = int(row["age"])
        except ValueError:
            age = None
        if age is None or not 0 <= age <= 120:
            row_errors.append((line_no, f"bad age: {row['age']}"))
        if not row["email"].strip():
            row_errors.append((line_no, "missing email"))
        if row_errors:
            errors.extend(row_errors)
        else:
            clean.append({**row, "age": age})

with open("clean.json", "w", encoding="utf-8") as f:
    json.dump(clean, f, indent=2)

print(f"{len(clean)} clean, {len(errors)} errors")`,
      explain: "Note <code>{**row, \"age\": age}</code>: it copies the row dict and overrides one key. Six rows produce 4 error entries: one row has two problems. Should the summary count <i>rows</i> with errors (3) or <i>errors</i> (4)? Both are defensible; say which in your report. That's a data-governance judgement call." },
    { id: "d6-debug", kind: "debug", title: "The settings loader that always returns defaults",
      prompt: `<p><code>load_settings</code> should return <code>(model, temperature)</code> from <code>settings.json</code>, fall back to <code>("default-model", 0.7)</code> <b>only when the file doesn't exist</b>, and let a <b>broken JSON file raise an error</b> (we want to know about that!). Right now it always returns the defaults. Find out why, and fix it properly.</p>`,
      starter: `import json
from pathlib import Path

Path("settings.json").write_text('{"model": "flash", "temperature": 0.2}', encoding="utf-8")

def load_settings(path):
    try:
        with open(path, encoding="utf-8") as f:
            data = json.load(f)
        return data["model"], data["temperture"]
    except:
        return "default-model", 0.7

print(load_settings("settings.json"))
`,
      tests: `
import json as _json
from pathlib import Path as _P

def test_reads_file():
    assert load_settings("settings.json") == ("flash", 0.2)

def test_missing_file_defaults():
    assert load_settings("does_not_exist.json") == ("default-model", 0.7)

def test_broken_json_raises():
    _P("broken.json").write_text('{"model": "flash",', encoding="utf-8")
    try:
        load_settings("broken.json")
    except ValueError:
        return
    raise AssertionError("A broken settings file should raise (json.JSONDecodeError is a ValueError), not silently use defaults")
`,
      hints: ["Temporarily remove the <code>try/except</code> and run it: what error do you see?", "There's a typo in a key name.", "Replace the bare <code>except:</code> with <code>except FileNotFoundError:</code> so other errors surface."],
      solution: `import json
from pathlib import Path

Path("settings.json").write_text('{"model": "flash", "temperature": 0.2}', encoding="utf-8")

def load_settings(path):
    try:
        with open(path, encoding="utf-8") as f:
            data = json.load(f)
    except FileNotFoundError:
        return "default-model", 0.7
    return data["model"], data["temperature"]

print(load_settings("settings.json"))`,
      explain: "The bare <code>except:</code> was hiding a <code>KeyError: 'temperture'</code>, a typo. That's why bare excepts are dangerous: they turn bugs into wrong answers with no error. Notice the try block is now as small as possible." },
    { id: "d6-log", kind: "local", title: "Log to a file on your machine",
      prompt: `<p>Copy the logging example from Learn §6 into <code>day06_logging.py</code> in your project, run it with <code>uv run day06_logging.py</code>, then show the log file:</p>${sh`
> Get-Content app.log
`}<p>Paste the file's contents.</p>`,
      check: "(INFO|WARNING|ERROR)\\s+ingest", success: "Your app now writes a real log file. In production these lines go to a log system or dashboard.",
      failHelp: "Expected lines containing <code>INFO ingest</code> / <code>WARNING ingest</code>. Check that the format string includes <code>%(levelname)s %(name)s</code>.",
      hints: ["The log file is created in the folder you ran the script from. Run <code>ls</code> to see it."] },
  ],
  quiz: [
    { id: "q1", q: "Why use <code>with open(...) as f:</code>?", o: ["It's faster", "It closes the file automatically, even if an error occurs", "It's required for reading", "It encrypts the file"], a: 1, e: "Context managers guarantee cleanup.", tag: "files", see: "files" },
    { id: "q2", q: "Opening an existing file with mode <code>\"w\"</code>…", o: ["appends to it", "empties it first", "reads it", "raises an error"], a: 1, e: "\"w\" truncates the file. Use \"a\" to append.", tag: "files", see: "files" },
    { id: "q3", q: "<code>json.loads</code> takes…", o: ["a file object", "a JSON string", "a dict", "a path"], a: 1, e: "s = string. json.load takes a file object.", tag: "json", see: "json" },
    { id: "q4", q: "What type is every value from <code>csv.DictReader</code>?", o: ["auto-detected", "str", "int", "bytes"], a: 1, e: "CSV is text; you convert values yourself.", tag: "csv", see: "csv" },
    { id: "q5", q: "When does the <code>else</code> block of a try statement run?", o: ["always", "only when an exception happened", "only when NO exception happened", "never"], a: 2, e: "else = the try succeeded; finally = always.", tag: "exceptions", see: "errors" },
    { id: "q6", q: "Why is <code>except: pass</code> bad?", o: ["It's slow", "It hides every error, including real bugs and typos", "It's a syntax error", "It only catches ValueError"], a: 1, e: "Silent failures produce wrong results that are hard to trace.", tag: "exceptions", see: "errors" },
    { id: "q7", q: "Reading a traceback, start with…", o: ["the first line", "the last line (error type + message)", "the middle", "the file name"], a: 1, e: "Last line = what went wrong; the line above = where.", tag: "debugging", see: "debug" },
    { id: "q8", q: "At level INFO, which message is hidden?", o: ["log.error", "log.warning", "log.debug", "log.critical"], a: 2, e: "DEBUG is below INFO.", tag: "logging", see: "logging" },
  ],
  interview: {
    q: "Your app asks an LLM for JSON, but about 3% of responses fail to parse and the app crashes. Walk me through how you'd make this robust.",
    rubric: ["Catch the specific parsing error (JSONDecodeError) and log it with context (no bare except)", "Clean common issues first: markdown fences, leading/trailing text", "Use the provider's structured-output/JSON mode + schema validation (Pydantic) where available", "Retry with the error fed back to the model, with a max retry count; then a graceful fallback", "Measure it: track the parse-failure rate in logs/metrics and add failing examples to a test set"],
    answer: "First, <b>never crash</b>: wrap parsing in <code>try/except json.JSONDecodeError</code>, log the failure with the request ID and a snippet, and return a controlled fallback. Second, fix the <b>common causes</b> cheaply: strip markdown fences and any text around the JSON object. Third, prevent the problem at the source: use the provider's <b>structured output / JSON mode</b> with a schema, and validate the result with <b>Pydantic</b> so types and required fields are checked too. Fourth, on a validation failure, <b>retry</b> once or twice and include the validation error in the prompt so the model can correct itself, with a hard max. Finally, <b>measure</b>: track the parse-failure rate as a metric and save the failing outputs as regression test cases, so we can see whether a prompt or model change makes things better or worse.",
    followup: "Why might a retry loop on parse failures make costs explode, and how do you cap it?",
  },
};
