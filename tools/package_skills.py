#!/usr/bin/env python3
"""Rebuild the downloadable .skill files in releases/ from the repo.

  neuron-fantasy-pokemon.skill  = releases/src/neuron-fantasy-pokemon/SKILL.md + editions/fantasy-pokemon/ (index.html, neuron_ext.js, thumb.jpg) + synapses/sleeper/sleeper_pull.py

Only Fantasy + Pokémon is shared for now; the full starter download was retired (see CHANGELOG).
Run after tools/build_edition.py rebuilds the Fantasy + Pokémon edition.
Usage:  python tools/package_skills.py
"""
import pathlib, zipfile

ROOT = pathlib.Path(__file__).resolve().parents[1]
SKILLS = {"neuron-fantasy-pokemon": ROOT / "editions" / "fantasy-pokemon"}


def main():
    for name, assets in SKILLS.items():
        files = [(f"{name}/SKILL.md", ROOT / "releases" / "src" / name / "SKILL.md"),
                 (f"{name}/assets/index.html", assets / "index.html"),
                 (f"{name}/assets/neuron_ext.js", assets / "neuron_ext.js"),
                 (f"{name}/assets/thumb.jpg", assets / "thumb.jpg"),
                 (f"{name}/scripts/sleeper_pull.py", ROOT / "synapses" / "sleeper" / "sleeper_pull.py")]
        out = ROOT / "releases" / f"{name}.skill"
        with zipfile.ZipFile(out, "w", zipfile.ZIP_STORED) as z:
            for d in (f"{name}/", f"{name}/assets/", f"{name}/scripts/"):
                z.writestr(zipfile.ZipInfo(d, (2026, 1, 1, 0, 0, 0)), "")
            for arc, src in files:
                z.writestr(zipfile.ZipInfo(arc, (2026, 1, 1, 0, 0, 0)), src.read_bytes())
        print("wrote", out.relative_to(ROOT))


if __name__ == "__main__":
    main()
