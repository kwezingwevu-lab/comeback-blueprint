import os, sys
# Builds the final E-259 entry from v2 (first and second reads) plus the later reads' blocks and a tail file.
# usage: python3 mk_entry4.py <scratch dir> <title file> <caught-addition file> <tail file>
# Read blocks, in order: third, fourth, fifth, and sixth only if its files exist (each read's WHAT, CAUSE and FIX together).
S, TITLE, CAUGHT_ADD, TAIL = sys.argv[1:5]
rd = lambda p: open(p, encoding="utf-8").read().strip("\n")
ex = lambda n: os.path.exists(S + "/" + n)
lines = rd(S + "/e259_entry_v2.md").split("\n")
assert lines[0].startswith("### E-259 · v110 · closed · "), lines[0][:40]
title = rd(TITLE)
assert "\n" not in title and title.endswith("(19 Dec 2026)"), title[-40:]
lines[0] = "### E-259 · v110 · closed · " + title

READS = [("third", "3"), ("fourth", "4"), ("fifth", "5")]
if ex("entry_sixth.txt"):
    READS.append(("sixth", "6"))
for word, n in READS:
    for f in ("entry_%s.txt" % word, "entry_cause%s.txt" % n, "entry_fix%s.txt" % n):
        assert ex(f), f
RULES = ["entry_rule34.txt", "entry_rule5.txt"] + (["entry_rule6.txt"] if ex("entry_rule6.txt") else [])

def at(prefix):
    hits = [k for k, l in enumerate(lines) if l.startswith(prefix)]
    assert len(hits) == 1, (prefix, hits)
    return hits[0]

# the later reads' WHAT blocks go before CAUGHT, in order
i = at("CAUGHT:")
lines[i:i] = sum((rd(S + "/entry_%s.txt" % w).split("\n") for w, _ in READS), [])
i = at("CAUGHT:")
lines[i] = lines[i] + " " + rd(CAUGHT_ADD)
# their causes close the CAUSE list (before FIX)
i = at("FIX:")
lines[i:i] = sum((rd(S + "/entry_cause%s.txt" % n).split("\n") for _, n in READS), [])
# their fixes close the FIX list (before RULE)
i = at("RULE:")
lines[i:i] = sum((rd(S + "/entry_fix%s.txt" % n).split("\n") for _, n in READS), [])
i = at("RULE:")
for r in RULES:
    add = rd(S + "/" + r).replace("\n", " ")
    lines[i] = lines[i] + (add if add.startswith(" ") else " " + add)
# the tail replaces the three placeholders
i = at("TEST: <<TEST>>")
assert lines[i:] == ["TEST: <<TEST>>", "OPEN:", "<<OPEN>>", "REVIEW: <<REVIEW>>"], lines[i:]
lines[i:] = rd(TAIL).split("\n")
out = "\n".join(lines) + "\n"
for bad in ("<<", ">>", "\t", "\r", "DRY"):
    assert bad not in out, bad
for head in ("WHAT:", "CAUGHT:", "CAUSE:", "FIX:", "RULE:", "TEST:", "OPEN:", "REVIEW:"):
    assert sum(1 for l in out.split("\n") if l.startswith(head)) == 1, head
open(S + "/e259_entry_final.md", "w", encoding="utf-8").write(out)
print(len(out), "chars,", out.count("\n"), "lines,", len(READS), "later reads")
