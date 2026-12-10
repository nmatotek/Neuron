#!/usr/bin/env python3
"""Pull a Sleeper user's leagues for the Neuron · Fantasy dashboard.

Usage:  python sleeper_pull.py <sleeper_username> [--week N] [--out sleeper.json]

Standard library only. Writes one JSON file in the exact shape the dashboard
reads from its db document `fantasy/sleeper`. Run it anywhere that can reach
api.sleeper.app: your own laptop's terminal always can.
"""
import json, os, sys, time, urllib.request, argparse

API = "https://api.sleeper.app/v1"

def get(path):
    req = urllib.request.Request(API + path, headers={"User-Agent": "neuron-fantasy/1.0"})
    with urllib.request.urlopen(req, timeout=60) as r:
        return json.loads(r.read().decode("utf-8"))

def players_db(cache_dir):
    """The full NFL player list is ~5 MB; Sleeper asks that it be fetched at most once a day."""
    path = os.path.join(cache_dir, "sleeper_players_nfl.json")
    if os.path.exists(path) and time.time() - os.path.getmtime(path) < 86400:
        with open(path, encoding="utf-8") as f:
            return json.load(f)
    data = get("/players/nfl")
    slim = {k: {"n": (v.get("full_name") or f"{v.get('first_name','')} {v.get('last_name','')}").strip(),
                "pos": v.get("position") or "", "tm": v.get("team") or ""} for k, v in data.items()}
    with open(path, "w", encoding="utf-8") as f:
        json.dump(slim, f)
    return slim

SLOT = {"SUPER_FLEX": "SF", "REC_FLEX": "FLEX", "WRRB_FLEX": "FLEX", "WRT_FLEX": "FLEX", "IDP_FLEX": "IDP"}

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("username")
    ap.add_argument("--week", type=int)
    ap.add_argument("--out", default="sleeper.json")
    a = ap.parse_args()

    user = get(f"/user/{a.username}")
    if not user:
        sys.exit(f"No Sleeper user named {a.username}")
    uid = user["user_id"]
    state = get("/state/nfl")
    season = state.get("league_season") or state.get("season")
    week = a.week or state.get("display_week") or state.get("week") or 1
    P = players_db(os.path.dirname(os.path.abspath(a.out)) or ".")

    def pl(pid, pts=None):
        if not pid or pid == "0":
            return {"id": "0", "n": "Empty", "pos": "—", "tm": ""}
        p = P.get(pid, {})
        name = p.get("n") or pid
        if p.get("pos") == "DEF" and p.get("tm"):
            name = name.split()[-1] if name else pid
        o = {"id": pid, "n": name, "pos": p.get("pos") or "?", "tm": p.get("tm") or ""}
        if pts is not None:
            o["pts"] = round(pts, 2)
        return o

    out = {"week": week, "season": int(season), "playoffStart": None, "pulledAt": int(time.time() * 1000),
           "user": user.get("display_name") or a.username, "leagues": [], "myScore": {}, "oppScore": {}}

    for lg in get(f"/user/{uid}/leagues/nfl/{season}"):
        lid = lg["league_id"]
        st = lg.get("settings", {}) or {}
        rosters = get(f"/league/{lid}/rosters")
        users = {u["user_id"]: u for u in get(f"/league/{lid}/users")}
        mus = get(f"/league/{lid}/matchups/{week}") or []

        def team(r):
            u = users.get(r.get("owner_id")) or {}
            return ((u.get("metadata") or {}).get("team_name") or u.get("display_name") or f"Team {r['roster_id']}",
                    u.get("display_name") or "")

        mine = next((r for r in rosters if r.get("owner_id") == uid or uid in (r.get("co_owners") or [])), None)
        if not mine:
            continue
        me = mine["roster_id"]
        positions = lg.get("roster_positions") or []
        slots = [SLOT.get(p, p) for p in positions if p not in ("BN", "IR", "TAXI")]
        kind = {2: "Dynasty", 1: "Keeper"}.get(st.get("type"), "Redraft")
        rec = (lg.get("scoring_settings") or {}).get("rec", 0)
        scoring = "full PPR" if rec == 1 else "half PPR" if rec == 0.5 else "standard"
        typ = " · ".join([kind] + (["superflex"] if "SUPER_FLEX" in positions else []) + [scoring])

        standings = []
        for r in rosters:
            s = r.get("settings") or {}
            name, disp = team(r)
            pf = (s.get("fpts") or 0) + (s.get("fpts_decimal") or 0) / 100
            standings.append([r["roster_id"], name, disp, s.get("wins", 0), s.get("losses", 0), round(pf, 2)])

        by_rid = {m["roster_id"]: m for m in mus}
        pairs = {}
        for m in mus:
            if m.get("matchup_id") is not None:
                pairs.setdefault(m["matchup_id"], []).append(m)
        matchups = [{"a": g[0]["roster_id"], "b": g[1]["roster_id"],
                     "pa": round(g[0].get("points") or 0, 2), "pb": round(g[1].get("points") or 0, 2)}
                    for g in pairs.values() if len(g) == 2]
        lineups = {}
        for rid, m in by_rid.items():
            sp = m.get("starters_points") or []
            lineups[str(rid)] = ["|".join([x["n"], x["pos"], x["tm"]]) for x in
                                 (pl(pid) for pid in (m.get("starters") or []))]
        mm = by_rid.get(me, {})
        my_st = mm.get("starters") or mine.get("starters") or []
        my_sp = mm.get("starters_points") or []
        starters = [pl(pid, my_sp[i] if i < len(my_sp) else None) for i, pid in enumerate(my_st)]
        reserve = mine.get("reserve") or []
        taxi = mine.get("taxi") or []
        bench = [pl(pid) for pid in (mine.get("players") or []) if pid not in my_st and pid not in reserve and pid not in taxi]
        opp_rid = next((x["b"] if x["a"] == me else x["a"] for x in matchups if me in (x["a"], x["b"])), None)
        opp_r = next((r for r in rosters if r["roster_id"] == opp_rid), None)
        opp_m = by_rid.get(opp_rid, {})
        opp_sp = opp_m.get("starters_points") or []
        out["leagues"].append({
            "id": lid, "name": lg.get("name"), "short": (lg.get("name") or "League")[:18], "teams": len(rosters),
            "me": me, "type": typ,
            "note": "Records include a weekly win/loss vs the league median." if st.get("league_average_match") else "",
            "slots": slots, "starters": starters, "bench": bench[:20], "benchMore": max(0, len(bench) - 20),
            "ir": [pl(pid) for pid in reserve], "standings": standings,
            "opp": {"rid": opp_rid, "team": team(opp_r)[0] if opp_r else "Bye", "user": team(opp_r)[1] if opp_r else ""},
            "oppStarters": [pl(pid, opp_sp[i] if i < len(opp_sp) else None) for i, pid in enumerate(opp_m.get("starters") or [])],
            "matchups": matchups, "lineups": lineups})
        out["playoffStart"] = out["playoffStart"] or st.get("playoff_week_start")
        out["myScore"][lid] = round(mm.get("points") or 0, 2)
        out["oppScore"][lid] = round(opp_m.get("points") or 0, 2)

    with open(a.out, "w", encoding="utf-8") as f:
        json.dump(out, f, ensure_ascii=False, separators=(",", ":"))
    print(f"Wrote {a.out}: week {week}, {len(out['leagues'])} league(s), {os.path.getsize(a.out)//1024} KB")

if __name__ == "__main__":
    main()
