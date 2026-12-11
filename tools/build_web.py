#!/usr/bin/env python3
"""Build the web copy of Neuron · Fantasy + Pokémon for GitHub Pages.

Claude pages can't call outside sites, so on claude.ai the Sleeper sync has to go through a
signed-in Claude chat. A page served from GitHub Pages has no such limit: it can call Sleeper's
public API itself, so anyone can sync in a plain phone browser with no sign-in.

This takes the public edition (editions/fantasy-pokemon/) and writes docs/<dir>/:
  * adds synapses/web/local_db.js (data kept in this browser's localStorage) and
    synapses/sleeper/pull_web.js (the same pull as sleeper_pull.py, in the browser)
  * falls back to the on-device storage when no Claude database is there
  * marks the page noindex while it is a beta

Usage:  python tools/build_web.py [docs/beta] [--title "Neuron · Fantasy + Pokémon (beta)"]
"""
import argparse, pathlib, sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
SRC = ROOT / "editions" / "fantasy-pokemon"
DB_BOOT = "(async()=>{let db=null;try{db=await claude.use('db')}catch{}"
DB_WEB = "(async()=>{let db=null;try{db=await claude.use('db')}catch{}if(!db&&window.NEURON_WEB)db=neuronLocalDB();"


def build(out_dir, title, beta=True):
    html = (SRC / "index.html").read_text(encoding="utf-8")
    ext = (SRC / "neuron_ext.js").read_text(encoding="utf-8")
    local_db = (ROOT / "synapses" / "web" / "local_db.js").read_text(encoding="utf-8")
    pull = (ROOT / "synapses" / "sleeper" / "pull_web.js").read_text(encoding="utf-8")

    if html.count(DB_BOOT) != 1:
        sys.exit("build_web: storage start-up line not found once in the edition; update DB_BOOT")
    html = html.replace(DB_BOOT, DB_WEB)

    head = ""
    if beta:
        head += '<meta name="robots" content="noindex">\n'
    head += "<script>\n" + local_db + "\n" + pull + "\n</script>\n"
    i = html.index("</title>") + len("</title>")
    j = html.index("<title>")
    html = html[:j] + f"<title>{title}</title>\n" + head + html[i:]

    out = ROOT / out_dir
    out.mkdir(parents=True, exist_ok=True)
    (out / "index.html").write_text(html, encoding="utf-8")
    (out / "neuron_ext.js").write_text(ext, encoding="utf-8")
    print(f"Web build written: {out.relative_to(ROOT)}/index.html ({len(html)//1024} KB) + neuron_ext.js")


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("out", nargs="?", default="docs/beta")
    ap.add_argument("--title", default="Neuron · Fantasy + Pokémon (beta)")
    ap.add_argument("--release", action="store_true", help="drop the noindex tag")
    a = ap.parse_args()
    build(a.out, a.title, beta=not a.release)
