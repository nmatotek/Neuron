#!/usr/bin/env python3
"""Assemble the Soma + chosen Dendrites into one self-contained page.

    python tools/build.py fantasy              -> dist/neuron-fantasy.html
    python tools/build.py fantasy --template   -> dist/neuron-fantasy-template.html (the shareable "Make it mine" page)

Right now the Soma hosts one Dendrite at a time; multi-dendrite tabs come next.
"""
import json, sys, pathlib
ROOT = pathlib.Path(__file__).resolve().parents[1]

def build(did, template=False):
    soma = (ROOT / "soma/soma.html").read_text(encoding="utf-8")
    d = ROOT / "dendrites" / did
    meta = json.loads((d / "dendrite.json").read_text(encoding="utf-8"))
    js = (d / meta["files"]["js"]).read_text(encoding="utf-8").replace("${acts([", "${HV.H.acts([")
    page = (soma.replace("/*@SOMA_HIVE@*/", (ROOT / "soma/hive.js").read_text(encoding="utf-8"))
                .replace("/*@SOMA_HIVE_CSS@*/", (ROOT / "soma/hive.css").read_text(encoding="utf-8"))
                .replace("/*@DENDRITE_JS@*/", js)
                .replace("/*@DENDRITE_CSS@*/", (d / meta["files"]["css"]).read_text(encoding="utf-8")))
    out = ROOT / "dist" / f"neuron-{did}{'-template' if template else ''}.html"
    out.parent.mkdir(exist_ok=True)
    out.write_text(page, encoding="utf-8")
    print("built", out.relative_to(ROOT))

if __name__ == "__main__":
    build(sys.argv[1] if len(sys.argv) > 1 else "fantasy", "--template" in sys.argv)
