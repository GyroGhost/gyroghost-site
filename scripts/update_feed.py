"""Builds feed.xml: one RSS feed with everything new on GyroGhost.

Sources:
  - YouTube channel uploads (videos and Shorts)
  - Blog posts from baderfpv.blogspot.com
  - content.json: the Instagram and track links, and the "updates" list

An email service (Buttondown) reads feed.xml and emails each new item to subscribers.
Items that have no date of their own get the date the bot first saw them,
kept in data/feed-state.json so the date never changes later.
"""
import email.utils
import hashlib
import html
import json
import pathlib
import re
import urllib.request
import xml.etree.ElementTree as ET

import yt_api
from datetime import datetime, timezone

ROOT = pathlib.Path(__file__).resolve().parent.parent
CONTENT = ROOT / "content.json"
STATE = ROOT / "data" / "feed-state.json"
FEED = ROOT / "feed.xml"

SITE = "https://gyroghost.com/"
CHANNEL_ID = "UCYzheTHkJSoU87HCkomIe2A"
YOUTUBE_FEED = "https://www.youtube.com/feeds/videos.xml?channel_id=" + CHANNEL_ID
BLOG_FEED = "https://baderfpv.blogspot.com/feeds/posts/default?alt=rss&max-results=10"
MAX_ITEMS = 30

ATOM = {"atom": "http://www.w3.org/2005/Atom", "yt": "http://www.youtube.com/xml/schemas/2015",
        "media": "http://search.yahoo.com/mrss/"}


def fetch(url):
    req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0 GyroGhost-site"})
    with urllib.request.urlopen(req, timeout=30) as r:
        return r.read().decode("utf-8")


def parse_date(text):
    if not text:
        return None
    try:
        return datetime.fromisoformat(text.replace("Z", "+00:00")).astimezone(timezone.utc)
    except ValueError:
        pass
    try:
        return email.utils.parsedate_to_datetime(text).astimezone(timezone.utc)
    except (TypeError, ValueError):
        return None


def youtube_items(xml_text):
    items = []
    root = ET.fromstring(xml_text)
    for e in root.findall("atom:entry", ATOM):
        vid = e.findtext("yt:videoId", default="", namespaces=ATOM)
        title = e.findtext("atom:title", default="", namespaces=ATOM).strip()
        link = e.find("atom:link", ATOM)
        url = link.get("href") if link is not None else "https://www.youtube.com/watch?v=" + vid
        desc = e.findtext("media:group/media:description", default="", namespaces=ATOM).strip()
        items.append({
            "guid": "yt:" + vid,
            "title": "فيديو جديد: " + title,
            "link": url,
            "description": desc[:400],
            "date": parse_date(e.findtext("atom:published", default="", namespaces=ATOM)),
        })
    return items


def first_heading_or_text(body_html):
    m = re.search(r"<h[1-4][^>]*>(.*?)</h[1-4]>", body_html, re.S | re.I)
    text = m.group(1) if m else body_html
    text = html.unescape(re.sub(r"<[^>]+>", " ", text))
    text = re.sub(r"\s+", " ", text).strip()
    return text[:90]


def blog_items(xml_text):
    items = []
    root = ET.fromstring(xml_text)
    for it in root.findall("channel/item"):
        link = it.findtext("link", default="").strip()
        body = it.findtext("description", default="")
        title = it.findtext("title", default="").strip() or first_heading_or_text(body)
        summary = html.unescape(re.sub(r"<[^>]+>", " ", body))
        summary = re.sub(r"\s+", " ", summary).strip()[:400]
        items.append({
            "guid": "blog:" + (it.findtext("guid", default="") or link),
            "title": "مقال جديد: " + title,
            "link": link,
            "description": summary,
            "date": parse_date(it.findtext("pubDate", default="")),
        })
    return items


def clean_url(url):
    return url.split("?")[0] if "instagram.com" in url else url


def content_items(data):
    items = []
    latest = data.get("latest", {})
    labels = {"instagram": "ريل جديد على Instagram", "short": "Short جديد على YouTube"}
    for key, title in labels.items():
        url = (latest.get(key) or "").strip()
        if url:
            # A YouTube link here is the same video the YouTube feed lists, so share its id.
            yt = re.search(r"(?:youtu\.be/|v=|/shorts/|/live/)([\w-]{11})", url)
            guid = "yt:" + yt.group(1) if yt else key + ":" + clean_url(url)
            items.append({"guid": guid, "title": title, "link": clean_url(url),
                          "description": "", "date": None})
    for u in data.get("updates", []):
        text = (u.get("ar") or u.get("en") or "").strip()
        if not text:
            continue
        digest = hashlib.sha1(text.encode("utf-8")).hexdigest()[:12]
        items.append({"guid": "update:" + digest, "title": text,
                      "link": u.get("link") or SITE + "#updates",
                      "description": u.get("en", ""), "date": parse_date(u.get("date", ""))})
    return items


def build(items, state, now):
    seen = state.setdefault("first_seen", {})
    for it in items:
        if it["guid"] not in seen:
            seen[it["guid"]] = (it["date"] or now).isoformat()
        if it["date"] is None:
            it["date"] = datetime.fromisoformat(seen[it["guid"]])
    unique = {}
    for it in items:
        unique.setdefault(it["guid"], it)
    items = sorted(unique.values(), key=lambda i: i["date"], reverse=True)[:MAX_ITEMS]

    rss = ET.Element("rss", {"version": "2.0", "xmlns:atom": "http://www.w3.org/2005/Atom"})
    ch = ET.SubElement(rss, "channel")
    ET.SubElement(ch, "title").text = "GyroGhost"
    ET.SubElement(ch, "link").text = SITE
    ET.SubElement(ch, "description").text = "كل جديد GyroGhost: فيديوهات، مقالات، وتحديثات."
    ET.SubElement(ch, "language").text = "ar"
    ET.SubElement(ch, "atom:link", {"href": SITE + "feed.xml", "rel": "self", "type": "application/rss+xml"})
    ET.SubElement(ch, "lastBuildDate").text = email.utils.format_datetime(now)
    for it in items:
        x = ET.SubElement(ch, "item")
        ET.SubElement(x, "title").text = it["title"]
        ET.SubElement(x, "link").text = it["link"]
        ET.SubElement(x, "guid", {"isPermaLink": "false"}).text = it["guid"]
        ET.SubElement(x, "pubDate").text = email.utils.format_datetime(it["date"])
        if it["description"]:
            ET.SubElement(x, "description").text = it["description"]
    ET.indent(rss)
    return '<?xml version="1.0" encoding="UTF-8"?>\n' + ET.tostring(rss, encoding="unicode") + "\n"


def main():
    now = datetime.now(timezone.utc).replace(microsecond=0)
    data = json.loads(CONTENT.read_text(encoding="utf-8"))
    state = json.loads(STATE.read_text(encoding="utf-8")) if STATE.exists() else {}
    items = []
    sources = [("Blog", BLOG_FEED, blog_items)]
    api_ok = False
    if yt_api.key():
        try:
            items += [{"guid": "yt:" + v["id"], "title": "فيديو جديد: " + v["title"],
                       "link": "https://www.youtube.com/watch?v=" + v["id"],
                       "description": v["description"][:400], "date": parse_date(v["published"])}
                      for v in yt_api.uploads(CHANNEL_ID, shorts=True, limit=10)]
            api_ok = True
        except Exception as err:
            print("YouTube API failed, trying the RSS feed:", err)
    if not api_ok:
        sources.insert(0, ("YouTube", YOUTUBE_FEED, youtube_items))
    for name, url, parser in sources:
        try:
            items += parser(fetch(url))
        except Exception as err:  # one source failing should not stop the rest
            print(f"{name} feed skipped: {err}")
    # Content items go last, so a video the YouTube list already has keeps its real title and date.
    items += content_items(data)
    xml = build(items, state, now)
    old = FEED.read_text(encoding="utf-8") if FEED.exists() else ""
    strip = lambda s: re.sub(r"<lastBuildDate>.*?</lastBuildDate>", "", s)
    if strip(old) != strip(xml):
        FEED.write_text(xml, encoding="utf-8")
        print("feed.xml updated")
    else:
        print("feed.xml unchanged")
    STATE.parent.mkdir(exist_ok=True)
    STATE.write_text(json.dumps(state, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


if __name__ == "__main__":
    main()
