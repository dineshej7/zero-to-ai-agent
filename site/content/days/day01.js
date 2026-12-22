import { py, sh, out, trace } from "../../js/ui.js";

export default {
  day: 1,
  title: "Your setup, the terminal & your first program",
  prerequisites: [],
  objectives: [
    "Install Python 3.14 with <b>uv</b> and open a project in VS Code",
    "Use the terminal to move between folders and run a Python file",
    "Explain what a <b>variable</b> is and what really happens in memory",
    "Use the 5 basic types: <code>int</code>, <code>float</code>, <code>str</code>, <code>bool</code>, <code>None</code>, and check them with <code>type()</code>",
    "Print clear messages with <b>f-strings</b>",
    "Make your first Git commit, the start of your portfolio",
  ],
  why: {
    story: `<b>Every GenAI app is a Python program that moves data around.</b> When an AI support bot answers a customer, Python code:
      <ul><li>stores the customer's question in a <b>string</b> (<code>str</code>)</li>
      <li>sends it to an LLM and gets back a reply plus a <b>number of tokens used</b> (<code>int</code>)</li>
      <li>reads a <b>confidence score</b> like 0.83 (<code>float</code>)</li>
      <li>decides <b>True/False</b> whether to escalate to a human (<code>bool</code>)</li>
      <li>handles "no answer found" as <code>None</code></li></ul>
      Today's five types are literally the building blocks of that bot. You can't debug an AI app if you can't tell a <code>"5"</code> from a <code>5</code>.`,
    body: `<p>Here's a peek at code you'll write on Day 15. Don't try to understand it yet: just notice that it's made of today's pieces.</p>
${py`
question = "How do I get a refund?"          # str
tokens_used = 412                             # int
confidence = 0.83                             # float
needs_human = confidence < 0.6                # bool  -> False
answer = None                                 # None until the LLM replies
print(f"Used {tokens_used} tokens, confidence {confidence:.0%}")
`}`,
    uses: ["Reading prompts and model replies (strings)", "Counting tokens and cost (ints and floats)", "Guardrail decisions such as 'block this answer?' (bools)", "Handling missing values safely (None)"],
    interview: ["Python basics come up in almost every GenAI interview loop (job ads: Python 97%)", "\"What's the difference between <code>5</code> and <code>\"5\"</code>?\" sounds trivial, but type bugs are the #1 cause of broken data pipelines", "Showing a clean setup (uv, Git, VS Code) signals you work like an engineer, not a notebook-only learner"],
  },
  path: { past: [], now: "Setup + variables", next: ["Strings & decisions", "Collections", "Loops", "Functions", "…", "LLM apps"] },
  watch: [
    { kind: "YouTube (free)", primary: true, title: "Python Tutorial for Beginners 1: Install and Setup for Mac and Windows", by: "Corey Schafer", url: "https://www.youtube.com/watch?v=YYXdXT2l-Gg", minutes: 15,
      part: "Whole video, but <b>install Python with uv instead</b> (see the Learn section). Watch it for the ideas: what the interpreter is and how running a .py file works.",
      objectives: ["What is the 'interpreter' and what does it do with your .py file?", "What's the difference between typing in the interactive prompt and running a file?", "Where does the output appear?"],
      note: "This video is from 2017 and installs Python from python.org. That still works, but in 2026 we use <b>uv</b>: one tool that installs Python, creates environments and manages packages. The concepts are identical." },
    { kind: "YouTube (free)", primary: true, title: "Python Tutorial: UV - A Faster, All-in-One Package Manager to Replace Pip and Venv", by: "Corey Schafer", url: "https://www.youtube.com/watch?v=AMdG7IjgSPM", minutes: 30,
      part: "Watch the first half (installing uv, <code>uv init</code>, <code>uv run</code>). Packages come on Day 5.",
      objectives: ["What problem does uv solve compared with pip + venv?", "What files does <code>uv init</code> create?", "What does <code>uv run</code> do before running your script?"] },
    { kind: "YouTube (free)", primary: false, title: "Python Tutorial for Beginners 3: Integers and Floats", by: "Corey Schafer", url: "https://www.youtube.com/watch?v=khKv-8q7YmY", minutes: 12,
      part: "Numbers and basic arithmetic.", objectives: ["Why is 3 / 2 equal to 1.5 but 3 // 2 equal to 1?", "How do you convert the string '10' to a number?"] },
    { kind: "Udemy", primary: false, title: "The Complete Python Bootcamp From Zero to Hero in Python", by: "Jose Portilla", url: "https://www.udemy.com/course/complete-python-bootcamp/",
      part: "Sections <b>Course Overview</b> + <b>Python Setup</b> + the first lectures of <b>Python Object and Data Structure Basics</b> (numbers, variable assignment). Check the section names on Udemy.",
      note: "Jose uses Anaconda/Jupyter. You can follow his explanations, but write your code in VS Code with uv as shown here, which is how real projects are built." },
  ],
  learn: [
    { id: "what", title: "1. What is Python, and what happens when you run a program?", html: `
<p>A <b>program</b> is a text file of instructions. Python is a <b>language</b> for writing those instructions, and the <b>Python interpreter</b> is the program that reads your file <i>top to bottom</i> and carries out each line.</p>
<div class="diagram"><svg viewBox="0 0 720 120" role="img" aria-label="hello.py goes to the interpreter, which produces output">
<g font-size="14" fill="currentColor"><rect x="10" y="30" width="170" height="60" rx="10" fill="none" stroke="currentColor" opacity=".5"/><text x="95" y="57" text-anchor="middle">hello.py</text><text x="95" y="76" text-anchor="middle" font-size="11" opacity=".7">your instructions (text)</text>
<path d="M180 60H260" stroke="currentColor" opacity=".5"/><text x="220" y="52" text-anchor="middle" font-size="11" opacity=".7">uv run</text>
<rect x="260" y="20" width="200" height="80" rx="10" fill="#4f46e5" fill-opacity=".15" stroke="#4f46e5"/><text x="360" y="55" text-anchor="middle" font-weight="600">Python interpreter 3.14</text><text x="360" y="76" text-anchor="middle" font-size="11" opacity=".7">reads line 1, runs it, then line 2…</text>
<path d="M460 60H540" stroke="currentColor" opacity=".5"/>
<rect x="540" y="30" width="170" height="60" rx="10" fill="none" stroke="currentColor" opacity=".5"/><text x="625" y="57" text-anchor="middle">Output in terminal</text><text x="625" y="76" text-anchor="middle" font-size="11" opacity=".7">Hello, GenAI!</text></g></svg></div>
<p>Two ways to run Python: the <b>interactive prompt (REPL)</b>, good for trying one line, and <b>running a file</b>, which is how every real project works. Since Python 3.13 the REPL has colours and multi-line editing.</p>` },
    { id: "setup", title: "2. Setting up (Windows, about 20 minutes)", html: `
<p><b>Why uv?</b> Old way: install Python from python.org, then create a virtual environment with <code>venv</code>, then install packages with <code>pip</code> (three tools). <b>uv</b> (by Astral, the 2026 default) does all of it, much faster. Your system already has Python 3.14, which is fine, but uv makes each project reproducible: anyone can clone your repo and get the exact same setup.</p>
<p><b>Step 1: install uv.</b> Open <b>PowerShell</b> (Start menu → type "PowerShell") and run:</p>
${sh`
> powershell -ExecutionPolicy ByPass -c "irm https://astral.sh/uv/install.ps1 | iex"
`}
<p>Close and reopen PowerShell so it finds the new command, then check it:</p>
${sh`
> uv --version
uv 0.14.0 (or newer)
> uv python install 3.14
`}
<p><b>Step 2: VS Code.</b> Install from code.visualstudio.com, then add the <b>Python</b> extension (by Microsoft). It now comes with the <b>Python Environments</b> extension, which finds your project's <code>.venv</code> automatically and uses uv. (Older tutorials show a different interpreter picker. Ignore those screenshots.)</p>
<p><b>Step 3: Git.</b> Already installed on your laptop. Tell it who you are (once):</p>
${sh`
> git config --global user.name "Your Name"
> git config --global user.email "you@example.com"
> git config --global init.defaultBranch main
`}
<div class="callout small">Why <code>init.defaultBranch main</code>? Git 3.0 (expected 2027) makes <code>main</code> the default anyway. Setting it now keeps you in line with GitHub.</div>` },
    { id: "terminal", title: "3. The terminal: 6 commands you'll use every day", html: `
<p>The terminal is a text way to talk to your computer. AI engineering lives here: running scripts, installing packages, Git, Docker, deploying. In VS Code open it with <span class="kbd">Ctrl</span>+<span class="kbd">\`</span>.</p>
${trace(["Command (PowerShell)", "What it does", "Example"], [
  ["<code>pwd</code>", "Print Working Directory: where am I?", "<code>C:\\Users\\you</code>"],
  ["<code>ls</code>", "List what's in this folder", "shows files and folders"],
  ["<code>cd folder</code>", "Change Directory: go into a folder", "<code>cd genai-course</code>"],
  ["<code>cd ..</code>", "Go up one folder", ""],
  ["<code>mkdir name</code>", "Make a new folder", "<code>mkdir day01</code>"],
  ["<code>uv run file.py</code>", "Run a Python file with the project's Python", "<code>uv run hello.py</code>"],
])}
<p><b>Create your course project</b> (you'll use it for all 40 days):</p>
${sh`
> cd $HOME
> mkdir genai-course
> cd genai-course
> uv init
Initialized project \`genai-course\`
> ls
.gitignore  .python-version  main.py  pyproject.toml  README.md
> uv run main.py
Hello from genai-course!
`}
<p><code>uv init</code> created a <code>pyproject.toml</code> (the project's ID card: name, Python version, dependencies), a <code>.python-version</code> file, a <code>.gitignore</code> and a sample <code>main.py</code>. The first <code>uv run</code> also creates <code>.venv</code>, the project's private Python environment.</p>
<div class="callout warn small">Tip: <span class="kbd">Tab</span> autocompletes folder names and <span class="kbd">↑</span> repeats previous commands. Use them constantly.</div>` },
    { id: "variables", title: "4. Variables: name tags, not boxes", html: `
<p>A <b>variable</b> is a <b>name that points to a value</b> stored in memory. Think of a name tag stuck onto an object, not a box that contains it.</p>
${py`
price = 100
discount = price
price = 80
`}
<p>Step by step, here's what's in memory after each line:</p>
${trace(["After line", "price →", "discount →", "What happened"], [
  ["1", "100", "(not yet)", "Python creates the value <code>100</code> and sticks the tag <code>price</code> on it"],
  ["2", "100", "100", "<code>discount</code> is a second tag on the <i>same</i> value 100 (no copy is made)"],
  ["3", "<b>80</b>", "100", "The <code>price</code> tag moves to a new value 80; <code>discount</code> still points at 100"],
])}
<p>So <code>print(discount)</code> shows <b>100</b>. Beginners often expect 80. Remember: <code>=</code> means "make this name point to that value", not "these two are now linked forever".</p>
<h4>Naming rules (and conventions)</h4>
<ul><li>Letters, digits, underscores; can't start with a digit: <code>total_tokens</code> ✅ <code>2nd_try</code> ❌</li>
<li>Case-sensitive: <code>Price</code> and <code>price</code> are different variables</li>
<li>Convention: <b>snake_case</b> and descriptive names: <code>max_retries</code>, not <code>m</code></li></ul>` },
    { id: "types", title: "5. The 5 basic types (with a GenAI example each)", html: `
${trace(["Type", "Example", "Used in a GenAI app for…", "<code>type()</code> shows"], [
  ["<code>int</code>", "<code>412</code>", "token counts, retry counts", "<code>&lt;class 'int'&gt;</code>"],
  ["<code>float</code>", "<code>0.83</code>", "confidence, temperature, cost in $", "<code>&lt;class 'float'&gt;</code>"],
  ["<code>str</code>", "<code>\"Hello\"</code>", "prompts, answers, file names", "<code>&lt;class 'str'&gt;</code>"],
  ["<code>bool</code>", "<code>True</code> / <code>False</code>", "\"is this answer grounded?\"", "<code>&lt;class 'bool'&gt;</code>"],
  ["<code>NoneType</code>", "<code>None</code>", "\"no result yet / not found\"", "<code>&lt;class 'NoneType'&gt;</code>"],
])}
<h4>Why types matter: the classic bug</h4>
${py`
tokens = "412"        # came from a text file, so it's a str!
print(tokens * 2)     # repeats the text: 412412
print(int(tokens) * 2)  # converts first: 824
`}
<p><code>int()</code>, <code>float()</code>, <code>str()</code> and <code>bool()</code> convert between types. Converting text that isn't a number, like <code>int("abc")</code>, raises a <code>ValueError</code>. You'll learn to handle that on Day 6.</p>
<h4>Arithmetic in one table</h4>
${trace(["Expression", "Result", "Note"], [["<code>7 / 2</code>", "3.5", "/ always gives a float"], ["<code>7 // 2</code>", "3", "floor division"], ["<code>7 % 2</code>", "1", "remainder (\"is it even?\")"], ["<code>2 ** 10</code>", "1024", "power"], ["<code>0.1 + 0.2</code>", "0.30000000000000004", "floats are approximate. Never compare money floats with =="]])}` },
    { id: "fstrings", title: "6. Printing with f-strings", html: `
<p>An <b>f-string</b> (the <code>f</code> before the quote) lets you drop variables straight into text using <code>{ }</code>. You'll use them to build prompts for LLMs all the time.</p>
${py`
model = "gemini-flash"
cost = 0.0042
calls = 3
print(f"{calls} calls to {model} cost \${cost * calls:.4f}")
`}
${out`3 calls to gemini-flash cost $0.0126`}
<p><code>:.4f</code> means "format as a float with 4 decimals". Other handy ones: <code>{x:,}</code> → <code>1,234,567</code>, <code>{0.83:.0%}</code> → <code>83%</code>, and <code>{x=}</code> → prints <code>x=42</code>, great for debugging.</p>
<div class="callout small"><b>New in Python 3.14: t-strings</b> (<code>t"..."</code>) look like f-strings but produce a <i>template object</i> instead of a finished string, so code can inspect and sanitise the inserted values before combining them. Useful later for safe prompt templates. Today, f-strings are all you need.</div>` },
    { id: "git", title: "7. Git: save points for your code", html: `
<p><b>Git</b> records snapshots ("commits") of your project, so you can go back in time, see what changed, and later push to <b>GitHub</b>, which becomes your public portfolio. Interviewers will look at your commit history.</p>
${sh`
> cd $HOME\genai-course
> git init
> git add .
> git commit -m "Day 1: project setup and first program"
> git log --oneline
a1b2c3d (HEAD -> main) Day 1: project setup and first program
`}
${trace(["Command", "Meaning"], [["<code>git init</code>", "Start tracking this folder"], ["<code>git add .</code>", "Choose ALL changed files for the next snapshot (\"staging\")"], ["<code>git commit -m \"…\"</code>", "Take the snapshot, with a message describing what changed"], ["<code>git log --oneline</code>", "List snapshots, newest first"]])}
<p>Good commit messages say <i>what and why</i>: "Add email validation to loader", not "update".</p>` },
  ],
  walkthrough: {
    intro: `<p>Create <code>day01.py</code> in your <code>genai-course</code> folder, <b>type</b> this (don't paste it: typing builds memory), then run <code>uv run day01.py</code>.</p>`,
    code: `# day01.py: a tiny "LLM usage report"
model_name = "gemini-flash"
prompt_tokens = 350
reply_tokens = 62
price_per_1k_tokens = 0.0003

total_tokens = prompt_tokens + reply_tokens
cost = total_tokens / 1000 * price_per_1k_tokens
is_expensive = cost > 0.01

print(f"Model: {model_name}")
print(f"Tokens used: {total_tokens}")
print(f"Cost: \${cost:.6f}")
print(f"Expensive? {is_expensive}")
print(type(total_tokens), type(cost), type(is_expensive))`,
    lines: [
      ["1", "A comment: Python ignores everything after <code>#</code>", "Explains intent for humans"],
      ["2", "Variable <code>model_name</code> points to a <b>str</b>", "<code>\"gemini-flash\"</code>"],
      ["3–4", "Two <b>int</b> variables", "<code>prompt_tokens = 350</code>, <code>reply_tokens = 62</code>"],
      ["5", "A <b>float</b>: the price per 1,000 tokens (example price)", "<code>0.0003</code>"],
      ["7", "Adds two ints → int", "<code>total_tokens = 412</code>"],
      ["8", "<code>/</code> always gives a float: 412 / 1000 = 0.412, × 0.0003", "<code>cost = 0.0001236</code>"],
      ["9", "A comparison gives a <b>bool</b>", "<code>0.0001236 > 0.01</code> → <code>is_expensive = False</code>"],
      ["11–14", "f-strings insert values; <code>:.6f</code> shows 6 decimals", "<code>$0.000124</code> (rounded for display only, the variable is unchanged)"],
      ["15", "<code>type()</code> tells you what each variable holds", "int, float, bool"],
    ],
    output: `Model: gemini-flash
Tokens used: 412
Cost: $0.000124
Expensive? False
<class 'int'> <class 'float'> <class 'bool'>`,
    after: `<div class="callout small"><b>Connect it:</b> on Day 13 the numbers 350 and 62 will come from a real Gemini API response (<code>response.usage_metadata</code>), and this exact calculation becomes your cost tracker.</div>`,
  },
  mistakes: [
    ["Running <code>python day01.py</code> in the wrong folder", "<code>can't open file … No such file or directory</code>", "<code>pwd</code> to check where you are, then <code>cd</code> into the project folder"],
    ["Adding a str and an int: <code>\"Tokens: \" + 412</code>", "<code>TypeError: can only concatenate str (not \"int\") to str</code>", "Use an f-string: <code>f\"Tokens: {412}\"</code>, or <code>str(412)</code>"],
    ["Forgetting the <code>f</code>: <code>print(\"Cost {cost}\")</code>", "Prints the braces literally: <code>Cost {cost}</code>", "Add the f: <code>print(f\"Cost {cost}\")</code>"],
    ["Using <code>=</code> when you meant to compare", "<code>if x = 5:</code> is a SyntaxError", "<code>=</code> assigns, <code>==</code> compares"],
    ["Comparing floats with <code>==</code>", "<code>0.1 + 0.2 == 0.3</code> is <b>False</b>", "Use <code>round(x, 2)</code> or <code>math.isclose()</code>"],
  ],
  realWorld: `<b>Real-world link:</b> LLM providers bill per token, so a production GenAI service logs exactly these values (model, prompt tokens, reply tokens, cost) for every request. Tools like Langfuse (Day 36) build dashboards from them. You just wrote version 0.1 of that.`,
  labs: [
    { id: "d1-setup", kind: "local", title: "Prove your setup works", required: true,
      prompt: `<p>In PowerShell, inside your <code>genai-course</code> folder, run these two commands:</p>${sh`
> uv --version
> uv run python --version
`}`,
      check: "Python 3\\.1[45]\\.\\d+", success: "Python 3.14+ is running through uv. Your setup is ready.",
      failHelp: "Expected a line like <code>Python 3.14.x</code>. If uv isn't found, close and reopen PowerShell. If it shows 3.12 or older, run <code>uv python pin 3.14</code>.",
      hints: ["If <code>uv</code> is \"not recognized\", the installer finished but PowerShell needs restarting.", "Run <code>uv python pin 3.14</code> inside the project, then <code>uv run python --version</code> again."] },
    { id: "d1-vars", kind: "guided", title: "Your learner profile (variables & types)",
      prompt: `<p>Create these variables, then print <b>exactly</b> this line (using an f-string):</p>${out`Learner: Asha | Experience: 4.8 years | Hours/week: 25 | Learning GenAI: True`}
      <p>Variables: <code>name</code> (str "Asha"), <code>experience_years</code> (float 4.8), <code>hours_per_week</code> (int 25), <code>learning_genai</code> (bool True).</p>`,
      starter: `# 1. Create the four variables here
name = "Asha"


# 2. Print the line using ONE f-string
`,
      tests: `
def test_types():
    assert isinstance(name, str), "name should be a str"
    assert isinstance(experience_years, float), "experience_years should be a float (4.8)"
    assert type(hours_per_week) is int, "hours_per_week should be an int (25), without quotes"
    assert learning_genai is True, "learning_genai should be the bool True, not the string 'True'"

def test_output():
    expected = "Learner: Asha | Experience: 4.8 years | Hours/week: 25 | Learning GenAI: True"
    assert __printed__.strip() == expected, f"Printed: {__printed__.strip()!r}"
`,
      hints: ["A float has a decimal point: <code>experience_years = 4.8</code>. A bool is written without quotes: <code>True</code>.", "Start the f-string like this: <code>print(f\"Learner: {name} | Experience: …\")</code>", "Spaces and the <code>|</code> characters must match exactly. Compare your output with the expected line character by character."],
      solution: `name = "Asha"
experience_years = 4.8
hours_per_week = 25
learning_genai = True

print(f"Learner: {name} | Experience: {experience_years} years | Hours/week: {hours_per_week} | Learning GenAI: {learning_genai}")` },
    { id: "d1-hours", kind: "independent", title: "How many hours is this course?",
      prompt: `<p>The course has <b>28 weekdays</b> at 3 hours and <b>12 weekend days</b> at 5 hours. Write a program that computes:</p>
      <ul><li><code>total_hours</code>: the total (an int)</li><li><code>avg_per_day</code>: total ÷ 40 days, a float</li></ul>
      <p>Then print exactly:</p>${out`Total: 144 hours | Average: 3.6 h/day`}<p>Don't hard-code 144: calculate it from the numbers above, so the code still works if the plan changes.</p>`,
      starter: `weekdays = 28
weekend_days = 12
weekday_hours = 3
weekend_hours = 5

# your code here
`,
      tests: `
def test_total():
    assert total_hours == 144, f"total_hours is {total_hours!r}"
    assert type(total_hours) is int, "total_hours should be an int"

def test_avg():
    assert abs(avg_per_day - 3.6) < 1e-9, f"avg_per_day is {avg_per_day!r}"

def test_not_hardcoded():
    assert "144" not in __code__, "Calculate the total instead of typing 144"

def test_output():
    assert __printed__.strip() == "Total: 144 hours | Average: 3.6 h/day", f"Printed: {__printed__.strip()!r}"
`,
      hints: ["total = weekdays × weekday_hours + weekend_days × weekend_hours", "Average = total_hours / (weekdays + weekend_days). <code>/</code> gives a float automatically.", "To show 3.6 you can just print the float, or use <code>{avg_per_day:.1f}</code>."],
      solution: `weekdays = 28
weekend_days = 12
weekday_hours = 3
weekend_hours = 5

total_hours = weekdays * weekday_hours + weekend_days * weekend_hours
avg_per_day = total_hours / (weekdays + weekend_days)

print(f"Total: {total_hours} hours | Average: {avg_per_day:.1f} h/day")` },
    { id: "d1-debug", kind: "debug", title: "Fix the broken token counter",
      prompt: `<p>This program should print <code>Total tokens: 462</code> and <code>Next request allowed: True</code>. It has <b>3 bugs</b>. Run it, read the error, fix one bug at a time.</p>`,
      starter: `prompt_tokens = "400"
reply_tokens = 62
limit = 1000

total = prompt_tokens + reply_tokens
print("Total tokens: {total}")
next_allowed = total < limit
print(f"Next request allowed: {next_allowd}")
`,
      tests: `
def test_total_is_int():
    assert total == 462, f"total is {total!r}"

def test_output():
    lines = __printed__.strip().splitlines()
    assert lines == ["Total tokens: 462", "Next request allowed: True"], f"Printed: {lines!r}"
`,
      hints: ["Bug 1: <code>\"400\"</code> is a string. What happens when you add a string and an int? Convert with <code>int()</code>, or remove the quotes.", "Bug 2: the first print is missing something before the quote.", "Bug 3: read the NameError carefully and compare the spelling of the variable names."],
      solution: `prompt_tokens = 400
reply_tokens = 62
limit = 1000

total = prompt_tokens + reply_tokens
print(f"Total tokens: {total}")
next_allowed = total < limit
print(f"Next request allowed: {next_allowed}")`,
      explain: "Debugging habit: read the <b>last line</b> of the traceback first (the error type and message), then the line number above it. Fix one thing, run again." },
    { id: "d1-git", kind: "local", title: "Your first commit", required: true,
      prompt: `<p>Save <code>day01.py</code> from the walkthrough in your <code>genai-course</code> folder, then:</p>${sh`
> git init
> git add .
> git commit -m "Day 1: setup and LLM usage report"
> git log --oneline
`}<p>Paste the output of the last command.</p>`,
      check: "^[0-9a-f]{7,40}\\s+(\\(HEAD.*\\)\\s+)?\\S+", success: "Your first commit exists. Your portfolio has started.",
      failHelp: "Expected something like <code>a1b2c3d (HEAD -> main) Day 1: …</code>. If you see \"Author identity unknown\", run the two <code>git config --global</code> commands from the Learn section.",
      hints: ["If Git says \"nothing to commit\", you forgot <code>git add .</code> or you're in the wrong folder (<code>pwd</code>)."] },
  ],
  quiz: [
    { id: "q1", q: "What does <code>print(type(\"412\"))</code> show?", o: ["&lt;class 'int'&gt;", "&lt;class 'str'&gt;", "&lt;class 'float'&gt;", "412"], a: 1, e: "Anything in quotes is a string, even if it looks like a number.", tag: "data types", see: "types" },
    { id: "q2", q: "After <code>a = 10</code>, <code>b = a</code>, <code>a = 20</code>, what is <code>b</code>?", o: ["20", "10", "None", "Error"], a: 1, e: "<code>b</code> still points to 10. Reassigning <code>a</code> moves only the <code>a</code> name tag.", tag: "variables", see: "variables" },
    { id: "q3", q: "What is <code>7 // 2</code>?", o: ["3.5", "3", "4", "1"], a: 1, e: "// is floor division: it drops the decimal part. 7 / 2 would be 3.5.", tag: "operators", see: "types" },
    { id: "q4", q: "What does <code>uv run day01.py</code> do?", o: ["Uploads the file to the cloud", "Runs the file with the project's Python environment (creating it if needed)", "Deletes the file", "Installs VS Code"], a: 1, e: "uv makes sure the project's Python and packages are ready, then runs your file.", tag: "tooling", see: "terminal" },
    { id: "q5", q: "Which line prints <code>Cost: 0.13</code> when <code>cost = 0.1251</code>?", o: ["print(\"Cost: {cost:.2f}\")", "print(f\"Cost: {cost:.2f}\")", "print(f\"Cost: {cost}\")", "print(\"Cost: \" + cost)"], a: 1, e: "You need the f prefix AND the :.2f format. The last option raises a TypeError (str + float).", tag: "f-strings", see: "fstrings" },
    { id: "q6", q: "Which is the value <code>None</code> best used for?", o: ["The number zero", "An empty string", "'No value yet / not found'", "False"], a: 2, e: "None means 'nothing here'. It isn't 0, \"\" or False, though all four count as false-y in an if.", tag: "data types", see: "types" },
    { id: "q7", q: "In PowerShell, which command shows the folder you're currently in?", o: ["ls", "cd ..", "pwd", "mkdir"], a: 2, e: "pwd = print working directory. ls lists the contents.", tag: "terminal", see: "terminal" },
    { id: "q8", q: "What does <code>git add .</code> do?", o: ["Creates a commit", "Stages all changed files for the next commit", "Uploads to GitHub", "Deletes untracked files"], a: 1, e: "add chooses what goes into the next snapshot; commit takes the snapshot.", tag: "git", see: "git" },
    { id: "q9", q: "<code>0.1 + 0.2 == 0.3</code> evaluates to…", o: ["True", "False", "Error", "0.3"], a: 1, e: "Floats are stored in binary and are approximate: 0.1 + 0.2 = 0.30000000000000004.", tag: "operators", see: "types" },
  ],
  interview: {
    q: "Explain what a variable is in Python. If I write <code>x = 5</code> and then <code>y = x</code> and then <code>x = 7</code>, what is <code>y</code>, and why?",
    rubric: ["Says a variable is a name/reference that points to a value (object) in memory", "Explains y = x makes y point to the SAME value, without copying", "Explains x = 7 rebinds x to a new value and y is unaffected → y is 5", "Mentions types belong to values, not names (dynamic typing)", "Gives a practical consequence (e.g. why this matters later with lists, which are mutable)"],
    answer: "In Python a variable is a <b>name that refers to an object</b> in memory, more like a name tag than a box. <code>x = 5</code> creates the int object 5 and binds <code>x</code> to it. <code>y = x</code> binds <code>y</code> to the <i>same</i> object, with no copy. <code>x = 7</code> <b>rebinds</b> <code>x</code> to a new object; <code>y</code> still refers to 5, so <code>y</code> is <b>5</b>. Types belong to objects, not names, which is why Python is dynamically typed. This matters later: with a <i>mutable</i> object like a list, <code>b = a</code> followed by <code>a.append(…)</code> changes what <code>b</code> sees too, a classic bug in data pipelines.",
    followup: "What would happen with lists: <code>a = [1]; b = a; a.append(2)</code>? What's in b?",
  },
};
