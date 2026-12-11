#!/usr/bin/env python3
"""Put the working Sleeper sync into a v1.0 Neuron page (neuron/index.html and neuron_ext.js).

Claude pages can't call outside sites, so the old "Sync with Sleeper" button, which fetched
api.sleeper.app from the page, failed on every device ("Sync failed"). This swaps it for:
a username setup step, a one-tap link that opens a Claude chat with the sync request filled in
(Claude pulls the leagues and saves them to the page's database), Copy request, and a paste box.

The code lives in synapses/sleeper/sync_v1.js and the guide Claude follows in
synapses/sleeper/fantasy_guide_v1.txt. tools/sanitize_neuron.py calls this on every public
build, so regenerating neuron/ from the live page keeps the fix. Safe to run twice.

Usage:  python tools/sleeper_sync_patch.py neuron/index.html neuron/neuron_ext.js
"""
import pathlib, sys

ROOT = pathlib.Path(__file__).resolve().parents[1]
SYNC = (ROOT / "synapses" / "sleeper" / "sync_v1.js").read_text(encoding="utf-8")
GUIDE = (ROOT / "synapses" / "sleeper" / "fantasy_guide_v1.txt").read_text(encoding="utf-8")


def _swap(s, old, new, label):
    if new in s:
        return s
    if old not in s:
        sys.exit(f"sleeper_sync_patch: anchor not found ({label})")
    return s.replace(old, new, 1)


def patch_index(s):
    # 1. the sync code itself: replace the old direct-fetch block (or an older copy of this one)
    start = s.find("/* ---------- Sleeper sync (v1.0")
    if start < 0:
        start = s.find("async function syncFB(){")
    end = s.find("function bbPasteSheet(){")
    if start < 0 or end < 0 or end < start:
        sys.exit("sleeper_sync_patch: couldn't find the Sleeper sync block")
    s = s[:start] + SYNC.rstrip("\n") + "\n" + s[end:]
    # 2. fantasy page: settings row under the leagues once data is in
    s = _swap(s, "${tab==='fb'?(S.fx&&NX.pgFantasy?NX.pgFantasy():fbHTML()):bbHTML()}",
              "${tab==='fb'?(S.fx&&NX.pgFantasy?NX.pgFantasy()+fbSettingsHTML():fbHTML()):bbHTML()}", "fantasy page")
    # 3. buttons
    s = _swap(s, "const fs=$('fbSync');if(fs)fs.onclick=syncFB;", "if((S.fantasyTab||'fb')==='fb')bindFB(R);", "bind")
    # 4. saved username comes back from the database
    s = _swap(s, "db.collection('settings').onSnapshot(s=>{for(const d of s.docs||[]){",
              "db.collection('settings').onSnapshot(s=>{for(const d of s.docs||[]){if(d.id==='profile'){S.fbProf=d.data();render(true)}", "settings")
    # 5. data Claude saves shows up live, and the waiting note clears
    s = _swap(s, "if(d.id==='sleeper')S.fx=d.data()}render(true)",
              "if(d.id==='sleeper'){if(S.fbWait&&!S.fx)toast('Sleeper synced');S.fbWait=0;S.fx=d.data()}}render(true)", "fantasy snapshot")
    # 6. the steps Claude follows, embedded in the page (text only, never run)
    tag = '<script type="text/plain" id="fantasy-guide">'
    if tag in s:
        i = s.index(tag) + len(tag)
        j = s.index("</script>", i)
        s = s[:i] + "\n" + GUIDE + s[j:]
    else:
        s = _swap(s, '<script src="neuron_ext.js"></script>',
                  tag + "\n" + GUIDE + '</script>\n<script src="neuron_ext.js"></script>', "guide tag")
    if "api.sleeper.app/v1/user/'+" in s or "fetch('https://api.sleeper" in s or "fetch(`https://api.sleeper" in s:
        sys.exit("sleeper_sync_patch: the page still calls Sleeper directly")
    return s


def patch_ext(e):
    return _swap(e, "wire('fxRef',()=>toast('Say “refresh Sleeper” to Claude in chat'))",
                 "wire('fxRef',()=>typeof fbSheet==='function'?fbSheet():toast('Say “refresh Sleeper” to Claude in chat'))", "refresh button")


def main():
    idx, ext = pathlib.Path(sys.argv[1]), pathlib.Path(sys.argv[2])
    idx.write_text(patch_index(idx.read_text(encoding="utf-8")), encoding="utf-8")
    ext.write_text(patch_ext(ext.read_text(encoding="utf-8")), encoding="utf-8")
    print("Sleeper sync patched:", idx, ext)


if __name__ == "__main__":
    main()
