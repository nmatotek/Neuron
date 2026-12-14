#!/usr/bin/env python3
"""Build a smaller Neuron edition from the clean starter in neuron/.

Usage:  python tools/build_edition.py <out_dir> <title> <page> [<page> ...]
Example: python tools/build_edition.py editions/fantasy-pokemon "Neuron · Fantasy + Pokémon" poke fantasy

Every page not listed is removed from the pager, the orb and the home screen. Home is always kept.
"""
import json, pathlib, re, shutil, sys

def must_replace(s, old, new):
    if old not in s:
        sys.exit(f"build_edition: anchor not found: {old[:70]!r}")
    return s.replace(old, new, 1)

def main():
    out, title, pages = pathlib.Path(sys.argv[1]), sys.argv[2], ["home", *sys.argv[3:]]
    src = pathlib.Path(__file__).resolve().parent.parent / "neuron"
    s = (src / "index.html").read_text(encoding="utf-8")
    ed = json.dumps(pages)
    # 1. trim pages and areas, drop the unused page sections from the DOM
    s = re.sub(r"(const PAGES=\[[^\]]*\];)",
               lambda m: m.group(1) + f"\nconst EDITION={ed};PAGES.splice(0,PAGES.length,...PAGES.filter(k=>EDITION.includes(k)));"
               "for(const k of Object.keys(AREAS))if(!EDITION.includes(k))delete AREAS[k];"
               "document.querySelectorAll('.page').forEach(p=>{if(!PAGES.includes(p.dataset.k))p.remove()});", s, count=1)
    # 2. rendering a page that isn't in this edition does nothing
    s = must_replace(s, "function renderPage(k){const R=$('pg-'+k);", "function renderPage(k){const R=$('pg-'+k);if(!R)return;")
    s = must_replace(s, "function afterPaint(k){", "function afterPaint(k){if(!$('pg-'+k))return;")
    # 3. home: only this edition's vitals, plus a fantasy card; hide plans/calendar sections it doesn't have
    s = must_replace(s, "   ['proj','OPEN PLANS',cnt(open.length),'said, not done yet','']];",
        "   ['proj','OPEN PLANS',cnt(open.length),'said, not done yet',''],"
        "['fantasy','FANTASY',S.fx&&S.fx.leagues?cnt(S.fx.leagues.length):'—',S.fx&&S.fx.week?'leagues · week '+S.fx.week:'sync Sleeper to start','']]"
        ".filter(v=>EDITION.includes(v[0])&&(v[0]!=='fantasy'||!PAGES.includes('money')));")
    s = must_replace(s, "  ${acts([['qLog'", "  ${EDITION.includes('money')?acts([['qLog'")
    s = must_replace(s, "['qSell','Sell → loan','pick slabs','▣']])}", "['qSell','Sell → loan','pick slabs','▣']]):''}")
    s = must_replace(s, "  <div class=\"sec\"><span>DIRECTIVES</span>", "  ${EDITION.includes('proj')?`<div class=\"sec\"><span>DIRECTIVES</span>")
    s = must_replace(s, "Add what you commit to and it shows up here.</p>'}</div>", "Add what you commit to and it shows up here.</p>'}</div>`:''}")
    s = must_replace(s, "  <div class=\"sec\"><span>UP NEXT</span>", "  ${EDITION.includes('time')?`<div class=\"sec\"><span>UP NEXT</span>")
    s = must_replace(s, "Nothing scheduled this week.</p>'}</div>", "Nothing scheduled this week.</p>'}</div>`:''}")
    s = must_replace(s, "function srcLine(){const lab={poke:'Tracker',money:'Cash-Flow',time:'Calendar'};return Object.entries(S.src).map(",
                        "function srcLine(){const lab={poke:'Tracker',money:'Cash-Flow',time:'Calendar'};return Object.entries(S.src).filter(([k])=>EDITION.includes(k)).map(")
    s = must_replace(s, "${acts([['pkSell','Sell → loan','tick slabs','$'],", "${acts([...(EDITION.includes('money')?[['pkSell','Sell → loan','tick slabs','$']]:[]),")
    # 4. Preflight footer on home: as-is, estimates, private, not affiliated
    s = must_replace(s, '<p class="note" style="margin-top:16px">${srcLine()}</p>`}',
        '<p class="note" style="margin-top:16px">${srcLine()}</p>'
        '<p class="note" data-about style="margin-top:22px;opacity:.8">Made for fun. Free to use, as-is, no warranty (MIT). '
        'Card grades are estimates and Who to Play is a projection, not a promise. Your data stays in your own private Claude artifact. '
        'Not affiliated with or endorsed by Anthropic, Sleeper, Collectr, Nintendo or The Pokémon Company.</p>`}')
    # 5. header on phones: keep "NEURON ·" on one line and drop "PUBLIC · " from the badge so they don't overlap
    s = must_replace(s, ".b{font-weight:800;letter-spacing:.04em}",
        ".b{font-weight:800;letter-spacing:.04em;white-space:nowrap;flex:none}"
        "@media(max-width:480px){.ver .vp{display:none}.ver{margin-left:0}}")
    # no money page: no money lock
    s = must_replace(s, "$('lockBtn').onclick=", "if(!EDITION.includes('money'))$('lockBtn').hidden=true;\n$('lockBtn').onclick=")
    s = re.sub(r"<title>[^<]*</title>", f"<title>{title}</title>", s, count=1)
    s = re.sub(r'(id="appVer"[^>]*>)PUBLIC · (v[\d.]+)</span>', lambda m: m.group(1) + '<span class="vp">PUBLIC · </span>' + "+".join(x[0].upper() for x in reversed(pages[1:])) + " · " + m.group(2) + "</span>", s, count=1)
    out.mkdir(parents=True, exist_ok=True)
    (out / "index.html").write_text(s, encoding="utf-8")
    shutil.copy(src / "neuron_ext.js", out / "neuron_ext.js")
    print("Edition written to", out, "pages:", pages)

if __name__ == "__main__":
    main()
