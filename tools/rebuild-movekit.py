#!/usr/bin/env python3
"""Generate src/movekit.js (standalone: data.js) from a verified MoveKit metadata snapshot, without media.

python3 tools/rebuild-movekit.py                  # fetch the pinned metadata
python3 tools/rebuild-movekit.py exercises.json   # reproduce from a local copy
Source and credit guide: https://github.com/movekit-dev/exercise-database
Exercise data by MoveKit (https://movekit.com), licensed under CC BY 4.0
(https://creativecommons.org/licenses/by/4.0/). Selected fields and records,
formatted labels and excluded a duplicate-named assessment.
Review the licence, URLs and exclusions before accepting a new upstream hash.
"""
import hashlib
import json
from pathlib import Path
import re
import sys
from urllib.request import urlopen

SHA256 = "e739688e7fa3f35d142758f3d39d0d1ae6f36259f7b143c23fe8938011c1a21a"
SOURCES = (
    "https://raw.githubusercontent.com/movekit-dev/exercise-database/main/data/exercises.json",
    "https://cdn.jsdelivr.net/gh/movekit-dev/exercise-database@main/data/exercises.json",
)
LIMIT = 2_000_000


def require(condition, message):
    if not condition:
        raise ValueError(message)


def load():
    if len(sys.argv) > 2:
        raise SystemExit("usage: python3 tools/rebuild-movekit.py [exercises.json]")
    if len(sys.argv) == 2:
        raw = Path(sys.argv[1]).read_bytes()
    else:
        for url in SOURCES:
            try:
                with urlopen(url, timeout=20) as response:
                    require(response.geturl() == url, "unexpected metadata redirect")
                    raw = response.read(LIMIT + 1)
                if hashlib.sha256(raw).hexdigest() == SHA256:
                    break
            except OSError:
                continue
        else:
            raise SystemExit("Pinned exercise metadata unavailable. Supply a verified local copy.")
    require(hashlib.sha256(raw).hexdigest() == SHA256, "source hash mismatch")
    data = json.loads(raw)
    require(data["license"]["name"] == "CC BY 4.0" and
            data["license"]["url"] == "https://creativecommons.org/licenses/by/4.0/" and
            data["license"]["attribution"] == "MoveKit, https://movekit.com", "unexpected licence")
    require(data["count"] == len(data["exercises"]) == 850, "unexpected source count")
    return data["exercises"]


def label(value):
    require(isinstance(value, str) and value.strip() == value and
            re.fullmatch(r"""[a-zA-Z0-9 ()&'",+°/:-]{1,96}""", value) and
            not re.search(r"//|\w+:[^ ]", value), "invalid label")
    return value


def labels(item, field):
    values = item[field]
    require(isinstance(values, list) and (field == "secondaryMuscles" or values)
            and len(set(values)) == len(values), "invalid " + field)
    return [label(v) for v in values]


def compact():
    rows, seen = [], set()
    for x in load():
        slug = x["slug"]
        require(re.fullmatch(r"[a-z0-9]+(-[a-z0-9]+)*", slug) and len(slug) <= 80 and
                slug not in seen and x["url"] == "https://movekit.com/exercises/" + slug,
                "unexpected exercise identifier or URL")
        seen.add(slug)
        name = label(x["name"])
        aliases, primary, secondary, equipment, patterns = (
            labels(x, field) for field in
            ("aliases", "primaryMuscles", "secondaryMuscles", "equipment", "movementPattern"))
        if re.search(r"neck|cervic|chin[- ]tuck|head[- ]?stand|head[- ]bridge",
                     " ".join([slug, name, *aliases, *primary, *secondary]), re.I):
            continue
        if slug == "wall-handstand-hold-test":
            continue
        met = x["met"]
        require(type(x["isUnilateral"]) is bool and
                (met is None or (type(met) in (int, float) and 0 < met <= 30)), "invalid measure")
        require(x["mechanic"] in (None, "compound", "isolation") and
                x["forceType"] in ("push", "pull", "static", "hinge", "other") and
                x["difficulty"] in ("beginner", "intermediate", "advanced"), "invalid class")
        rows.append([slug, name, aliases, primary, secondary, equipment,
                     x["difficulty"].title(), patterns, (x["mechanic"] or "Unspecified").title(),
                     x["forceType"].title(), x["isUnilateral"], met])
    require(len(rows) == len({r[1] for r in rows}) == 841, "unexpected selection")
    return rows


if __name__ == "__main__":
    rows = compact()
    encoded = json.dumps(rows, ensure_ascii=True, allow_nan=False, separators=(",", ":"))
    for ch in "<>&":
        encoded = encoded.replace(ch, "\\u%04x" % ord(ch))
    here = Path(__file__).resolve().parent
    target = here.parent / "src" / "movekit.js" if here.name == "tools" else here / "data.js"
    target.parent.mkdir(parents=True, exist_ok=True)
    target.write_text("const MK_DATA=" + encoded + ";\n", encoding="ascii")
    print(len(rows), "exercises.", *(len({v for row in rows for v in row[i]}) for i in (3,5,7)),
          "primary muscles / equipment / patterns.", target.stat().st_size, "bytes.")
