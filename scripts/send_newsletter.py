"""Emails new feed.xml items to newsletter subscribers through the Buttondown API.

Runs after update_feed.py. Everything new since the last run goes out as one email,
so subscribers get one message per update, not one per item.

Needs the repository secret BUTTONDOWN_API_KEY. Without it the script does nothing.
The first run only records what is already in the feed and sends nothing,
so subscribers never get the old items in a burst.
"""
import email.utils
import html
import json
import os
import pathlib
import urllib.error
import urllib.request
import xml.etree.ElementTree as ET
from datetime import datetime, timedelta, timezone

ROOT = pathlib.Path(__file__).resolve().parent.parent
FEED = ROOT / "feed.xml"
SENT = ROOT / "data" / "newsletter-sent.json"
API = "https://api.buttondown.com/v1/emails"
SITE = "https://gyroghost.com/"
# Items older than this when first seen are recorded but not emailed (old videos found later, for example).
MAX_AGE = timedelta(days=3)


def feed_items():
    if not FEED.exists():
        return []
    root = ET.parse(FEED).getroot()
    items = []
    for it in root.findall("channel/item"):
        items.append({
            "guid": it.findtext("guid", default=""),
            "title": it.findtext("title", default="").strip(),
            "link": it.findtext("link", default="").strip(),
            "date": email.utils.parsedate_to_datetime(it.findtext("pubDate")) if it.findtext("pubDate") else None,
        })
    return items


def build_email(new):
    if len(new) == 1:
        subject = new[0]["title"]
    else:
        subject = f"جديد GyroGhost ({len(new)}): {new[0]['title']}"
    rows = "\n".join(
        f'<li style="margin-bottom:10px"><a href="{html.escape(i["link"])}">{html.escape(i["title"])}</a></li>'
        for i in new
    )
    body = f"""<div dir="rtl" style="text-align:right">
<p>السلام عليكم،</p>
<p>هذا الجديد على GyroGhost:</p>
<ul>
{rows}
</ul>
<p>كل الأدوات والشروحات على <a href="{SITE}">gyroghost.com</a></p>
<p>بدر · GyroGhost</p>
</div>"""
    return subject[:200], body


def send(subject, body, key):
    data = json.dumps({"subject": subject, "body": body, "status": "about_to_send"}).encode("utf-8")
    req = urllib.request.Request(API, data=data, method="POST", headers={
        "Authorization": "Token " + key,
        "Content-Type": "application/json",
        # Buttondown asks for this header before an API key sends to subscribers for the first time.
        "X-Buttondown-Live-Dangerously": "true",
    })
    try:
        with urllib.request.urlopen(req, timeout=30) as r:
            print("sent:", r.status, subject)
            return True
    except urllib.error.HTTPError as err:
        print("Buttondown refused the email:", err.code, err.read().decode("utf-8", "replace")[:500])
        return False


def main():
    key = os.environ.get("BUTTONDOWN_API_KEY", "").strip()
    if not key:
        print("No BUTTONDOWN_API_KEY secret, skipping the newsletter")
        return
    items = feed_items()
    if not items:
        print("feed.xml is empty or missing")
        return
    first_run = not SENT.exists()
    sent = set(json.loads(SENT.read_text(encoding="utf-8"))) if not first_run else set()
    cutoff = datetime.now(timezone.utc) - MAX_AGE
    new = [i for i in items if i["guid"] and i["guid"] not in sent
           and (i["date"] is None or i["date"] >= cutoff)]
    if first_run:
        print(f"First run: recording {len(items)} existing items without emailing them")
    elif not new:
        print("Nothing new for the newsletter")
    elif not send(*build_email(new), key):
        raise SystemExit(1)
    # Old items are recorded too, so they are never emailed later.
    sent.update(i["guid"] for i in items)
    SENT.parent.mkdir(exist_ok=True)
    SENT.write_text(json.dumps(sorted(sent), ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


if __name__ == "__main__":
    main()
