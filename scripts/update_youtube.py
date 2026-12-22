"""Puts the newest long YouTube video (no Shorts) into content.json."""
import json
import pathlib
import urllib.request
import xml.etree.ElementTree as ET

CHANNEL_ID = "UCYzheTHkJSoU87HCkomIe2A"
# UULF + channel id without "UC" = the channel's uploads without Shorts
FEED = "https://www.youtube.com/feeds/videos.xml?playlist_id=UULF" + CHANNEL_ID[2:]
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
    req = urllib.request.Request(FEED, headers={"User-Agent": "Mozilla/5.0 GyroGhost-site"})
    with urllib.request.urlopen(req, timeout=30) as r:
        vid = newest_video(r.read().decode("utf-8"))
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
