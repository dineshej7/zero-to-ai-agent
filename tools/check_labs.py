"""Content checker: for every browser lab, the reference SOLUTION must pass all its tests
and the STARTER must NOT pass all of them (otherwise the lab proves nothing).
Also checks quizzes are well-formed. Uses the same harness logic as site/js/pyworker.js.

Run:  python tools/check_labs.py
"""
import io
import json
import linecache
import subprocess
import sys
import traceback
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent


def run(user_code: str, test_code: str, stdin_text: str = "") -> dict:
    out = io.StringIO()
    ns = {"__name__": "__main__"}
    real_out, real_in = sys.stdout, sys.stdin
    sys.stdout, sys.stdin = out, io.StringIO(stdin_text or "")
    linecache.cache["main.py"] = (len(user_code), None, user_code.splitlines(True), "main.py")
    error = None
    try:
        exec(compile(user_code, "main.py", "exec"), ns)
    except BaseException as e:  # noqa: BLE001 (mirror the browser harness)
        error = "".join(traceback.format_exception(type(e), e, e.__traceback__))
    finally:
        sys.stdout, sys.stdin = real_out, real_in
    printed = out.getvalue()
    results = []
    if error is not None:
        return {"error": error, "printed": printed, "tests": [{"name": "crash", "ok": False, "msg": error.splitlines()[-1]}]}
    tns = dict(ns)
    tns["__printed__"] = printed
    tns["__code__"] = user_code

    def run_with_input(text):
        buf = io.StringIO()
        o, i = sys.stdout, sys.stdin
        sys.stdout, sys.stdin = buf, io.StringIO(text)
        try:
            exec(compile(user_code, "main.py", "exec"), {"__name__": "__main__"})
        finally:
            sys.stdout, sys.stdin = o, i
        return buf.getvalue()

    tns["run_with_input"] = run_with_input
    if test_code:
        exec(compile(test_code, "tests.py", "exec"), tns)
    for name, fn in list(tns.items()):
        if name.startswith("test_") and callable(fn):
            sys.stdout = io.StringIO()
            try:
                fn()
                results.append({"name": name, "ok": True, "msg": ""})
            except BaseException as e:  # noqa: BLE001
                results.append({"name": name, "ok": False, "msg": f"{type(e).__name__}: {e}"})
            finally:
                sys.stdout = real_out
    return {"error": None, "printed": printed, "tests": results}


def run_isolated(user_code: str, test_code: str, stdin_text: str = "", timeout: int = 10) -> dict:
    """Run one lab in a separate Python process so infinite loops can be stopped (like the browser does)."""
    payload = json.dumps({"code": user_code, "tests": test_code, "stdin": stdin_text})
    try:
        import tempfile
        with tempfile.TemporaryDirectory() as tmp:  # labs write files (csv/json): keep them out of the project
            p = subprocess.run([sys.executable, __file__, "--one"], input=payload, capture_output=True, text=True, encoding="utf-8", timeout=timeout, cwd=tmp)
        return json.loads(p.stdout.strip().splitlines()[-1])
    except subprocess.TimeoutExpired:
        return {"error": "timeout", "tests": [{"name": "timeout", "ok": False, "msg": f"stopped after {timeout}s"}]}


def main() -> int:
    raw = subprocess.run(["node", str(ROOT / "tools" / "dump_labs.mjs")], capture_output=True, text=True, encoding="utf-8", check=True).stdout
    days = json.loads(raw)
    problems = 0
    for d in days:
        for lab in d["labs"]:
            if lab.get("kind") == "local":
                continue
            sol = run_isolated(lab["solution"], lab["tests"], lab.get("stdin", ""))
            start = run_isolated(lab["starter"], lab["tests"], lab.get("stdin", ""), timeout=5)
            sol_ok = sol["tests"] and all(t["ok"] for t in sol["tests"])
            start_ok = start["tests"] and all(t["ok"] for t in start["tests"])
            flag = "OK " if sol_ok and not start_ok else "BAD"
            if flag == "BAD":
                problems += 1
            print(f"[{flag}] day {d['day']:>2} {lab['id']:<16} solution {sum(t['ok'] for t in sol['tests'])}/{len(sol['tests'])}  starter {sum(t['ok'] for t in start['tests'])}/{len(start['tests'])}")
            if not sol_ok:
                for t in sol["tests"]:
                    if not t["ok"]:
                        print("      solution fails:", t["name"], t["msg"][:200])
        for qset in [d["quiz"]] + ([d["weekly"]["questions"]] if d["weekly"] else []):
            ids = set()
            for q in qset:
                if not (0 <= q["a"] < len(q["o"])) or q["id"] in ids or not q.get("e"):
                    print(f"[BAD] day {d['day']} quiz question {q['id']} malformed")
                    problems += 1
                ids.add(q["id"])
        wt = d.get("walkthrough")
        if wt and not wt.get("noRun"):
            res = run_isolated(wt["code"], "", wt.get("stdin", ""))
            printed = res.get("printed", "")
            if res.get("error") or printed.strip() != wt["output"].strip():
                problems += 1
                print(f"[BAD] day {d['day']} walkthrough output differs.\n--- expected\n{wt['output']}\n--- actual\n{printed or res.get('error')}")
            else:
                print(f"[OK ] day {d['day']:>2} walkthrough output matches")
        if d["interview"] and len(d["interview"]["rubric"]) != 5:
            print(f"[warn] day {d['day']} interview rubric has {len(d['interview']['rubric'])} points (5 gives clean 2-point steps)")
    print(f"\n{problems} problem(s)")
    return 1 if problems else 0


if __name__ == "__main__":
    if "--one" in sys.argv:
        job = json.loads(sys.stdin.read())
        result = run(job["code"], job["tests"], job["stdin"])
        sys.stdout.write("\n" + json.dumps(result) + "\n")
        sys.exit(0)
    sys.exit(main())
