// Article lists: the newest 3 on the home page (#artsList) and all of them on /articles/ (#allArts).
// Posts come from the Blogger feed, merged with the articles that have a full page on this site.
(() => {
  // Articles with a full page on this site, newest first. Add new ones at the top.
  // "blogger" is the path of the same post on Blogger, if it was published there too.
  const SITE_ARTICLES = [
    { date: '2027-01-01', href: '/articles/dji-g3-n3-analog/', title: 'نظارة DJI للـ Analog: G3 أو N3' },
    { date: '2026-12-30', href: '/articles/phone-fpv-goggles/', title: 'نظارة FPV بـ 3 دولارات فقط !!' },
    { date: '2026-12-29', href: '/articles/best-tiny-whoop/', title: 'أفضل درون Tiny Whoop: كيف تختار الأنسب لك؟' },
    { date: '2026-12-27', href: '/articles/fpv-speeds/', title: 'كل السرعات في FPV: ما الفرق بينها؟' },
    { date: '2026-12-27', href: '/articles/sd-cards-fpv/', title: 'بطاقات الذاكرة لأجهزة FPV: أي بطاقة تناسب جهازك؟' },
    { date: '2026-12-27', href: '/articles/analog-dji-goggles/', title: 'تشغيل Analog على نظارات DJI: ما المتاح وما المخاطر؟',
      blogger: '/2026/12/analog-dji-goggles.html' }
  ];
  // Titles for Blogger posts that were published without one.
  const BLOG_TITLES = {
    '/2026/12/betaflight-2026.html': 'Betaflight 2026.12: كل شي عن التحديث الجديد',
    '/2026/12/lq-rssi-snr-rc-expresslrs-crossfire-lq.html': 'LQ و RSSI و SNR: شرح مؤشرات إشارة RC لـ ExpressLRS و Crossfire'
  };
  const FEED = 'https://baderfpv.blogspot.com/feeds/posts/summary?alt=json-in-script';
  const home = document.getElementById('artsList');
  const all = document.getElementById('allArts');
  const more = document.documentElement.lang === 'en' ? 'Read the article' : 'اقرأ المقال';

  // Loads one batch of posts. Blogger may send fewer than asked for, so callers check the count.
  function load(start, max) {
    return new Promise((resolve, reject) => {
      const cb = 'ggFeed' + start;
      const sc = document.createElement('script');
      const done = (fn, v) => { clearTimeout(timer); delete window[cb]; sc.remove(); fn(v); };
      const timer = setTimeout(() => { window[cb] = () => {}; sc.remove(); reject(new Error('timeout')); }, 15000);
      window[cb] = (d) => done(resolve, d.feed || {});
      sc.onerror = () => done(reject, new Error('feed'));
      sc.src = FEED + '&start-index=' + start + '&max-results=' + max + '&callback=' + cb;
      document.head.appendChild(sc);
    });
  }
  function title(e, path) {
    const clean = (s) => s.replace(/\s+/g, ' ').trim();
    const t = clean((e.title && e.title.$t) || '');
    if (t || BLOG_TITLES[path]) return t || BLOG_TITLES[path];
    const doc = new DOMParser().parseFromString((e.summary && e.summary.$t) || '', 'text/html');
    const text = clean(doc.body.textContent);
    return text.length > 90 ? text.slice(0, 88).replace(/\s+\S*$/, '') + '…' : text;
  }
  function merge(entries) {
    const items = SITE_ARTICLES.slice();
    entries.forEach((e) => {
      const link = (e.link || []).find((l) => l.rel === 'alternate');
      if (!link) return;
      const path = new URL(link.href).pathname, name = title(e, path);
      if (SITE_ARTICLES.some((s) => s.blogger === path || s.title === name)) return;
      items.push({ date: String((e.published && e.published.$t) || '').slice(0, 10), href: link.href, title: name, ext: true });
    });
    return items.sort((x, y) => y.date.localeCompare(x.date));
  }
  function span(cls, text) {
    const s = document.createElement('span');
    s.className = cls; s.textContent = text;
    return s;
  }
  function show(list, items) {
    list.textContent = '';
    items.forEach((it) => {
      const a = document.createElement('a');
      a.className = 'art'; a.href = it.href;
      if (it.ext) { a.target = '_blank'; a.rel = 'noopener'; }
      const b = document.createElement('b');
      b.dir = 'rtl'; b.textContent = it.title;
      a.append(span('art-date', it.date), b, span('art-more', more));
      list.appendChild(a);
    });
  }

  if (home) load(1, 5).then((f) => show(home, merge(f.entry || []).slice(0, 3))).catch(() => {});

  if (all) (async () => {
    const note = document.getElementById('artsNote');
    let entries = [], total = 1, ok = true;
    try {
      while (entries.length < total) {
        const f = await load(entries.length + 1, 150);
        const got = f.entry || [];
        total = Number(f.openSearch$totalResults && f.openSearch$totalResults.$t) || 0;
        if (!got.length) break;
        entries = entries.concat(got);
        show(all, merge(entries));
      }
    } catch (err) { ok = false; }
    if (ok) note.remove();
    else {
      note.textContent = 'تعذّر تحميل بقية المقالات. تجدها على ';
      const a = document.createElement('a');
      a.href = 'https://baderfpv.blogspot.com/'; a.target = '_blank'; a.rel = 'noopener'; a.textContent = 'المدونة';
      note.append(a, '.');
    }
  })();
})();
