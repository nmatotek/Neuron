"""Run synapses/sleeper/sleeper_pull.py against the invented API in tests/fixtures/sleeper_api.json.
Usage: python run_sleeper_pull.py <username> <out.json>"""
import json, pathlib, sys, runpy
HERE = pathlib.Path(__file__).resolve().parent
API = json.loads((HERE / "sleeper_api.json").read_text())
user, out = sys.argv[1], sys.argv[2]
def fake_get(path):
    if path not in API:
        raise RuntimeError("fixture has no " + path)
    return API[path]
import importlib.util
spec = importlib.util.spec_from_file_location("sleeper_pull", HERE.parent.parent / "synapses" / "sleeper" / "sleeper_pull.py")
mod = importlib.util.module_from_spec(spec); spec.loader.exec_module(mod)
mod.get = fake_get
sys.argv = ["sleeper_pull.py", user, "--out", out]
mod.main()
