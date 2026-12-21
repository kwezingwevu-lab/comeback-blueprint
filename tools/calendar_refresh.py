#!/usr/bin/env python3
"""Fetch event listing pages and write a human-review-only diff against RACES_12M."""
import argparse
from datetime import date
from html.parser import HTMLParser
import json
from pathlib import Path
import re
import sys
from urllib.error import URLError
from urllib.parse import urlparse
from urllib.request import Request, urlopen

ROOT = Path(__file__).resolve().parents[1]
APP = ROOT / "src" / "app_full.js"
EVENT_WORDS = re.compile(
    r"\b(?:race|run|marathon|10k|half[- ]marathon|parkrun|powerlifting|triathlon|fitness race|obstacle)\b",
    re.I,
)
DATE_PATTERNS = (
    re.compile(r"\b\d{1,2}(?:st|nd|rd|th)?\s+(?:Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:tember)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)\b", re.I),
    re.compile(r"\b(?:Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:tember)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)\s+\d{1,2}(?:st|nd|rd|th)?\b", re.I),
    re.compile(r"\b\d{1,2}[/-]\d{1,2}[/-]20(?:26|27)\b"),
    re.compile(r"\b20(?:26|27)-\d{2}-\d{2}\b"),
    re.compile(r"\b20(?:26|27)\b"),
)
BLOCK_TAGS = {"address", "article", "br", "dd", "div", "dt", "h1", "h2", "h3", "h4", "li", "p", "section", "tr"}


class VisibleText(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.parts = []
        self.hidden_depth = 0

    def handle_starttag(self, tag, attrs):
        if tag in {"script", "style", "noscript"}:
            self.hidden_depth += 1
            return
        if self.hidden_depth:
            return
        if tag in BLOCK_TAGS:
            self.parts.append("\n")

    def handle_endtag(self, tag):
        if tag in {"script", "style", "noscript"} and self.hidden_depth:
            self.hidden_depth -= 1
            return
        if self.hidden_depth:
            return
        if tag in BLOCK_TAGS:
            self.parts.append("\n")

    def handle_data(self, data):
        if not self.hidden_depth:
            self.parts.append(data)


def decode_js_string(value):
    return json.loads('"' + value + '"')


def parse_current_events(source):
    match = re.search(r"const\s+RACES_12M\s*=\s*\[(.*?)\n\];", source, re.S)
    if not match:
        raise ValueError("Could not locate the RACES_12M array in src/app_full.js")
    events = []
    for line in match.group(1).splitlines():
        if "{ym:" not in line:
            continue
        fields = {}
        for key in ("ym", "d", "name", "dist", "km", "st", "type", "note"):
            field = re.search(rf'\b{key}:"((?:\\.|[^"\\])*)"', line)
            if field:
                fields[key] = decode_js_string(field.group(1))
        coordinates = re.search(r"\bco:(null|\[[^\]]+\])", line)
        if coordinates:
            fields["co"] = json.loads(coordinates.group(1))
        if {"ym", "d", "name", "st"} <= fields.keys():
            events.append(fields)
    return events


def extract_candidate_snippets(html, limit=80):
    parser = VisibleText()
    parser.feed(html)
    text = re.sub(r"\s+", " ", " ".join(parser.parts)).strip()
    candidates = []
    seen = set()
    for pattern in DATE_PATTERNS:
        for match in pattern.finditer(text):
            start, end = max(0, match.start() - 150), min(len(text), match.end() + 150)
            snippet = text[start:end].strip(" .|;,-")
            if not EVENT_WORDS.search(snippet):
                continue
            key = re.sub(r"\W+", " ", snippet.lower()).strip()
            if key not in seen:
                candidates.append({"dateEvidence": match.group(0), "snippet": snippet})
                seen.add(key)
                if len(candidates) >= limit:
                    return candidates
    return candidates


def fetch_source(name, url, timeout=20):
    parsed = urlparse(url)
    if parsed.scheme != "https" or not parsed.netloc:
        raise ValueError(f"{name}: source URL must use HTTPS")
    request = Request(url, headers={"User-Agent": "ComebackBlueprintCalendarReview/1.0"})
    try:
        with urlopen(request, timeout=timeout) as response:
            raw = response.read(5_000_001)
            if len(raw) > 5_000_000:
                raise ValueError(f"{name}: response exceeds the 5 MB review limit")
            charset = response.headers.get_content_charset() or "utf-8"
            return raw.decode(charset, errors="replace")
    except (URLError, TimeoutError) as error:
        raise RuntimeError(f"{name}: could not fetch {url}: {error}") from error


def build_review(events, sources, created=None):
    existing = {re.sub(r"\W+", " ", event["name"].lower()).strip(): event for event in events}
    for source in sources:
        for candidate in source["candidates"]:
            key = re.sub(r"\W+", " ", candidate["snippet"].lower()).strip()
            candidate["possibleExistingNames"] = [
                event["name"] for normalized, event in existing.items()
                if normalized and (normalized in key or key in normalized)
            ]
            candidate["matchStatus"] = "possible-existing-match" if candidate["possibleExistingNames"] else "needs-human-match-or-new-event"
            candidate["requiresHumanApproval"] = True
    return {
        "created": created or date.today().isoformat(),
        "sources": sources,
        "currentEvents": events,
        "reviewOnly": True,
        "productionFilesChanged": False,
        "instructions": "Compare source evidence with currentEvents. Approve edits manually; this report never writes RACES_12M.",
    }


def parse_source_arg(value):
    name, separator, url = value.partition("=")
    if not separator or not name.strip() or not url.strip():
        raise argparse.ArgumentTypeError("Use NAME=https://source-page")
    if not re.search(r"race.?space|peak.?timing", name, re.I):
        raise argparse.ArgumentTypeError("Source names must identify RaceSpace or PeakTiming")
    return name.strip(), url.strip()


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--source", action="append", type=parse_source_arg, required=True,
                        help="Source listing as NAME=https://URL; supply RaceSpace and/or PeakTiming pages")
    parser.add_argument("--output", type=Path, help="Review JSON destination (default: calendar-review-YYYY-MM-DD.json)")
    args = parser.parse_args(argv)
    events = parse_current_events(APP.read_text(encoding="utf-8"))
    sources = []
    for name, url in args.source:
        html = fetch_source(name, url)
        sources.append({"name": name, "url": url, "candidates": extract_candidate_snippets(html)})
    review = build_review(events, sources)
    destination = args.output or Path(f"calendar-review-{review['created']}.json")
    destination.write_text(json.dumps(review, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print(f"Review report: {destination} ({len(events)} current events, "
          f"{sum(len(x['candidates']) for x in sources)} candidate snippets)")
    print("No production calendar data was changed; approve any edits manually.")
    return 0


if __name__ == "__main__":
    try:
        raise SystemExit(main())
    except (OSError, RuntimeError, ValueError) as error:
        print(f"Calendar refresh failed: {error}", file=sys.stderr)
        raise SystemExit(1)
