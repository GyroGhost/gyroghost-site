"""Reads a YouTube channel's uploads through the YouTube Data API v3.

YouTube's public RSS feeds refuse many requests from GitHub's servers (503/404),
so when the YOUTUBE_API_KEY secret is set, the scripts use the official API instead.
Each call costs 1 unit of the free 10,000-unit daily quota.
"""
import json
import os
import urllib.parse
import urllib.request

API = "https://www.googleapis.com/youtube/v3/playlistItems"


def key():
    return os.environ.get("YOUTUBE_API_KEY", "").strip()


def uploads(channel_id, shorts=True, limit=10):
    """Newest uploads first, as dicts with id, title, description, published.

    shorts=False reads the channel's long-videos-only playlist (UULF...).
    """
    playlist = ("UU" if shorts else "UULF") + channel_id[2:]
    query = urllib.parse.urlencode({
        "part": "snippet,contentDetails", "playlistId": playlist,
        "maxResults": limit, "key": key(),
    })
    with urllib.request.urlopen(API + "?" + query, timeout=30) as r:
        data = json.load(r)
    items = []
    for it in data.get("items", []):
        sn = it.get("snippet", {})
        cd = it.get("contentDetails", {})
        items.append({
            "id": cd.get("videoId") or sn.get("resourceId", {}).get("videoId", ""),
            "title": sn.get("title", ""),
            "description": sn.get("description", ""),
            "published": cd.get("videoPublishedAt") or sn.get("publishedAt", ""),
        })
    items.sort(key=lambda i: i["published"], reverse=True)
    return items
