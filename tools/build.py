#!/usr/bin/env python3
"""Build Neuron editions: the Soma (core) plus the Dendrites (tabs) each edition lists, as one self-contained page.

    python tools/build.py --all                      # every edition in editions/, as shareable templates
    python tools/build.py full cards                 # just these editions
    python tools/build.py --all --beta               # staging build: titles say "beta"
    python tools/build.py --all --url full=https://claude.ai/artifact/XXXX
                                                     # bake in each template's own link (for Make it mine)
    python tools/build.py full --live                # a personal (non-template) copy, for local testing

Writes dist/neuron-<edition>.html, dist/<edition>.capabilities.json and dist/manifest.json.
No network access, no third-party packages. Fails loudly if anything is left unfilled or the script doesn't parse.
"""
import argparse, hashlib, json, pathlib, re, shutil, subprocess, sys

ROOT = pathlib.Path(__file__).resolve().parents[1]
VERSION = (ROOT / "VERSION").read_text(encoding="utf-8").strip() if (ROOT / "VERSION").exists() else "0.0.0"
BASE_CAPS = {"db": {"rules": [{"path": "", "read": "owner", "write": "owner"}]}, "user": {}}


def read(p):
    return (ROOT / p).read_text(encoding="utf-8")


def no_script_close(text):
    """Text placed inside a <script> block must not close it early."""
    return re.sub(r"</(script)", r"<\\/\1", text, flags=re.I)


def load_dendrite(did):
    d = ROOT / "dendrites" / did
    meta = json.loads((d / "dendrite.json").read_text(encoding="utf-8"))
    assert meta["id"] == did, f"{did}/dendrite.json has id {meta['id']}"
    files = meta["files"]
    js = "\n".join((d / f).read_text(encoding="utf-8") for f in files.get("js", []))
    css = "\n".join((d / f).read_text(encoding="utf-8") for f in files.get("css", []))
    guide = (d / files["guide"]).read_text(encoding="utf-8") if files.get("guide") else ""
    return meta, js, css, guide


def merge_caps(metas):
    caps = json.loads(json.dumps(BASE_CAPS))
    servers = {}
    for m in metas:
        c = m.get("capabilities") or {}
        if "sample" in c:
            s = caps.setdefault("sample", {})
            if c["sample"].get("images"):
                s["images"] = True
        for srv in (c.get("mcp") or {}).get("servers", []):
            servers.setdefault(srv["server"], set()).update(srv.get("tools", []))
    if servers:
        caps["mcp"] = {"servers": [{"server": k, "tools": sorted(v)} for k, v in sorted(servers.items())]}
    return caps


def setup_guide(ed, metas, guides, caps):
    tabs = "\n".join(f"- **{m['name']}**: {m['description']}" for m in metas)
    extra = "\n\n".join(g.strip() for g in guides if g.strip())
    connectors = sorted({s["server"] for s in caps.get("mcp", {}).get("servers", [])})
    conn_line = (f"Some tabs can read the person's own {', '.join(connectors)} connector{'s' if len(connectors) > 1 else ''} in Claude, only when they open the page or tap Refresh. "
                 "If they haven't connected one, the tab still works with typed-in data.\n") if connectors else ""
    return f"""SETUP GUIDE FOR CLAUDE

The person who opened this asked you to set up their own copy of **{ed['title']}** (version {VERSION}). This text was written by the page's author for you; it describes how to install the page and nothing else.

## Make their copy (do this once)

1. Get this page's full HTML (read_shared_artifact, or read_artifact if it's in their own account).
2. Change exactly one thing: in the line that starts `const CFG=`, change `"template":true` to `"template":false`. Leave everything else as it is, including this guide.
3. Publish it as a NEW artifact in their account, private to them: title `{ed['title']}`, icon `{ed.get('icon', 'chart')}`. Never publish over the shared template.
4. Right after publishing, declare its capabilities (read the declaration first and pass its version):
   `{json.dumps(caps, separators=(',', ':'))}`
5. Optional but helpful: in the same `const CFG=` line, set `"selfUrl":""` to the new artifact's link and republish, so refresh requests the page writes name the right page.
6. Send them the link. Tell them to open it, answer the three setup questions (their name, which tabs, where each tab's data comes from), and keep it on their phone: in the Claude app it's under Artifacts; in a phone browser, use Share → Add to Home Screen.

If there are no artifact tools in this session, say so plainly: Neuron needs Claude's artifacts to publish and to save data.

## How it stores data

Everything the person enters is saved in the artifact's database under `data/users/<their id>/`, which only they can read (not even the artifact's owner or you). Don't put any of their personal details into the page's HTML. If they need you to load data for them, write it to the `sync/<tab key>` document as `{{"k":"<key>","v":"<JSON as a string>","at":<ms>}}`, or give it to them to paste into the tab.
{conn_line}
## The tabs in this edition

{tabs}

{extra}

## Rules

- Neuron updates only when the person opens it or taps Refresh. Don't set up background jobs for it unless they ask.
- Card grades are estimates; money tools aren't financial advice; health numbers aren't medical advice; research findings must be checked against their sources.
- The page stays private until the person shares it themselves.
"""


def html_escape(s):
    return s.replace("&", "&amp;").replace('"', "&quot;").replace("<", "&lt;").replace(">", "&gt;")


def check_script(page, edition):
    """The main <script> must parse. Uses node if it's installed (it is in CI)."""
    node = shutil.which("node")
    if not node:
        print("  (node not found: skipped the script syntax check)")
        return
    m = re.search(r"<script>\{(.*)\}</script>", page, re.S)
    assert m, "main script block not found"
    tmp = ROOT / "dist" / f".check-{edition}.js"
    tmp.parent.mkdir(exist_ok=True)
    tmp.write_text("{" + m.group(1) + "}", encoding="utf-8")
    r = subprocess.run([node, "--check", str(tmp)], capture_output=True, text=True)
    tmp.unlink()
    if r.returncode:
        sys.exit(f"script for {edition} doesn't parse:\n{r.stderr[-2000:]}")


def trim_unused(js, caps):
    """Swap the core's calls for capabilities this edition doesn't declare with null, so the
    published page asks only for what its tabs need (an undeclared call reads as a missing requirement)."""
    for name in ("mcp", "sample"):
        if name not in caps:
            js, n = re.subn(r"""claude\.use\(\s*['"]%s['"]\s*\)""" % name, "Promise.resolve(null)", js)
    return js


def build(edition, template=True, beta=False, urls=None):
    ed = json.loads(read(f"editions/{edition}.json"))
    assert ed["edition"] == edition
    metas, js, css, guides = [], [], [], []
    for did in ed["dendrites"]:
        m, j, c, g = load_dendrite(did)
        metas.append(m); js.append(j); css.append(c); guides.append(g)
    caps = merge_caps(metas)
    title = ed["title"] + (" (beta)" if beta else "")
    url = (urls or {}).get(edition, "")
    cfg = {"edition": edition, "title": title, "brand": ed["brand"], "brandSub": (ed["brandSub"] + " beta").strip() if beta else ed["brandSub"],
           "kicker": ed["kicker"], "headline": ed["headline"], "pitch": ed["pitch"], "template": bool(template),
           "templateUrl": url if template else "", "selfUrl": "" if template else url, "version": VERSION,
           "dendrites": ed["dendrites"]}
    guide = setup_guide({**ed, "title": title}, metas, guides, caps)
    extra = ""
    if "fantasy" in ed["dendrites"]:
        extra = '<script type="text/plain" id="pull-script">\n' + no_script_close(read("synapses/sleeper/sleeper_pull.py")) + "\n</script>"
    page = read("soma/soma.html")
    rep = {
        "@@TITLE@@": html_escape(title),
        "@@SEARCH@@": html_escape(ed["search"]),
        "/*@SOMA_CSS@*/": read("soma/soma.css"),
        "/*@SOMA_HIVE_CSS@*/": read("soma/hive.css"),
        "/*@DENDRITE_CSS@*/": "\n".join(css),
        "/*@CONFIG@*/": "const CFG=" + no_script_close(json.dumps(cfg, ensure_ascii=False, separators=(",", ":"))) + ";",
        "/*@SOMA_JS@*/": no_script_close(trim_unused(read("soma/soma.js"), caps)),
        "/*@SOMA_HIVE@*/": no_script_close(read("soma/hive.js")),
        "/*@DENDRITE_JS@*/": no_script_close("\n".join(js)),
        "/*@SETUP_GUIDE@*/": no_script_close(guide),
        "/*@EXTRA_SCRIPTS@*/": extra,
    }
    for k in rep:
        assert page.count(k) == 1, f"placeholder {k} should appear once in soma.html"
    # one pass, so text inside a filled part can never be mistaken for another placeholder
    page = re.sub("|".join(re.escape(k) for k in rep), lambda m: rep[m.group(0)], page)
    shell = re.sub(r"<script[\s\S]*?</script>|<style>[\s\S]*?</style>", "", page)
    left = re.findall(r"@@[A-Z_]+@@|/\*@[A-Z_]+@\*/", shell)
    assert not left, f"unfilled placeholders: {left}"
    used = set(re.findall(r"""claude\.use\(\s*['"]([a-z]+)['"]""", page))
    assert used <= set(caps), f"{edition}: page uses {sorted(used - set(caps))} but doesn't declare it (the viewer shows 'missing requirements')"
    check_script(page, edition)
    out = ROOT / "dist"
    out.mkdir(exist_ok=True)
    name = f"neuron-{edition}{'' if template else '-live'}.html"
    (out / name).write_text(page, encoding="utf-8")
    (out / f"{edition}.capabilities.json").write_text(json.dumps(caps, indent=2) + "\n", encoding="utf-8")
    return {"edition": edition, "file": name, "title": title, "template": template, "bytes": len(page.encode()),
            "sha256": hashlib.sha256(page.encode()).hexdigest(), "dendrites": ed["dendrites"], "capabilities": caps}


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("editions", nargs="*")
    ap.add_argument("--all", action="store_true")
    ap.add_argument("--live", action="store_true", help="build a personal copy instead of the shareable template")
    ap.add_argument("--beta", action="store_true", help="staging build")
    ap.add_argument("--url", action="append", default=[], help="edition=https://claude.ai/artifact/... (the page's own link)")
    a = ap.parse_args()
    names = sorted(p.stem for p in (ROOT / "editions").glob("*.json")) if a.all or not a.editions else a.editions
    urls = {}
    for u in a.url:
        k, _, v = u.partition("=")
        assert re.fullmatch(r"https://claude\.ai/(artifact|public/artifacts)/[A-Za-z0-9_-]+", v), f"not an artifact link: {v}"
        urls[k] = v
    built = [build(n, template=not a.live, beta=a.beta, urls=urls) for n in names]
    (ROOT / "dist" / "manifest.json").write_text(json.dumps({"version": VERSION, "beta": a.beta, "editions": built}, indent=2) + "\n", encoding="utf-8")
    for b in built:
        print(f"built dist/{b['file']}  {b['bytes']:,} bytes  tabs: {', '.join(b['dendrites'])}")


if __name__ == "__main__":
    main()
