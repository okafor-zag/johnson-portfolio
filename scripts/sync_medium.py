"""
Keep src/posts.json in step with Medium.

Medium's feed only ever holds the latest ~10 posts, so the site can't just
read the feed: older posts would fall off the page. Instead this adds any
new post from the feed to src/posts.json, which only ever grows, and the
site is built from that file.

Posts already in the file keep their hand-written labels. New ones get a
label from their Medium tags.

Runs daily from .github/workflows/medium.yml. Never fails the build: if
Medium can't be reached, the file is left exactly as it was.
"""
from __future__ import annotations

import json
import pathlib
import sys
import urllib.request
import xml.etree.ElementTree as ET
from email.utils import parsedate_to_datetime

HANDLE = "johnsonzagazor06"
FEED = f"https://medium.com/feed/@{HANDLE}"
POSTS = pathlib.Path(__file__).resolve().parent.parent / "src" / "posts.json"
DC = "{http://purl.org/dc/elements/1.1/}"


def post_id(url: str) -> str:
    """Medium's stable id: the hex run at the end of the slug."""
    slug = url.split("?")[0].rstrip("/").rsplit("/", 1)[-1]
    return slug.rsplit("-", 1)[-1].lower()


CAPS = {"ui", "ux", "ai", "api", "apis", "css", "html", "js", "seo", "saas", "llm"}
SPELLED = {"javascript": "JavaScript", "typescript": "TypeScript", "nextjs": "Next.js",
           "reactjs": "React", "vuejs": "Vue", "github": "GitHub", "wordpress": "WordPress"}


def label(categories: list[str]) -> str:
    """Medium tags like 'ui-design' -> 'UI Design'; first two tags only."""
    tags = []
    for c in categories:
        words = c.replace("-", " ").split()
        if words:
            tags.append(" ".join(SPELLED.get(w.lower()) or (w.upper() if w.lower() in CAPS else w.capitalize())
                                 for w in words))
    return " · ".join(tags[:2]) or "Article"


def fetch() -> bytes | None:
    req = urllib.request.Request(FEED, headers={
        "User-Agent": "Mozilla/5.0 (portfolio feed sync; +https://github.com/okafor-zag)",
        "Accept": "application/rss+xml, application/xml;q=0.9, */*;q=0.8",
    })
    try:
        with urllib.request.urlopen(req, timeout=30) as r:
            return r.read()
    except Exception as exc:
        print(f"! could not reach Medium ({type(exc).__name__}: {exc}); leaving posts.json alone")
        return None


def parse(raw: bytes) -> list[dict]:
    root = ET.fromstring(raw)
    out = []
    for item in root.iter("item"):
        title = (item.findtext("title") or "").strip()
        link = (item.findtext("link") or "").strip().split("?")[0]
        if not title or not link:
            continue
        date = ""
        raw_date = item.findtext("pubDate")
        if raw_date:
            try:
                date = parsedate_to_datetime(raw_date).date().isoformat()
            except (TypeError, ValueError):
                pass
        cats = [c.text or "" for c in item.findall("category")]
        out.append({"title": title, "url": link, "meta": label(cats),
                    "series": False, "date": date})
    return out


def merge(existing: list[dict], fresh: list[dict]) -> tuple[list[dict], int]:
    by_id = {post_id(p["url"]): p for p in existing}
    added = 0
    for p in fresh:
        key = post_id(p["url"])
        if key in by_id:
            old = by_id[key]
            if not old.get("date") and p["date"]:
                old["date"] = p["date"]          # fill in, never overwrite
            continue
        by_id[key] = p
        added += 1
    # newest first; undated posts keep their place at the end
    dated = sorted((p for p in by_id.values() if p.get("date")),
                   key=lambda p: p["date"], reverse=True)
    undated = [p for p in by_id.values() if not p.get("date")]
    return dated + undated, added


def main() -> int:
    existing = json.loads(POSTS.read_text(encoding="utf-8")) if POSTS.exists() else []
    raw = fetch()
    if raw is None:
        return 0
    try:
        fresh = parse(raw)
    except ET.ParseError as exc:
        print(f"! Medium sent something that isn't a feed ({exc}); leaving posts.json alone")
        return 0
    if not fresh:
        print("! the feed came back empty; leaving posts.json alone")
        return 0
    merged, added = merge(existing, fresh)
    text = json.dumps(merged, indent=2, ensure_ascii=False) + "\n"
    if text == (POSTS.read_text(encoding="utf-8") if POSTS.exists() else ""):
        print(f"{len(fresh)} posts in the feed, nothing new")
        return 0
    POSTS.write_text(text, encoding="utf-8")
    print(f"{len(fresh)} posts in the feed, {added} new; {len(merged)} in total")
    return 0


if __name__ == "__main__":
    sys.exit(main())
