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

import html
import json
import math
import pathlib
import re
import sys
import urllib.request
import xml.etree.ElementTree as ET
from email.utils import parsedate_to_datetime

HANDLE = "johnsonzagazor06"
FEED = f"https://medium.com/feed/@{HANDLE}"
POSTS = pathlib.Path(__file__).resolve().parent.parent / "src" / "posts.json"
CONTENT = "{http://purl.org/rss/1.0/modules/content/}encoded"
WORDS_PER_MINUTE = 238
EXCERPT_CHARS = 180


def clean_title(title: str) -> str:
    """Drop markdown that leaked into a Medium title, e.g. '# Beyond 12 Columns'."""
    return re.sub(r"^\s*#+\s*", "", title).strip()


def _text(fragment: str) -> str:
    return re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]+>", " ", fragment))).strip()


def details(body: str) -> dict:
    """Cover image, a short excerpt and reading time from the post's HTML."""
    out = {"image": "", "excerpt": "", "minutes": 0}
    if not body:
        return out
    for src in re.findall(r'<img[^>]+src="([^"]+)"', body):
        if "/_/stat" not in src:              # Medium's tracking pixel
            out["image"] = src
            break
    for para in re.findall(r"<p[^>]*>(.*?)</p>", body, re.S):
        words = _text(para)
        if len(words) >= 60:
            if len(words) > EXCERPT_CHARS:
                words = words[:EXCERPT_CHARS].rsplit(" ", 1)[0].rstrip(",;:—-") + "…"
            out["excerpt"] = words
            break
    count = len(_text(body).split())
    out["minutes"] = max(1, math.ceil(count / WORDS_PER_MINUTE)) if count else 0
    return out


def post_id(url: str) -> str:
    """Medium's stable id: the hex run at the end of the slug."""
    slug = url.split("?")[0].rstrip("/").rsplit("/", 1)[-1]
    return slug.rsplit("-", 1)[-1].lower()


CAPS = {"ui", "ux", "ai", "api", "apis", "css", "html", "js", "seo", "saas", "llm"}
# Medium truncates tags at 25 characters, leaving stubs like "optimizati".
STUBS = {"optimizati": "Optimization", "optimizatio": "Optimization",
         "developmen": "Development", "developme": "Development",
         "accessibili": "Accessibility", "accessibilit": "Accessibility"}
SPELLED = {**STUBS, "javascript": "JavaScript", "typescript": "TypeScript", "nextjs": "Next.js",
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
        out.append({"title": clean_title(title), "url": link, "meta": label(cats),
                    "series": False, "date": date,
                    **details(item.findtext(CONTENT) or "")})
    return out


def merge(existing: list[dict], fresh: list[dict]) -> tuple[list[dict], int]:
    by_id = {post_id(p["url"]): p for p in existing}
    added = 0
    for p in fresh:
        key = post_id(p["url"])
        if key in by_id:
            old = by_id[key]
            for field in ("date", "image", "excerpt", "minutes"):
                if not old.get(field) and p.get(field):
                    old[field] = p[field]        # fill in, never overwrite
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
    for post in existing:                        # tidy entries saved before these fixes
        post["title"] = clean_title(post["title"])
        # repair cut-off stubs only; every other word of a label stays as written
        post["meta"] = " ".join(STUBS.get(w.lower(), w) for w in post.get("meta", "").split(" "))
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
