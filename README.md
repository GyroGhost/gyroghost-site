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
| Page text | `index.html` (Arabic) and `en/index.html` (English) |

## Custom domain

1. Settings → Pages → Source: `Deploy from a branch`, branch `main`, folder `/ (root)`.
2. Settings → Pages → Custom domain: enter the domain and save. GitHub adds a `CNAME` file.
3. At the domain registrar, add the DNS records GitHub lists in its custom domain docs.
4. Turn on `Enforce HTTPS` once the certificate is ready.
