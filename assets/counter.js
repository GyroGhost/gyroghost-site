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
  // GoatCounter keeps the answer for one address for hours, and a page first asked about before its first
  // read can stay stuck at 0. So the address changes every 4 hours: "start" is a date before the counter
  // existed (it leaves nothing out), and "end" is tomorrow.
  const now = new Date();
  const start = '2026-11-0' + (1 + Math.floor(now.getUTCHours() / 4));
  const end = new Date(now.getTime() + 864e5).toISOString().slice(0, 10);
  fetch(SITE + '/counter/' + encodeURIComponent(location.pathname) + '.json?start=' + start + '&end=' + end)
    .then((r) => (r.ok ? r.json() : null))
    .then((d) => {
      const n = d ? Number(String(d.count).replace(/\D/g, '')) : 0;
      if (n > 0) meta.append(' · ' + label(n));
    })
    .catch(() => {});
})();
