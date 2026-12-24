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


def latest_short():
    """Newest Short: the newest upload that is not in the long-videos-only list."""
    if not yt_api.key():
        return None
    try:
        long_ids = {v["id"] for v in yt_api.uploads(CHANNEL_ID, shorts=False, limit=25)}
        for v in yt_api.uploads(CHANNEL_ID, shorts=True, limit=25):
            if v["id"] not in long_ids:
                return v["id"]
    except Exception as err:
        print("could not read Shorts:", err)
    return None


def main():
    data = json.loads(CONTENT.read_text(encoding="utf-8"))
    latest = data.setdefault("latest", {})
    changed = False

    if latest.get("short_auto", True):
        sid = latest_short()
        if sid:
            url = "https://www.youtube.com/shorts/" + sid
            if latest.get("short") != url:
                latest["short"] = url
                changed = True
                print("Short updated to", url)

    if latest.get("youtube_auto", True):
        vid = newest_long_video()
        if vid:
            url = "https://www.youtube.com/watch?v=" + vid
            if latest.get("youtube") != url:
                latest["youtube"] = url
                changed = True
                print("video updated to", url)
        else:
            print("YouTube unavailable right now, keeping the current link")

    if changed:
        CONTENT.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    else:
        print("already up to date")


def newest_long_video():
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
    # YouTube's feed sometimes refuses GitHub's servers; try a few times, then the full channel feed.
    for url in (() if vid else (FEED, FEED, FEED, CHANNEL_FEED)):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0 GyroGhost-site"})
            with urllib.request.urlopen(req, timeout=30) as r:
                vid = newest_video(r.read().decode("utf-8"))
            break
        except Exception as err:
            print("feed failed:", url, err)
            time.sleep(10)
    return vid


if __name__ == "__main__":
    main()
