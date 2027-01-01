# GyroGhost

The GyroGhost website: free FPV tools, tuning and setup services, and the latest videos.
Arabic at `/`, English at `/en/`.

## Updating the site

| What | Where |
|---|---|
| Latest Instagram reel, track video | `content.json` → `latest.instagram`, `latest.track` (paste the video link) |
| Latest YouTube video | Updated automatically every 6 hours. To pick one yourself, set `youtube_auto` to `false` and paste the link in `latest.youtube` |
| Updates and known issues | `content.json` → `updates` (`type` is `new` or `issue`, text in `ar` and `en`) |
| Hero photo | Upload a landscape photo as `assets/hero.jpg` |
| WhatsApp number, email | `assets/site.js` → `CONFIG` |
| Email subscriptions (Buttondown username) | `assets/site.js` → `CONFIG.buttondown` |
| Visitor counts (GoatCounter) | `assets/counter.js`. Every new page needs `<script src="/assets/counter.js?v=1" defer></script>` before `</body>` |
| Question box above the footer | `<aside>` before `<footer>` in every page. The WhatsApp number is in its link, so change it there as well as in `CONFIG` |
| Search engines | `sitemap.xml`. Add a line for every new page |
| Page text | `index.html` (Arabic) and `en/index.html` (English) |
| About page: contributions, certificates | `about/index.html` (Arabic) and `en/about/index.html` (English). Project logos are in `assets/logos/` |

## Feed

`feed.xml` lists everything new: YouTube uploads, blog posts, the Instagram and track links, and `updates`.
The `Update latest videos and feed` workflow rebuilds it every 6 hours and whenever `content.json` changes.
`scripts/send_newsletter.py` then emails anything new to newsletter subscribers through the Buttondown API, as one email per run. It needs the repository secret `BUTTONDOWN_API_KEY` (Settings → Secrets and variables → Actions) and sends nothing on its first run.

YouTube's public RSS feed often refuses GitHub's servers, so the scripts read the channel through the YouTube Data API when the repository secret `YOUTUBE_API_KEY` is set (free quota, a few units per run).

## Custom domain

1. Settings → Pages → Source: `Deploy from a branch`, branch `main`, folder `/ (root)`.
2. Settings → Pages → Custom domain: enter the domain and save. GitHub adds a `CNAME` file.
3. At the domain registrar, add the DNS records GitHub lists in its custom domain docs.
4. Turn on `Enforce HTTPS` once the certificate is ready.
