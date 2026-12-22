// pyworker.js: runs YOUR Python code inside the browser with Pyodide (CPython compiled to WebAssembly).
// It runs in a background worker so an infinite loop can't freeze the page (the page stops it after a timeout).
// Limits: no network access from Python, no pip packages beyond Pyodide's built-ins, no real files on your disk.
const PYODIDE_URL = "https://cdn.jsdelivr.net/pyodide/v314.0.8/full/";
let pyodide = null;

const HARNESS = String.raw`
import sys, io, json, traceback

def _z2a_run(user_code, test_code, stdin_text):
    out = io.StringIO()
    ns = {"__name__": "__main__"}
    real_out, real_in = sys.stdout, sys.stdin
    sys.stdout, sys.stdin = out, io.StringIO(stdin_text or "")
    error = None
    import linecache
    linecache.cache["main.py"] = (len(user_code), None, user_code.splitlines(True), "main.py")  # lets tracebacks show your line
    try:
        exec(compile(user_code, "main.py", "exec"), ns)
    except BaseException as e:
        tb = traceback.format_exception(type(e), e, e.__traceback__)
        tb = [line for line in tb if '"<exec>"' not in line and "_z2a_run" not in line]
        error = "".join(tb)
    finally:
        sys.stdout, sys.stdin = real_out, real_in
    printed = out.getvalue()
    results = []
    if test_code:
        if error is not None:
            results.append({"name": "your code ran without crashing", "ok": False, "msg": "Fix the error above first."})
        else:
            tns = dict(ns)
            tns["__printed__"] = printed
            tns["__code__"] = user_code
            def run_with_input(text):
                buf = io.StringIO(); o, i = sys.stdout, sys.stdin
                sys.stdout, sys.stdin = buf, io.StringIO(text)
                try:
                    exec(compile(user_code, "main.py", "exec"), {"__name__": "__main__"})
                finally:
                    sys.stdout, sys.stdin = o, i
                return buf.getvalue()
            tns["run_with_input"] = run_with_input
            try:
                exec(compile(test_code, "tests.py", "exec"), tns)
            except BaseException as e:
                results.append({"name": "test setup", "ok": False, "msg": f"{type(e).__name__}: {e}"})
            for name, fn in list(tns.items()):
                if name.startswith("test_") and callable(fn):
                    sys.stdout = io.StringIO()
                    try:
                        fn()
                        results.append({"name": name, "ok": True, "msg": ""})
                    except AssertionError as e:
                        results.append({"name": name, "ok": False, "msg": str(e) or "assertion failed"})
                    except BaseException as e:
                        results.append({"name": name, "ok": False, "msg": f"{type(e).__name__}: {e}"})
                    finally:
                        sys.stdout = real_out
    return json.dumps({"stdout": printed, "error": error, "tests": results})
`;

async function ensure() {
  if (pyodide) return;
  postMessage({ type: "status", msg: "Loading Python (first time needs internet, then it's cached)…" });
  const { loadPyodide } = await import(PYODIDE_URL + "pyodide.mjs");
  pyodide = await loadPyodide({ indexURL: PYODIDE_URL });
  pyodide.runPython(HARNESS);
  postMessage({ type: "status", msg: `Python ${pyodide.version} ready` });
}

self.onmessage = async (e) => {
  const { id, kind, code, tests, stdin } = e.data;
  try {
    await ensure();
    if (kind === "warmup") { postMessage({ id, type: "ready", version: pyodide.runPython("import sys; sys.version.split()[0]") }); return; }
    const run = pyodide.globals.get("_z2a_run");
    const json = run(code, tests || "", stdin || "");
    run.destroy?.();
    postMessage({ id, type: "result", ...JSON.parse(json) });
  } catch (err) {
    postMessage({ id, type: "fatal", msg: String(err?.message || err) });
  }
};
