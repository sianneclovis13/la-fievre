"""Builds data/lexicon.json (word forms and grammar for the sentence checker).
Usage: make_lexicon.py lefff-3.4.mlex fr_50k.txt"""
import sys, json, pathlib, collections
rank = {}
for i, l in enumerate(open(sys.argv[2], encoding="utf-8"), 1): rank.setdefault(l.split()[0], i)
R = lambda f: rank.get(f, 10**6)
verbs = collections.defaultdict(lambda: collections.defaultdict(set)); nouns = collections.defaultdict(set); adjs = collections.defaultdict(dict); advs = set(); real = set()
for l in open(sys.argv[1], encoding="utf-8", errors="replace"):
    p = l.rstrip("\n").split("\t")
    if len(p) < 4: continue
    f, pos, lem, tag = p[:4]
    if " " in f or "_" in f or f != f.lower() or "'" in f or "’" in f: continue
    if f in rank: real.add(f)
    if pos in ("v", "auxEtre", "auxAvoir") and tag:
        if tag[0] in "PIFCSJTY":
            persons = [c for c in tag if c in "123"]; n = tag[-1]
            for c in persons: verbs[lem][tag[0] + c + n].add(f)
        elif tag[0] == "K":
            for g in (tag[1:2] or "m"):
                verbs[lem]["K" + (tag[1:] if len(tag) == 3 else "ms")].add(f)
        elif tag[0] in "WG": verbs[lem][tag[0]].add(f)
    elif pos == "nc" and R(f) <= 14000: nouns[f].add(tag or "")
    elif pos == "adj" and not tag.startswith("K"): adjs[lem].setdefault(tag, f)
    elif pos == "adv" and R(f) <= 14000: advs.add(f)
best = lambda s: min(s, key=lambda f: (R(f), f))
V, other = {}, {}
for lem, t in verbs.items():
    forms = {f for s in t.values() for f in s}
    if min(map(R, forms)) > 5000 or "W" not in t or R(best(t["W"])) > 20000: continue
    ps = [best(t["P" + x]) if t["P" + x] else "" for x in ("1s", "2s", "3s", "1p", "2p", "3p")]
    if not ps[2]: continue
    k = [best(t["K" + x]) if t["K" + x] else "" for x in ("ms", "fs", "mp", "fp")]
    y = [best(t["Y" + x]) if t["Y" + x] else "" for x in ("2s", "1p", "2p")]
    V[lem] = "|".join([",".join(ps), best(t["W"]), ",".join(k), ",".join(y)])
    for tag, s in t.items():
        if tag[0] in "IFCS":
            for f in s:
                if R(f) <= 15000: other.setdefault(f, []).append(lem + ":" + tag)
A = []
for lem, t in adjs.items():
    if not any(R(f) <= 9000 for f in t.values()): continue
    g = lambda *ks: next((t[k] for k in ks if k in t), "")
    q = [g("ms", "s", "m", ""), g("fs", "s", "f", ""), g("mp", "p", "m", ""), g("fp", "p", "f", "")]
    if q[0]: A.append(",".join(q))
out = {"verbs": V, "other": other, "nouns": {f: ",".join(sorted(t)) for f, t in nouns.items()}, "adjs": sorted(A), "advs": sorted(advs)}
have = {f for v in V.values() for f in v.replace("|", ",").split(",")} | set(other) | set(nouns) | {f for a in A for f in a.split(",")} | advs
out["rare"] = " ".join(sorted(real - have))  # real words the checker recognises but does not judge
p = pathlib.Path(__file__).parent.parent / "data/lexicon.json"
p.write_text(json.dumps(out, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
print({k: len(v) for k, v in out.items()}, p.stat().st_size // 1024, "KB", V["être"], V["vouloir"], [a for a in A if a.startswith("prêt,")])
