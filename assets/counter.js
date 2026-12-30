// Visitor counts through GoatCounter (gyroghost.goatcounter.com).
// Loads the counter on every page and shows the number of reads under the title of each article and problem page.
(() => {
  const SITE = 'https://gyroghost.goatcounter.com';
  const SHOW_READS = true; // false hides the number from visitors; counting continues

  const s = document.createElement('script');
  s.async = true;
  s.dataset.goatcounter = SITE + '/count';
  s.src = 'https://gc.zgo.at/count.js';
  document.head.appendChild(s);

  const meta = document.querySelector('.post .meta');
  if (!SHOW_READS || !meta) return;

  function label(n) {
    if (n === 1) return 'قراءة واحدة';
    if (n === 2) return 'قراءتان';
    const r = n % 100;
    return n.toLocaleString('en-US') + (r >= 3 && r <= 10 ? ' قراءات' : ' قراءة');
  }
  // GoatCounter caches this number for up to 4 hours. A new page, or a blocked request, shows nothing.
  fetch(SITE + '/counter/' + encodeURIComponent(location.pathname) + '.json')
    .then((r) => (r.ok ? r.json() : null))
    .then((d) => {
      const n = d ? Number(String(d.count).replace(/\D/g, '')) : 0;
      if (n > 0) meta.append(' · ' + label(n));
    })
    .catch(() => {});
})();
