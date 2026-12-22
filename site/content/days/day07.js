import { py, out, trace } from "../../js/ui.js";

export default {
  day: 7,
  title: "Object-oriented Python: classes to dataclasses",
  prerequisites: [{ label: "Day 5: functions & scope", day: 5 }, { label: "Day 6: exceptions", day: 6 }],
  objectives: [
    "Explain class vs object, and what <code>self</code> really is",
    "Write <code>__init__</code>, methods and <code>__repr__</code>, and keep state inside objects safely",
    "Use <b>inheritance</b> (is-a) and <b>composition</b> (has-a), and know which to prefer",
    "Add <b>type hints</b> and turn data-holding classes into <b>dataclasses</b>",
    "Pass Weekly Test 1 (Days 1–7)",
  ],
  why: {
    story: `<b>Look at how every modern LLM SDK is used:</b>
${py`
from google import genai
client = genai.Client()                                  # an OBJECT holding your key, settings, connection
response = client.models.generate_content(model="gemini-flash", contents="Hi")   # a METHOD call
print(response.text)                                    # an ATTRIBUTE of the response object
`}
      Pydantic models (Day 15), LangGraph state (Day 28) and FastAPI request bodies (Day 34) are <b>classes</b> too. Today you learn to read them, and to design your own: a <code>Conversation</code> that owns its messages, a <code>BudgetTracker</code> that refuses to overspend, and an <code>LLMClient</code> that can swap providers.`,
    uses: ["SDK clients and response objects", "Pydantic/dataclass models for documents, chunks and tool arguments", "Provider abstraction: one interface, many LLM backends (Day 16)", "Agent state objects that carry context between steps"],
    interview: ["\"Inheritance vs composition\" is standard for mid/senior roles (Mastercard reported LLD/OOP rounds)", "Low-level design questions: \"Design the classes for a document-ingestion pipeline\"", "Reading SDK source code confidently requires OOP"],
  },
  path: { past: ["Functions", "Files & errors"], now: "OOP & dataclasses", next: ["Generators & HTTP", "Testing", "…", "Pydantic", "LangGraph state"] },
  watch: [
    { kind: "YouTube (free)", primary: true, title: "Python OOP Tutorial 1: Classes and Instances", by: "Corey Schafer", url: "https://www.youtube.com/watch?v=ZDa-Z5JzLYM", minutes: 15,
      objectives: ["What is <code>self</code>, and why must it be the first parameter?", "What does <code>__init__</code> do, and when does it run?", "Class vs instance: which one holds the data?"] },
    { kind: "YouTube (free)", primary: true, title: "Python OOP Tutorial 4: Inheritance - Creating Subclasses", by: "Corey Schafer", url: "https://www.youtube.com/watch?v=RSl87lqOXDE", minutes: 20,
      objectives: ["What does <code>super().__init__()</code> do?", "How does a subclass override a method?", "What does <code>isinstance()</code> tell you?"] },
    { kind: "Udemy", primary: false, title: "The Complete Python Bootcamp From Zero to Hero in Python", by: "Jose Portilla", url: "https://www.udemy.com/course/complete-python-bootcamp/",
      part: "Section <b>Object Oriented Programming</b> (attributes & class keyword, methods, inheritance & polymorphism, special methods)." },
  ],
  learn: [
    { id: "class", title: "1. Class = blueprint, object = a thing built from it", html: `
${py`
class Conversation:
    def __init__(self, user_id, model="gemini-flash"):
        self.user_id = user_id          # instance attributes: each object gets its own
        self.model = model
        self.messages = []

    def add(self, role, text):          # a method: a function that belongs to the class
        self.messages.append({"role": role, "content": text})

    def last(self):
        return self.messages[-1]["content"] if self.messages else None

a = Conversation("u1")
b = Conversation("u2", model="llama3.2")
a.add("user", "hi")
print(len(a.messages), len(b.messages), b.model)   # 1 0 llama3.2
`}
${trace(["Line", "What Python does"], [
  ["<code>Conversation(\"u1\")</code>", "Creates an empty object, then calls <code>__init__(that_object, \"u1\")</code>"],
  ["inside __init__", "<code>self</code> IS that new object; <code>self.messages = []</code> gives it its own list"],
  ["<code>a.add(\"user\", \"hi\")</code>", "Python turns it into <code>Conversation.add(a, \"user\", \"hi\")</code>, so <code>self</code> is <code>a</code>"],
])}
<p><b><code>self</code> isn't magic</b>: it's simply the object the method was called on. That's why every method takes it as the first parameter.</p>` },
    { id: "dunder", title: "2. Special methods: __repr__, __len__ & friends", html: `
${py`
class Conversation:
    ...
    def __repr__(self):
        return f"Conversation(user={self.user_id!r}, messages={len(self.messages)})"
    def __len__(self):
        return len(self.messages)

print(a)        # Conversation(user='u1', messages=1)   instead of <__main__.Conversation object at 0x…>
print(len(a))   # 1
`}
<p>Methods with double underscores ("dunder" methods) plug your class into Python's built-in behaviour: <code>__repr__</code> (debug display), <code>__len__</code>, <code>__eq__</code> (==), <code>__iter__</code> (for-loops). A good <code>__repr__</code> makes logs and debugging much easier.</p>` },
    { id: "inherit", title: "3. Inheritance: \"is-a\"", html: `
${py`
class LLMProvider:
    name = "base"
    def generate(self, prompt: str) -> str:
        raise NotImplementedError("subclasses must implement generate()")

class FakeProvider(LLMProvider):          # FakeProvider IS-A LLMProvider
    name = "fake"
    def generate(self, prompt: str) -> str:
        return f"[fake reply to: {prompt[:20]}]"

class EchoProvider(LLMProvider):
    name = "echo"
    def generate(self, prompt: str) -> str:
        return prompt.upper()

for p in [FakeProvider(), EchoProvider()]:
    print(p.name, "->", p.generate("hello"))   # polymorphism: same call, different behaviour
`}
<p>A subclass inherits everything from its parent and can <b>override</b> methods. <code>super().__init__(...)</code> calls the parent's version when you extend <code>__init__</code>. Here the base class defines a <b>contract</b> ("every provider has <code>generate</code>"). Day 16's real Gemini/Ollama providers follow exactly this shape, and <code>FakeProvider</code> lets you test without API calls or cost.</p>` },
    { id: "compose", title: "4. Composition: \"has-a\" (usually the better choice)", html: `
${py`
class ChatService:
    def __init__(self, provider: LLMProvider, max_messages: int = 20):
        self.provider = provider            # ChatService HAS-A provider
        self.max_messages = max_messages

    def reply(self, convo: Conversation, text: str) -> str:
        convo.add("user", text)
        answer = self.provider.generate(text)
        convo.add("assistant", answer)
        return answer

service = ChatService(FakeProvider())      # swap in EchoProvider() without changing ChatService
`}
${trace(["", "Inheritance", "Composition"], [["Relationship", "is-a", "has-a"], ["Coupling", "tight: changes to the parent ripple down", "loose: just swap the part"], ["Testing", "harder", "easy: inject a fake"], ["Rule of thumb", "for true type hierarchies", "<b>default choice</b> for combining behaviour"]])}
<p>"Favour composition over inheritance" is a classic design principle, and a great sentence to use in interviews <i>with</i> an example like this one.</p>` },
    { id: "dataclass", title: "5. Type hints + dataclasses: data classes without boilerplate", html: `
${py`
from dataclasses import dataclass, field

@dataclass
class Chunk:
    doc_id: str
    text: str
    score: float = 0.0
    metadata: dict = field(default_factory=dict)   # a NEW dict for every Chunk (remember Day 5's trap!)

    def preview(self, n: int = 30) -> str:
        return self.text[:n] + ("…" if len(self.text) > n else "")

c = Chunk("policy.pdf#3", "Refunds are processed within 7 working days.", 0.82)
print(c)            # Chunk(doc_id='policy.pdf#3', text='Refunds are…', score=0.82, metadata={})
print(c.preview())  # Refunds are processed within 7…
`}
<p><code>@dataclass</code> reads the type-hinted fields and <b>writes <code>__init__</code>, <code>__repr__</code> and <code>__eq__</code> for you</b>. Use it for classes that mainly hold data. Options: <code>@dataclass(frozen=True)</code> makes instances immutable (and hashable).</p>
<div class="callout small"><b>Type hints are documentation, not enforcement:</b> <code>Chunk("x", "y", score="high")</code> still works at runtime. <b>Pydantic</b> (Day 15) looks almost identical but <i>validates</i> the types, which is why it's used for LLM outputs and APIs.</div>` },
    { id: "class-attr", title: "6. Class attributes vs instance attributes (a classic bug)", html: `
${py`
class BadSession:
    history = []                 # CLASS attribute: ONE list shared by every instance
    def add(self, m): self.history.append(m)

s1, s2 = BadSession(), BadSession()
s1.add("secret")
print(s2.history)                # ['secret']  <- leaked between sessions!
`}
<p>Anything assigned in the class body is shared. Put per-object data in <code>__init__</code> with <code>self.</code> (or use a dataclass with <code>default_factory</code>). It's the same root cause as the mutable default argument, just in OOP form.</p>` },
  ],
  walkthrough: {
    intro: `<p>Composition + dataclasses: a chat service with a swappable provider and a budget guard. Save as <code>day07_chat.py</code>.</p>`,
    code: `from dataclasses import dataclass, field

@dataclass
class Message:
    role: str
    content: str

@dataclass
class Conversation:
    user_id: str
    messages: list[Message] = field(default_factory=list)

    def add(self, role: str, content: str) -> None:
        self.messages.append(Message(role, content))

class FakeProvider:
    cost_per_call = 0.002
    def generate(self, prompt: str) -> str:
        return f"Answer about '{prompt}'"

class ChatService:
    def __init__(self, provider, budget_usd: float):
        self.provider = provider
        self.budget_usd = budget_usd
        self.spent = 0.0

    def reply(self, convo: Conversation, text: str) -> str:
        if self.spent + self.provider.cost_per_call > self.budget_usd:
            raise RuntimeError("budget exceeded")
        convo.add("user", text)
        answer = self.provider.generate(text)
        self.spent += self.provider.cost_per_call
        convo.add("assistant", answer)
        return answer

service = ChatService(FakeProvider(), budget_usd=0.005)
convo = Conversation("u1")
print(service.reply(convo, "refunds"))
print(service.reply(convo, "passwords"))
try:
    service.reply(convo, "shipping")
except RuntimeError as e:
    print("blocked:", e)
print(len(convo.messages), round(service.spent, 3), convo.messages[0])`,
    lines: [
      ["3–6", "A tiny dataclass: <code>__init__</code> and <code>__repr__</code> are generated", "<code>Message(role='user', content='refunds')</code>"],
      ["8–14", "Each conversation gets its own list (<code>default_factory</code>)", "no shared-state bug"],
      ["16–19", "A fake provider: no API, no cost, perfect for tests", "<code>cost_per_call = 0.002</code>"],
      ["21–25", "ChatService <b>has-a</b> provider (composition) and tracks spend", "<code>spent = 0.0</code>"],
      ["27–29", "Guard <b>before</b> calling: fail fast if this call would exceed the budget", "3rd call: 0.004 + 0.002 &gt; 0.005 → error"],
      ["43", "The first two calls cost 0.004; 4 messages stored", ""],
    ],
    output: `Answer about 'refunds'
Answer about 'passwords'
blocked: budget exceeded
4 0.004 Message(role='user', content='refunds')`,
  },
  mistakes: [
    ["Forgetting <code>self</code> in a method definition", "<code>TypeError: add() takes 2 positional arguments but 3 were given</code>", "First parameter is always <code>self</code>"],
    ["Using <code>messages</code> instead of <code>self.messages</code> inside a method", "<code>NameError</code>, or you silently use a global", "Access object data through <code>self.</code>"],
    ["Mutable class attribute (<code>history = []</code> in the class body)", "All instances share it (data leaks)", "Create it in <code>__init__</code> / <code>field(default_factory=list)</code>"],
    ["Deep inheritance chains for code reuse", "Fragile, hard-to-follow code", "Prefer composition + small interfaces"],
    ["<code>field: list = []</code> in a dataclass", "<code>ValueError: mutable default</code> (dataclasses protect you!)", "<code>field(default_factory=list)</code>"],
  ],
  realWorld: `<b>Real-world link:</b> the pattern <code>ChatService(provider=FakeProvider())</code> is how professional teams test LLM features in CI without paying for API calls. It's also how you'll switch between Gemini (free tier) and a local Ollama model on Day 16 by changing one line.`,
  labs: [
    { id: "d7-doc", kind: "guided", title: "A Document dataclass",
      prompt: `<p>Create a dataclass <code>Document</code> with fields <code>id: str</code>, <code>text: str</code>, <code>source: str = "unknown"</code> and <code>tags: list[str]</code> (default: a new empty list each time). Add methods:</p>
      <ul><li><code>word_count()</code> → number of whitespace-separated words</li><li><code>has_tag(tag)</code> → True if the tag is present, <b>case-insensitive</b></li></ul>`,
      starter: `from dataclasses import dataclass, field

@dataclass
class Document:
    id: str
    # add the other fields

    def word_count(self) -> int:
        pass

    def has_tag(self, tag: str) -> bool:
        pass

d = Document("d1", "Refunds take seven days", tags=["Finance", "policy"])
print(d.word_count(), d.has_tag("finance"))
`,
      tests: `
def test_fields_and_defaults():
    d = Document("x", "a b")
    assert d.source == "unknown" and d.tags == []

def test_independent_tags():
    a, b = Document("a", "t"), Document("b", "t")
    a.tags.append("x")
    assert b.tags == [], "Each Document needs its own tags list (default_factory)"

def test_methods():
    d = Document("d1", "Refunds take seven days", tags=["Finance", "policy"])
    assert d.word_count() == 4
    assert d.has_tag("finance") and d.has_tag("POLICY") and not d.has_tag("hr")

def test_repr_generated():
    assert "Document(id='d1'" in repr(Document("d1", "t"))
`,
      hints: ["Fields: <code>text: str</code>, <code>source: str = \"unknown\"</code>, <code>tags: list[str] = field(default_factory=list)</code>", "<code>return len(self.text.split())</code>", "<code>return tag.lower() in [t.lower() for t in self.tags]</code>"],
      solution: `from dataclasses import dataclass, field

@dataclass
class Document:
    id: str
    text: str
    source: str = "unknown"
    tags: list[str] = field(default_factory=list)

    def word_count(self) -> int:
        return len(self.text.split())

    def has_tag(self, tag: str) -> bool:
        return tag.lower() in {t.lower() for t in self.tags}

d = Document("d1", "Refunds take seven days", tags=["Finance", "policy"])
print(d.word_count(), d.has_tag("finance"))` },
    { id: "d7-budget", kind: "independent", title: "BudgetTracker: never overspend on API calls",
      prompt: `<p>Write a class <code>BudgetTracker(limit_usd)</code> with:</p>
      <ul><li><code>spend(amount, note="")</code>: raise <code>ValueError</code> if <code>amount &lt;= 0</code>; raise <code>RuntimeError</code> if it would push the total over the limit (and in that case <b>don't</b> record it); otherwise record <code>(amount, note)</code> in <code>self.history</code></li>
      <li><code>spent()</code> → total spent; <code>remaining()</code> → limit − spent (round both to 6 decimals)</li>
      <li><code>__repr__</code> → <code>BudgetTracker(spent=0.3/1.0)</code></li></ul>`,
      starter: `class BudgetTracker:
    pass

b = BudgetTracker(1.0)
b.spend(0.3, "embeddings")
print(b, b.remaining())
`,
      tests: `
def test_basic():
    b = BudgetTracker(1.0)
    b.spend(0.3, "embeddings"); b.spend(0.2)
    assert b.spent() == 0.5 and b.remaining() == 0.5
    assert b.history == [(0.3, "embeddings"), (0.2, "")]

def test_over_limit():
    b = BudgetTracker(1.0); b.spend(0.9)
    try:
        b.spend(0.2)
    except RuntimeError:
        pass
    else:
        raise AssertionError("Should raise RuntimeError when over the limit")
    assert b.spent() == 0.9, "A rejected spend must not be recorded"

def test_invalid_amount():
    b = BudgetTracker(1.0)
    for bad in (0, -1):
        try:
            b.spend(bad)
        except ValueError:
            continue
        raise AssertionError(f"spend({bad}) should raise ValueError")

def test_independent_instances():
    a, c = BudgetTracker(1), BudgetTracker(1)
    a.spend(0.5)
    assert c.history == [], "history must be per-instance (set it in __init__)"

def test_repr():
    b = BudgetTracker(1.0); b.spend(0.3)
    assert repr(b) == "BudgetTracker(spent=0.3/1.0)", repr(b)
`,
      hints: ["In <code>__init__</code>: <code>self.limit = limit_usd</code> and <code>self.history = []</code>.", "<code>spent()</code> can be <code>round(sum(a for a, _ in self.history), 6)</code>.", "Check in order: invalid amount → would exceed → record."],
      solution: `class BudgetTracker:
    def __init__(self, limit_usd: float):
        self.limit = limit_usd
        self.history: list[tuple[float, str]] = []

    def spent(self) -> float:
        return round(sum(amount for amount, _ in self.history), 6)

    def remaining(self) -> float:
        return round(self.limit - self.spent(), 6)

    def spend(self, amount: float, note: str = "") -> None:
        if amount <= 0:
            raise ValueError(f"amount must be positive, got {amount}")
        if self.spent() + amount > self.limit:
            raise RuntimeError(f"budget exceeded: {self.spent()} + {amount} > {self.limit}")
        self.history.append((amount, note))

    def __repr__(self) -> str:
        return f"BudgetTracker(spent={self.spent()}/{self.limit})"

b = BudgetTracker(1.0)
b.spend(0.3, "embeddings")
print(b, b.remaining())` },
    { id: "d7-debug", kind: "debug", title: "Sessions that share secrets",
      prompt: `<p>Two users' sessions must be independent. This class has 3 bugs: a shared class attribute, a missing <code>self</code>, and a method without <code>self</code>. Expected:</p>${out`alice 1
bob 0`}`,
      starter: `class Session:
    messages = []

    def __init__(self, user):
        self.user = user

    def add(self, text):
        messages.append(text)

    def count():
        return len(self.messages)

a = Session("alice")
b = Session("bob")
a.add("my password is hunter2")
print(a.user, a.count())
print(b.user, b.count())
`,
      tests: `
def test_independent():
    x, y = Session("x"), Session("y")
    x.add("hi")
    assert x.count() == 1 and y.count() == 0

def test_output():
    assert __printed__.strip().splitlines() == ["alice 1", "bob 0"], __printed__
`,
      hints: ["Move <code>messages</code> into <code>__init__</code> as <code>self.messages = []</code>.", "Inside <code>add</code>, use <code>self.messages</code>.", "<code>count</code> needs <code>self</code> as its parameter."],
      solution: `class Session:
    def __init__(self, user):
        self.user = user
        self.messages = []

    def add(self, text):
        self.messages.append(text)

    def count(self):
        return len(self.messages)

a = Session("alice")
b = Session("bob")
a.add("my password is hunter2")
print(a.user, a.count())
print(b.user, b.count())` },
  ],
  quiz: [
    { id: "q1", q: "In <code>a.add(\"hi\")</code>, what is <code>self</code> inside <code>add</code>?", o: ["the class", "the object a", "\"hi\"", "None"], a: 1, e: "Python calls Class.add(a, \"hi\").", tag: "classes", see: "class" },
    { id: "q2", q: "When does <code>__init__</code> run?", o: ["When the class is defined", "Each time an object is created", "When the program ends", "Only once"], a: 1, e: "It initialises each new instance.", tag: "classes", see: "class" },
    { id: "q3", q: "An attribute defined in the class body (outside methods) is…", o: ["per instance", "shared by all instances", "private", "deleted after init"], a: 1, e: "Class attributes are shared, which is risky for mutable values.", tag: "class attributes", see: "class-attr" },
    { id: "q4", q: "\"ChatService has a provider\" describes…", o: ["inheritance", "composition", "polymorphism", "a decorator"], a: 1, e: "has-a = composition.", tag: "design", see: "compose" },
    { id: "q5", q: "What does <code>@dataclass</code> generate?", o: ["Only __repr__", "__init__, __repr__, __eq__ (from the fields)", "Database tables", "Type validation"], a: 1, e: "It writes boilerplate methods; it does NOT validate types (Pydantic does).", tag: "dataclasses", see: "dataclass" },
    { id: "q6", q: "How do you give each dataclass instance its own list?", o: ["tags: list = []", "tags: list = field(default_factory=list)", "tags = list", "tags: list = None and hope"], a: 1, e: "default_factory creates a new object for each instance.", tag: "dataclasses", see: "dataclass" },
    { id: "q7", q: "A subclass method with the same name as the parent's…", o: ["causes an error", "overrides it", "is ignored", "renames the parent"], a: 1, e: "Overriding enables polymorphism.", tag: "inheritance", see: "inherit" },
    { id: "q8", q: "Main testing benefit of composition here?", o: ["Faster code", "You can inject a fake provider (no API calls, no cost)", "Fewer files", "No need for tests"], a: 1, e: "Dependency injection makes tests cheap and deterministic.", tag: "design", see: "compose" },
  ],
  interview: {
    q: "Design the classes for a small LLM chat backend that must support two providers (a cloud API and a local model), track cost per user, and be unit-testable. What classes, what relationships, and why?",
    rubric: ["A provider interface/base (generate) with concrete providers (e.g. Gemini, Ollama), plus a Fake for tests", "Composition: a ChatService has-a provider (injected), not a subclass of it", "A Conversation/Message data model (dataclass/Pydantic) holding per-user state", "Cost/budget tracking as its own responsibility (e.g. BudgetTracker/UsageLogger)", "Explains testability and swapping providers without changing service code (single responsibility / dependency injection)"],
    answer: "I'd define a small <b>provider interface</b>, <code>LLMProvider.generate(messages) -&gt; Reply</code>, with concrete <code>GeminiProvider</code> and <code>OllamaProvider</code>, plus a <code>FakeProvider</code> for tests. Data lives in <b>dataclasses</b> (or Pydantic models): <code>Message(role, content)</code> and <code>Conversation(user_id, messages)</code>. The <code>ChatService</code> <b>has-a</b> provider and a <code>UsageTracker</code> (composition, injected in the constructor). It appends the user message, calls the provider, records tokens and cost per user, and enforces a budget. Each class has a single responsibility, providers can be swapped by configuration, and in unit tests I inject the fake provider, so the tests are fast, free and deterministic. Inheritance is limited to the provider hierarchy, where it's a genuine is-a relationship.",
    followup: "How would you add automatic fallback to the local model when the cloud API returns rate-limit errors?",
  },
  weekly: {
    id: "w1", title: "Weekly Test 1 (Days 1–7)", pass: 70,
    intro: "12 mixed questions on everything so far. Take it closed-book, then review every explanation. Wrong answers feed your weak-topics list on the dashboard.",
    questions: [
      { id: "w1", q: "What prints?", code: "x = [1, 2]\ny = x\ny.append(3)\nprint(len(x))", o: ["2", "3", "Error", "1"], a: 1, e: "x and y point to the same list.", tag: "lists" },
      { id: "w2", q: "<code>\"  Hello \".strip().lower()[1:3]</code> is…", o: ["\"he\"", "\"el\"", "\"ll\"", "\"hel\""], a: 1, e: "\"hello\"[1:3] → \"el\".", tag: "strings" },
      { id: "w3", q: "Which safely reads an optional key?", o: ["d[\"k\"]", "d.get(\"k\")", "d.k", "d(\"k\")"], a: 1, e: ".get returns None instead of raising a KeyError.", tag: "dicts" },
      { id: "w4", q: "<code>{n % 3 for n in range(6)}</code> is…", o: ["{0, 1, 2}", "{0, 1, 2, 3, 4, 5}", "[0, 1, 2, 0, 1, 2]", "{3}"], a: 0, e: "A set comprehension: the remainders 0, 1, 2, de-duplicated.", tag: "comprehensions" },
      { id: "w5", q: "What does this function return?", code: "def f():\n    print(5)", o: ["5", "None", "\"5\"", "Error"], a: 1, e: "Printing isn't returning.", tag: "functions" },
      { id: "w6", q: "Best fix for <code>def add(x, items=[])</code>?", o: ["items=()", "items=None, then create the list inside", "global items", "Nothing is wrong"], a: 1, e: "Avoid shared mutable defaults.", tag: "functions" },
      { id: "w7", q: "<code>json.dumps({\"a\": None})</code> gives…", o: ["'{\"a\": None}'", "'{\"a\": null}'", "{\"a\": null}", "Error"], a: 1, e: "None → null, and the result is a string.", tag: "json" },
      { id: "w8", q: "Which except is best when parsing LLM JSON?", o: ["except:", "except Exception:", "except json.JSONDecodeError:", "except KeyboardInterrupt:"], a: 2, e: "Catch the specific, expected error.", tag: "exceptions" },
      { id: "w9", q: "A while loop's retry guard should include…", o: ["a print", "a maximum number of attempts", "time.sleep only", "nothing"], a: 1, e: "No max → a potential infinite loop and runaway cost.", tag: "loops" },
      { id: "w10", q: "<code>uv.lock</code> exists to…", o: ["store secrets", "pin exact dependency versions for reproducible installs", "speed up Python", "list Git commits"], a: 1, e: "Reproducibility.", tag: "tooling" },
      { id: "w11", q: "Composition means…", o: ["a class inherits from two parents", "an object holds other objects it delegates to", "a function calls itself", "a long list"], a: 1, e: "has-a.", tag: "oop" },
      { id: "w12", q: "In a dataclass, <code>tags: list = field(default_factory=list)</code> prevents…", o: ["type errors", "sharing one list across instances", "slow code", "JSON errors"], a: 1, e: "Each instance gets a fresh list.", tag: "oop" },
    ],
  },
};
