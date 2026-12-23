"""Puts the newest long YouTube video (no Shorts) into content.json."""
import json
import time
import pathlib
import urllib.request
import xml.etree.ElementTree as ET

import yt_api

CHANNEL_ID = "UCYzheTHkJSoU87HCkomIe2A"
# UULF + channel id without "UC" = the channel's uploads without Shorts
FEED = "https://www.youtube.com/feeds/videos.xml?playlist_id=UULF" + CHANNEL_ID[2:]
CHANNEL_FEED = "https://www.youtube.com/feeds/videos.xml?channel_id=" + CHANNEL_ID
CONTENT = pathlib.Path(__file__).resolve().parent.parent / "content.json"
NS = {"atom": "http://www.w3.org/2005/Atom", "yt": "http://www.youtube.com/xml/schemas/2015"}


def newest_video(xml_text):
    root = ET.fromstring(xml_text)
    entry = root.find("atom:entry", NS)
    if entry is None:
        return None
    vid = entry.find("yt:videoId", NS)
    return vid.text if vid is not None else None


def main():
    data = json.loads(CONTENT.read_text(encoding="utf-8"))
    latest = data.setdefault("latest", {})
    if not latest.get("youtube_auto", True):
        print("youtube_auto is false, leaving the link as it is")
        return
    vid = None
    if yt_api.key():
        try:
            try:
                items = yt_api.uploads(CHANNEL_ID, shorts=False, limit=5)
            except Exception as err:
                # If the long-videos-only list is not served, use all uploads.
                print("long-videos list failed, using all uploads:", err)
                items = yt_api.uploads(CHANNEL_ID, shorts=True, limit=5)
            vid = items[0]["id"] if items else None
        except Exception as err:
            print("YouTube API failed, trying the RSS feed:", err)
    # YouTube's feed sometimes answers 404/500 for a while; try a few times, then the full channel feed.
    for url in (() if vid else (FEED, FEED, FEED, CHANNEL_FEED)):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0 GyroGhost-site"})
            with urllib.request.urlopen(req, timeout=30) as r:
                vid = newest_video(r.read().decode("utf-8"))
            break
        except Exception as err:
            print("feed failed:", url, err)
            time.sleep(10)
    if not vid:
        print("YouTube unavailable right now, keeping the current link")
        return
    if not vid:
        print("no video found in the feed")
        return
    url = "https://www.youtube.com/watch?v=" + vid
    if latest.get("youtube") == url:
        print("already up to date:", url)
        return
    latest["youtube"] = url
    CONTENT.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print("updated to", url)


if __name__ == "__main__":
    main()
