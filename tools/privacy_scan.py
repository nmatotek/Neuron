#!/usr/bin/env python3
"""Privacy scan: fail if anything personal is about to ship.

    python tools/privacy_scan.py                 # scan the repo's files and everything in dist/
    python tools/privacy_scan.py path/to/file    # scan just these files
    python tools/privacy_scan.py --allow https://claude.ai/artifact/XXXX   # a link that's meant to be there

What it looks for:
  1. Private phrases: names, usernames, league names, places, account names, project names and money figures
     from the owner's own data. The list is stored only as salted SHA-256 hashes in tools/privacy_denylist.json,
     so this public repo never contains the phrases themselves. Text is lowercased, punctuation becomes spaces,
     thousands separators are dropped, and every run of 1 to 4 words is hashed and compared.
  2. Patterns: email addresses, Google-Sheets-style document IDs, claude.ai chat/project/artifact links,
     Sleeper league links and 18-19 digit Sleeper IDs.

Matches are reported by file, line and rule, never by printing the private text.
To add a phrase:  python tools/privacy_scan.py --add "phrase"  (prints the hash to paste into the denylist).
"""
import argparse, hashlib, json, pathlib, re, subprocess, sys

ROOT = pathlib.Path(__file__).resolve().parents[1]
DENY = ROOT / "tools" / "privacy_denylist.json"
SKIP_DIRS = {".git", "node_modules", "test-results", "playwright-report", "__pycache__"}
SKIP_FILES = {"package-lock.json", "privacy_denylist.json", "privacy_allow.txt"}
ALLOW_FILE = ROOT / "tools" / "privacy_allow.txt"  # links that are meant to be public, one per line
TEXT_EXT = {".html", ".js", ".mjs", ".css", ".json", ".md", ".py", ".txt", ".yml", ".yaml", ".toml", ".cfg", ""}
OK_EMAILS = re.compile(r"(noreply@anthropic\.com|@example\.(com|org|net)$|@users\.noreply\.github\.com$)", re.I)

PATTERNS = [
    ("email address", re.compile(r"(?<![\w.+-])[\w.+-]+@[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}")),
    ("Google-Sheets-style ID", re.compile(r"(?<![A-Za-z0-9_-])(?=[A-Za-z0-9_-]*[a-z])(?=[A-Za-z0-9_-]*[A-Z])(?=[A-Za-z0-9_-]*\d)[A-Za-z0-9_-]{40,46}(?![A-Za-z0-9_-])")),
    ("claude.ai chat or project link", re.compile(r"claude\.ai/(chat|project)/[A-Za-z0-9-]{8,}", re.I)),
    ("claude.ai artifact link", re.compile(r"claude\.ai/(artifact|public/artifacts)/[A-Za-z0-9_-]{8,}", re.I)),
    ("Sleeper league link", re.compile(r"sleeper\.(com|app)/(leagues|league)/\d+", re.I)),
    ("Sleeper-style numeric ID", re.compile(r"(?<!\d)\d{18,19}(?!\d)")),
]


def norm_tokens(line):
    line = re.sub(r"(?<=\d),(?=\d{3})", "", line.lower())
    return re.findall(r"[a-z0-9]+", line)


def h(salt, phrase):
    return hashlib.sha256((salt + " ".join(norm_tokens(phrase))).encode()).hexdigest()


def load_deny():
    d = json.loads(DENY.read_text(encoding="utf-8"))
    return d["salt"], set(d["hashes"]), d.get("max_words", 4)


def files_to_scan(paths):
    if paths:
        return [pathlib.Path(p).resolve() for p in paths]
    try:
        out = subprocess.run(["git", "ls-files", "-co", "--exclude-standard"], cwd=ROOT, capture_output=True, text=True, check=True).stdout.split("\n")
        files = [ROOT / f for f in out if f]
    except Exception:
        files = [p for p in ROOT.rglob("*") if p.is_file()]
    files += sorted((ROOT / "dist").glob("*")) if (ROOT / "dist").exists() else []
    seen, keep = set(), []
    for f in files:
        if f in seen or not f.is_file():
            continue
        seen.add(f)
        rel = f.relative_to(ROOT) if f.is_relative_to(ROOT) else f
        if any(part in SKIP_DIRS for part in pathlib.Path(rel).parts) or f.name in SKIP_FILES:
            continue
        if f.suffix.lower() not in TEXT_EXT:
            continue
        keep.append(f)
    return keep


def scan(files, allow=()):
    salt, hashes, maxw = load_deny()
    found = []
    for f in files:
        try:
            text = f.read_text(encoding="utf-8")
        except (UnicodeDecodeError, OSError):
            continue
        rel = f.relative_to(ROOT) if f.is_relative_to(ROOT) else f
        for n, line in enumerate(text.split("\n"), 1):
            toks = norm_tokens(line)
            for i in range(len(toks)):
                for k in range(1, maxw + 1):
                    if i + k > len(toks):
                        break
                    hv = hashlib.sha256((salt + " ".join(toks[i:i + k])).encode()).hexdigest()
                    if hv in hashes:
                        found.append((str(rel), n, f"private phrase #{hv[:8]}"))
            for name, rx in PATTERNS:
                for m in rx.finditer(line):
                    s = m.group(0)
                    if name == "email address" and OK_EMAILS.search(s):
                        continue
                    if any(a in line[max(0, m.start() - 40):m.end() + 40] for a in allow):
                        continue
                    found.append((str(rel), n, name))
    return found


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("paths", nargs="*")
    ap.add_argument("--allow", action="append", default=[], help="text that may appear (for example the page's own published link)")
    ap.add_argument("--add", help="print the hash for a new private phrase")
    a = ap.parse_args()
    if a.add:
        salt, _, _ = load_deny()
        print(h(salt, a.add))
        return
    files = files_to_scan(a.paths)
    allow = list(a.allow)
    if ALLOW_FILE.exists():
        allow += [l.strip() for l in ALLOW_FILE.read_text(encoding="utf-8").splitlines() if l.strip() and not l.startswith("#")]
    found = scan(files, allow)
    if found:
        print(f"PRIVACY SCAN FAILED: {len(found)} match(es) in {len({f for f, _, _ in found})} file(s)")
        for f, n, why in found[:200]:
            print(f"  {f}:{n}: {why}")
        sys.exit(1)
    print(f"privacy scan passed: {len(files)} files, no private phrases or patterns")


if __name__ == "__main__":
    main()
