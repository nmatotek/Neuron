#!/usr/bin/env python3
"""Strip personal data from a live Neuron build so it can be committed publicly.

Keeps every feature and removes the owner's data: embedded snapshots, sheet IDs,
usernames, names, ideas, research history, and the novel outline.

Usage:  python tools/sanitize_neuron.py <live_index.html> <live_neuron_ext.js> <out_dir>
Exits non-zero if anything on the blocklist survives.
"""
import json, re, sys, pathlib

VERSION = "1.0"  # bump with each public release; matches the git tag vX.Y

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
    i = s.index("const SNAP=") + len("const SNAP=")
    snap, end = json.JSONDecoder().raw_decode(s[i:])
    clean = {
        "coll": [snap["coll"][0]],                     # header row only
        "plan": [r if i < 3 else [] for i, r in enumerate(snap["plan"][:3])] if snap.get("plan") else [],
        "inputs": [],
        "cal": {"events": []},
        "at": "",
    }
    # keep only the header rows of the payoff plan (row 2 is the column header)
    clean["plan"] = [snap["plan"][0], [], snap["plan"][2]] if len(snap.get("plan", [])) > 2 else []
    s = s[:i] + json.dumps(clean, ensure_ascii=False) + s[i + end:]
    s = re.sub(r"const TRACKER='[^']*'", "const TRACKER=''", s)
    s = re.sub(r"CASH='[^']*'", "CASH=''", s)
    s = re.sub(r"const FB_USER='[^']*'", "const FB_USER=''", s)
    s = s.replace("pkNet:'https://claude.ai/artifact/GJ98HaXTPSDEGYh5PjZbyQ'", "pkNet:'#'")
    s = s.replace("https://claude.ai/artifact/GJ98HaXTPSDEGYh5PjZbyQ", "#")
    s = replace_literal(s, "PROJECTS",
        "[\n   ['example','Your first project','what it is · next step','active']\n]")
    # money defaults must not carry the owner's loan terms
    s = s.replace("num(inp('Interest rate'))||11)/100", "num(inp('Interest rate'))||0)/100")
    s = s.replace("num(inp('Regular monthly payment'))||331", "num(inp('Regular monthly payment'))||0")
    s = s.replace("num(inp('Monthly USAA payment'))||313", "num(inp('Monthly USAA payment'))||0")
    s = s.replace("inp('Promo ends')||'July 2027'", "inp('Promo ends')||''")
    # visible lender name -> generic (sheet column names stay, they're the parser's schema)
    s = s.replace("+ USAA ${money(M.usaaNow,0)}", "+ card ${money(M.usaaNow,0)}")
    s = s.replace("[['USAA 0%'", "[['CARD 0%'")
    s = s.replace('data-t="usaa" aria-pressed="false">USAA card<', 'data-t="usaa" aria-pressed="false">Card<')
    # starter: no lock until the person makes one, then it works as before
    s = s.replace("function veil(on){document.body.classList.toggle('veil',on);",
        "const hasLock=()=>!!(LK.cfg&&(LK.cfg.pin||LK.cfg.cred));\nfunction veil(on){if(on&&!hasLock())on=false;document.body.classList.toggle('veil',on);")
    s = s.replace("clearTimeout(LK.timer);if(!on)LK.timer=", "clearTimeout(LK.timer);if(!on&&hasLock())LK.timer=")
    s = s.replace("if(d.id==='lock')LK.cfg=d.data()}", "if(d.id==='lock'){const was=hasLock();LK.cfg=d.data();if(!was&&hasLock())veil(true)}}")
    s = s.replace("$('lockBtn').onclick=async()=>{if(!document.body.classList.contains('veil')){veil(true);toast('Money hidden');return}",
        "$('lockBtn').onclick=async()=>{if(!hasLock()){pinSheet('Make a PIN to hide your money numbers. Tap the lock any time to hide them again.');return}if(!document.body.classList.contains('veil')){veil(true);toast('Money hidden');return}")
    s = s.replace("🔒 Enter PIN to see your numbers", "🔒 Unlock to see your numbers")
    # PIN or password: any 4-64 characters
    s = s.replace("/^\\d{4,8}$/.test(v)", "/^.{4,64}$/.test(v)")
    s = s.replace("'Use 4 to 8 digits.'", "'Use at least 4 characters.'")
    s = s.replace('inputmode="numeric" autocomplete="off" maxlength="8" placeholder="4–8 digits"', 'autocomplete="off" maxlength="64" placeholder="PIN or password (4+ characters)"')
    s = s.replace("Make a PIN to hide your money numbers.", "Make a PIN or password to hide your money numbers.")
    s = s.replace("'OR ENTER PIN':'OR SET A PIN'", "'OR ENTER PIN / PASSWORD':'OR SET A PIN OR PASSWORD'")
    s = s.replace("setup?'Set a PIN':'Enter your PIN'", "setup?'Set a PIN or password':'Enter your PIN or password'")
    s = s.replace("'Wrong PIN.'", "'That doesn’t match.'")
    s = s.replace("'PIN saved · unlocked'", "'Saved · unlocked'")
    # label: public build, never the owner's
    s = re.sub(r'id="appVer" title="[^"]*"( style="[^"]*")?>[^<]*</span>',
               f'id="appVer" title="Public Neuron · no personal data" style="color:#7fd8ff;border-color:rgba(127,216,255,.55)">PUBLIC · v{VERSION}</span>', s, count=1)
    s = s.replace("<title>Neuron · MINE (private)</title>", "<title>Neuron · Public</title>")
    s = s.replace("home:'NICK'", "home:'NEURON'")
    s = s.replace('id="word">NICK<', 'id="word">NEURON<')
    s = s.replace(", Nick</h1>", "</h1>")
    s = s.replace("inside Nick's personal dashboard", "inside the user's personal dashboard")
    s = s.replace("name:'nick',displayName:'Nick'", "name:'neuron',displayName:'Neuron'")
    return s

def sanitize_ext(e):
    e = re.sub(r"const NX_TRACKER='[^']*'", "const NX_TRACKER=''", e)
    e = replace_literal(e, "NOVEL",
        "{\n premise:'Your novel premise goes here.',\n spine:[],tone:[],layers:'',cast:[],chapters:[],beats:[],first:''\n}")
    e = replace_literal(e, "IDEAS", "[]")
    e = replace_literal(e, "RCH", "[]")
    e = e.replace("You are Nick's research assistant inside his dashboard", "You are the user's research assistant inside their dashboard")
    e = e.replace("You are Nick's research assistant", "You are the user's research assistant")
    e = e.replace("what this means for Nick", "what this means for the user")
    e = e.replace("Answer his question", "Answer their question")
    return e

BLOCK = ["MINE · v", "||331", "||313", "July 2027", "USAA card<", "+ USAA ", "Lety", "Matotek", "AlexanderGrahamBoner", "XShouperman64X", "Therapy", "Nick",
         "13BQT1I", "1YYN0", "1ts-Wam8", "GJ98HaXTPSDEGYh5PjZbyQ", "Portfolio Name\",\"Category\",\"Set\",\"Product Name\",\"Card Number\",\"Rarity\",\"Variance\",\"Grade\",\"Card Condition\",\"Average Cost Paid\",\"Quantity\",\"Market Price (As of 2026-11-13)\",\"Price Override\"],[\"Main"]

def main():
    src_i, src_e, out = sys.argv[1], sys.argv[2], pathlib.Path(sys.argv[3])
    out.mkdir(parents=True, exist_ok=True)
    i = sanitize_index(open(src_i, encoding="utf-8").read())
    e = sanitize_ext(open(src_e, encoding="utf-8").read())
    bad = [(f, w) for f, t in (("index.html", i), ("neuron_ext.js", e)) for w in BLOCK if w in t]
    if bad:
        print("Personal data still present:", bad); sys.exit(1)
    (out / "index.html").write_text(i, encoding="utf-8")
    (out / "neuron_ext.js").write_text(e, encoding="utf-8")
    print("Clean build written to", out)

if __name__ == "__main__":
    main()
