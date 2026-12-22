// projects.js: portfolio projects. Project 1 has its full spec now; the others unlock on their day.
import { sh, py } from "../js/ui.js";

export const PROJECTS = [
  {
    id: "p1", day: 9, short: "P1 · DataCheck CLI", title: "Project 1: DataCheck, a data-quality command-line tool",
    milestones: [
      { id: "p1-m1", label: "M1: repo created with uv, README stub, .gitignore, first commit pushed to GitHub" },
      { id: "p1-m2", label: "M2: loader reads CSV and JSON into a list of dicts (with tests)" },
      { id: "p1-m3", label: "M3: checks: missing values, duplicates, invalid emails, out-of-range numbers (with tests)" },
      { id: "p1-m4", label: "M4: API enrichment: fetch reference data from a public API, with timeout + error handling" },
      { id: "p1-m5", label: "M5: report written as JSON + a readable summary; logging to file" },
      { id: "p1-m6", label: "M6: CLI with argparse: `uv run datacheck data/customers.csv --report out.json`" },
      { id: "p1-m7", label: "M7: README (problem, usage, design decisions, limitations) + ≥ 10 passing tests + clean ruff" },
    ],
    html: `
<h3>1. Business problem</h3>
<p>Teams receive customer and product files from many sources. Before anyone uses the data (for analytics, or later as input to an AI system), someone has to check it: missing values, duplicates, invalid emails, impossible numbers. Today that's done by hand in Excel. <b>DataCheck</b> automates it and produces a report. This is your data-governance background turned into code, and the same checks protect a RAG system from garbage documents later.</p>
<h3>2. Functional requirements</h3>
<ol>
<li>Read <code>.csv</code> and <code>.json</code> files into a common format (a list of dicts).</li>
<li>Run configurable checks: required fields present, duplicate IDs, email format, numeric ranges.</li>
<li>Enrich records using a public API (for example, validate country codes against a public countries API) with a timeout, retries and graceful failure.</li>
<li>Write a JSON report (counts per check plus the failing row numbers) and print a human summary.</li>
<li>Log everything to <code>datacheck.log</code>; never crash on one bad row.</li>
<li>Command-line interface with <code>--help</code>.</li>
</ol>
<h3>3. Architecture</h3>
<div class="diagram"><svg viewBox="0 0 760 150" role="img" aria-label="Files and API flow into loader, checks, report">
<g font-size="13" fill="currentColor">
<rect x="10" y="20" width="120" height="44" rx="8" fill="none" stroke="currentColor" opacity=".6"/><text x="70" y="47" text-anchor="middle">CSV / JSON</text>
<rect x="10" y="86" width="120" height="44" rx="8" fill="none" stroke="currentColor" opacity=".6"/><text x="70" y="113" text-anchor="middle">Public API</text>
<rect x="190" y="20" width="130" height="44" rx="8" fill="#4f46e5" fill-opacity=".15" stroke="#4f46e5"/><text x="255" y="47" text-anchor="middle">loader.py</text>
<rect x="190" y="86" width="130" height="44" rx="8" fill="#4f46e5" fill-opacity=".15" stroke="#4f46e5"/><text x="255" y="113" text-anchor="middle">enrich.py</text>
<rect x="380" y="52" width="130" height="44" rx="8" fill="#4f46e5" fill-opacity=".15" stroke="#4f46e5"/><text x="445" y="79" text-anchor="middle">checks.py</text>
<rect x="570" y="52" width="170" height="44" rx="8" fill="none" stroke="currentColor" opacity=".6"/><text x="655" y="79" text-anchor="middle">report.json + log</text>
<path d="M130 42H190M130 108H190M320 42L380 70M320 108L380 80M510 74H570" stroke="currentColor" opacity=".5" fill="none"/>
<text x="255" y="146" text-anchor="middle" font-size="11" opacity=".7">cli.py wires it together</text></g></svg></div>
<h3>4. Folder structure</h3>
${sh`
datacheck/
├── pyproject.toml          # created by: uv init
├── README.md
├── .gitignore
├── src/datacheck/
│   ├── __init__.py
│   ├── loader.py           # read_csv(), read_json() -> list[dict]
│   ├── checks.py           # missing(), duplicates(), invalid_emails(), out_of_range()
│   ├── enrich.py           # fetch_countries() with timeout + retries
│   ├── report.py           # build_report(), write_report()
│   └── cli.py              # argparse entry point
├── data/customers.csv      # synthetic sample data (you create it)
└── tests/
    ├── test_loader.py
    ├── test_checks.py
    └── test_report.py
`}
<h3>5. Dataset</h3><p>Synthetic data you generate yourself (Day 6 shows how): about 200 customers with deliberately injected problems (5% missing emails, 3 duplicate IDs, some ages of -1 or 250). <b>Never use real customer data.</b></p>
<h3>6. Guided start (scaffold only)</h3>
${py`
# src/datacheck/checks.py: starter signatures. You implement the bodies.
def missing(rows: list[dict], required: list[str]) -> dict[str, list[int]]:
    """Return {field: [row_numbers_missing_it]}."""
    ...

def duplicates(rows: list[dict], key: str) -> list[str]:
    """Return the key values that appear more than once."""
    ...
`}
<h3>7. Acceptance criteria</h3>
<ul><li><code>uv run pytest</code> → at least 10 tests, all passing</li><li><code>uv run ruff check</code> → no errors</li><li>Running on the sample file produces a correct report (your tests prove the counts)</li><li>Turning off Wi-Fi doesn't crash the app: enrichment fails gracefully and the log says why</li><li>README explains the decisions you made and the known limitations</li></ul>
<h3>8. Failure scenarios to handle</h3><ul><li>File not found / wrong extension</li><li>Empty file</li><li>CSV with an extra column or a different header case</li><li>API timeout, HTTP 429, invalid JSON from the API</li></ul>
<h3>9. Interview questions you'll be able to answer</h3><ul><li>Walk me through your architecture. Why split loader, checks and report?</li><li>How did you test code that calls an external API?</li><li>What happens when the API is down?</li></ul>
<h3>10. Resume bullet</h3><p class="muted">🔒 Unlocks after M7 is done, and is written from <i>your</i> real numbers (tests, checks, rows processed). Never invented.</p>`
  },
  { id: "p2", day: 17, short: "P2 · PolicyExtract", title: "Project 2: PolicyExtract, structured output from policy text", summary: "Turn policy/contract text into validated JSON (owner, data categories, retention, PII flags) with an LLM + Pydantic, measured with an eval set and a cost report." },
  { id: "p3", day: 25, short: "P3 · Governed Doc Q&A", title: "Project 3: Governed Doc Q&A (RAG)", summary: "RAG over public regulations with citations, hybrid search, reranking and document-level access control; later served with FastAPI + Docker and deployed." },
  { id: "p4", day: 31, short: "P4 · Data Request Agent", title: "Project 4: Data Request Agent (LangGraph + MCP)", summary: "An agent that handles data-access requests with tools, routing, checkpoints, human approval and step limits." },
  { id: "cap", day: 39, short: "🏆 Capstone", title: "Capstone: Governance Knowledge Assistant", summary: "Multi-agent assistant over MCP tools with guardrails, evals in CI, tracing, a latency/cost dashboard, web UI + API, deployed." },
];
