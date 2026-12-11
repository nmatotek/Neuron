#!/usr/bin/env python3
"""Turn the owner's live Neuron into a public build: every feature, none of their data.

Usage:
  python tools/sanitize_neuron.py <live_index.html> <live_neuron_ext.js> <out_dir> --rules <private_rules.json>

This public script holds no personal text. The owner-specific find/replace pairs and the
blocklist live in a PRIVATE rules file that is never committed (it's kept in the owner's
private Neuron storage). Format:
  {"replace": [["index"|"ext", "find", "replace"], ...], "block": ["text that must not survive", ...]}

After cleaning, the output must pass the private blocklist and, when present, tools/privacy_scan.py
(the hashed denylist). If either finds anything, nothing is written.
"""
import argparse, json, pathlib, re, subprocess, sys, tempfile

VERSION = "1.0"  # bump with each public release; matches the git tag vX.Y
ROOT = pathlib.Path(__file__).resolve().parents[1]


def replace_literal(src, name, new_literal):
    """Replace `const NAME=<literal>` with a new literal, by bracket matching."""
    key = f"const {name}="
    i = src.index(key) + len(key)
    open_ch = src[i]
    if open_ch in "'\"":
        j = src.index(open_ch, i + 1)
        return src[:i] + new_literal + src[j + 1:]
    close_ch = {"[": "]", "{": "}"}[open_ch]
    depth, j, in_str, q = 0, i, False, ""
    while True:
        c = src[j]
        if in_str:
            if c == "\\": j += 2; continue
            if c == q: in_str = False
        elif c in "'\"`": in_str, q = True, c
        elif c == open_ch: depth += 1
        elif c == close_ch:
            depth -= 1
            if depth == 0: break
        j += 1
    return src[:i] + new_literal + src[j + 1:]


def sanitize_index(s):
    # embedded snapshot -> header rows only
    i = s.index("const SNAP=") + len("const SNAP=")
    snap, end = json.JSONDecoder().raw_decode(s[i:])
    plan = snap.get("plan", [])
    clean = {"coll": [snap["coll"][0]], "plan": [plan[0], [], plan[2]] if len(plan) > 2 else [],
             "inputs": [], "cal": {"events": []}, "at": ""}
    s = s[:i] + json.dumps(clean, ensure_ascii=False) + s[i + end:]
    # owner config -> empty
    s = re.sub(r"const TRACKER='[^']*'", "const TRACKER=''", s)
    s = re.sub(r"CASH='[^']*'", "CASH=''", s)
    s = re.sub(r"const FB_USER='[^']*'", "const FB_USER=''", s)
    s = re.sub(r"const SELF_URL='[^']*'", "const SELF_URL=''", s)
    s = replace_literal(s, "PROJECTS", "[\n   ['example','Your first project','what it is · next step','active']\n]")
    # starter: no lock until the person makes one (PIN or password), then it works as before
    s = s.replace("function veil(on){document.body.classList.toggle('veil',on);",
        "const hasLock=()=>!!(LK.cfg&&(LK.cfg.pin||LK.cfg.cred));\nfunction veil(on){if(on&&!hasLock())on=false;document.body.classList.toggle('veil',on);")
    s = s.replace("clearTimeout(LK.timer);if(!on)LK.timer=", "clearTimeout(LK.timer);if(!on&&hasLock())LK.timer=")
    s = s.replace("if(d.id==='lock')LK.cfg=d.data()}", "if(d.id==='lock'){const was=hasLock();LK.cfg=d.data();if(!was&&hasLock())veil(true)}}")
    s = s.replace("$('lockBtn').onclick=async()=>{if(!document.body.classList.contains('veil')){veil(true);toast('Money hidden');return}",
        "$('lockBtn').onclick=async()=>{if(!hasLock()){pinSheet('Make a PIN or password to hide your money numbers. Tap the lock any time to hide them again.');return}if(!document.body.classList.contains('veil')){veil(true);toast('Money hidden');return}")
    s = s.replace("🔒 Enter PIN to see your numbers", "🔒 Unlock to see your numbers")
    s = s.replace("/^\\d{4,8}$/.test(v)", "/^.{4,64}$/.test(v)")
    s = s.replace("'Use 4 to 8 digits.'", "'Use at least 4 characters.'")
    s = s.replace('inputmode="numeric" autocomplete="off" maxlength="8" placeholder="4–8 digits"',
                  'autocomplete="off" maxlength="64" placeholder="PIN or password (4+ characters)"')
    s = s.replace("'OR ENTER PIN':'OR SET A PIN'", "'OR ENTER PIN / PASSWORD':'OR SET A PIN OR PASSWORD'")
    s = s.replace("setup?'Set a PIN':'Enter your PIN'", "setup?'Set a PIN or password':'Enter your PIN or password'")
    s = s.replace("'Wrong PIN.'", "'That doesn’t match.'")
    s = s.replace("'PIN saved · unlocked'", "'Saved · unlocked'")
    # label: public build
    s = re.sub(r'id="appVer" title="[^"]*"( style="[^"]*")?>[^<]*</span>',
               f'id="appVer" title="Public Neuron · no personal data" style="color:#7fd8ff;border-color:rgba(127,216,255,.55)">PUBLIC · v{VERSION}</span>', s, count=1)
    return s


def sanitize_ext(e):
    e = re.sub(r"const NX_TRACKER='[^']*'", "const NX_TRACKER=''", e)
    e = replace_literal(e, "NOVEL", "{\n premise:'Your novel premise goes here.',\n spine:[],tone:[],layers:'',cast:[],chapters:[],beats:[],first:''\n}")
    e = replace_literal(e, "IDEAS", "[]")
    e = replace_literal(e, "RCH", "[]")
    return e


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("index"); ap.add_argument("ext"); ap.add_argument("out")
    ap.add_argument("--rules", required=True, help="private rules JSON (never commit it)")
    a = ap.parse_args()
    rules = json.load(open(a.rules, encoding="utf-8"))
    i = sanitize_index(open(a.index, encoding="utf-8").read())
    e = sanitize_ext(open(a.ext, encoding="utf-8").read())
    # working Sleeper sync (pages can't call Sleeper themselves); see tools/sleeper_sync_patch.py
    sys.path.insert(0, str(ROOT / "tools"))
    import sleeper_sync_patch
    i = sleeper_sync_patch.patch_index(i)
    e = sleeper_sync_patch.patch_ext(e)
    for where, old, new in rules["replace"]:
        if where == "index": i = i.replace(old, new)
        else: e = e.replace(old, new)
    bad = sum(1 for t in (i, e) for w in rules["block"] if w in t)
    if bad:
        sys.exit(f"Personal data still present: {bad} blocklist hit(s). Nothing written.")
    scan = ROOT / "tools" / "privacy_scan.py"
    if scan.exists():
        with tempfile.TemporaryDirectory() as tmp:
            paths = []
            for name, text in (("index.html", i), ("neuron_ext.js", e)):
                p = pathlib.Path(tmp) / name; p.write_text(text, encoding="utf-8"); paths.append(str(p))
            if subprocess.run([sys.executable, str(scan), *paths]).returncode:
                sys.exit("privacy_scan.py failed on the cleaned files. Nothing written.")
    out = pathlib.Path(a.out); out.mkdir(parents=True, exist_ok=True)
    (out / "index.html").write_text(i, encoding="utf-8")
    (out / "neuron_ext.js").write_text(e, encoding="utf-8")
    print("Clean build written to", out)


if __name__ == "__main__":
    main()
