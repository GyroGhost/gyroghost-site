// GyroGhost site script. Contact details and links live here; videos and updates live in content.json.
const CONFIG = {
  whatsapp: '96599702828',
  email: 'bact2828@hotmail.com',
  // Email subscriptions: your Buttondown username (from buttondown.com/USERNAME). Leave '' to hide the form.
  buttondown: 'gyroghost',

  profiles: {
    instagram: 'https://www.instagram.com/bader.fpv/',
    youtube: 'https://www.youtube.com/@bader-fpv',
    track: 'https://www.instagram.com/bader.fpv/',
    short: 'https://www.youtube.com/@bader-fpv/shorts'
  }
};

const LANG = document.documentElement.lang === 'en' ? 'en' : 'ar';
const ROOT = LANG === 'en' ? '../' : './';

const T = {
  ar: {
    hello: 'السلام عليكم، طلب من موقع GyroGhost',
    name: 'الاسم: ', contact: 'التواصل: ', service: 'الخدمة: ', drone: 'الدرون: ',
    subject: 'طلب من موقع GyroGhost: ',
    watch: 'شاهد آخر فيديو', trackSub: 'آخر جديد من التراك', track: 'التراك',
    play: 'تشغيل الفيديو',
    tags: { new: 'جديد', issue: 'مشكلة' },
    fallback: 'لا توجد إجابة جاهزة لهذا السؤال. أرسله عبر نموذج الطلب وسأرد عليك بنفسي.',
    answers: {
      tool: 'يعتمد على ما تريده:\n• لمعرفة هل قيم الـ PID مضبوطة: Step Response\n• إذا كان هناك اهتزاز أو ضوضاء: Noise Lab\n• قبل أول طيران: Setup Check\n• إعدادات الـ ESC: ESC Guide',
      price: 'قراءة سجل Blackbox بـ $10، ومراجعة الإعدادات بـ $10.\nالتجهيز عن بعد سعره بعد المعاينة.',
      order: 'املأ نموذج الطلب أسفل الخدمات، واختر الإرسال عبر واتساب أو الإيميل.',
      shake: 'ابدأ بالقطع: افحص المراوح والمحركات وشدّ البراغي.\nثم افتح سجل Blackbox في Noise Lab لمعرفة مصدر الضوضاء.\nوإذا أردت من يقرأه لك، اطلب خدمة قراءة السجل.'
    },
    rules: [
      [/أداة|اداة|ادوات|أدوات|tool/, 'tool'],
      [/سعر|أسعار|اسعار|كم|price|\$/, 'price'],
      [/طلب|اطلب|أطلب|تواصل|واتس/, 'order'],
      [/رجف|يهتز|اهتز|ضوضاء|noise|oscill/, 'shake']
    ]
  },
  en: {
    hello: 'Hi, a request from the GyroGhost website',
    name: 'Name: ', contact: 'Contact: ', service: 'Service: ', drone: 'Drone: ',
    subject: 'GyroGhost website request: ',
    watch: 'Watch the latest video', trackSub: 'Latest from the track', track: 'The track',
    play: 'Play video',
    tags: { new: 'New', issue: 'Issue' },
    fallback: "I don't have a ready answer for that. Send it through the request form and I'll reply myself.",
    answers: {
      tool: 'It depends on what you need:\n• Check if your PIDs are tuned: Step Response\n• Vibration or noise: Noise Lab\n• Before the first flight: Setup Check\n• ESC settings: ESC Guide',
      price: 'Blackbox log reading is $10, and settings review is $10.\nRemote setup is priced after a check.',
      order: 'Fill in the request form under Services, then send it on WhatsApp or by email.',
      shake: 'Start with the hardware: check the props and motors, and tighten the screws.\nThen open a Blackbox log in Noise Lab to find where the noise comes from.\nIf you want someone to read it for you, request a log reading.'
    },
    rules: [
      [/tool|which/, 'tool'],
      [/price|cost|how much|\$/, 'price'],
      [/order|request|contact|whatsapp|book/, 'order'],
      [/shak|vibrat|wobbl|jello|noise|oscill/, 'shake']
    ]
  }
}[LANG];

/* ---------- order form ---------- */
const form = document.getElementById('orderForm');
if (form) {
  const err = form.querySelector('.err');
  const val = (n) => form.elements[n].value.trim();
  const ready = () => {
    const ok = val('name') && val('msg');
    err.hidden = !!ok;
    return ok;
  };
  const text = () => [T.hello, T.name + val('name'), T.contact + (val('contact') || '-'),
    T.service + val('service'), T.drone + (val('drone') || '-'), '', val('msg')].join('\n');
  form.addEventListener('submit', (e) => e.preventDefault());
  form.addEventListener('input', () => { err.hidden = true; });
  document.getElementById('sendWa').addEventListener('click', () => {
    if (!ready()) return;
    window.open('https://wa.me/' + CONFIG.whatsapp + '?text=' + encodeURIComponent(text()), '_blank', 'noopener');
  });
  document.getElementById('sendMail').addEventListener('click', () => {
    if (!ready()) return;
    location.href = 'mailto:' + CONFIG.email + '?subject=' + encodeURIComponent(T.subject + val('service')) +
      '&body=' + encodeURIComponent(text());
  });
}

/* ---------- newsletter: email subscriptions through Buttondown ---------- */
(() => {
  const box = document.getElementById('subscribe');
  if (!box) return;
  if (CONFIG.buttondown) {
    document.getElementById('subForm').action =
      'https://buttondown.com/api/emails/embed-subscribe/' + encodeURIComponent(CONFIG.buttondown);
    document.getElementById('subMail').hidden = false;
  }
  const on = !!CONFIG.buttondown;
  box.hidden = !on;
  document.querySelectorAll('a[href="#subscribe"]').forEach((a) => { a.parentElement.hidden = !on; });
})();

/* ---------- latest videos + updates from content.json ---------- */
function ytId(url) {
  const m = String(url || '').match(/(?:youtu\.be\/|v=|\/shorts\/|\/embed\/|\/live\/)([\w-]{11})/);
  return m ? m[1] : '';
}
function igPath(url) {
  const m = String(url || '').match(/instagram\.com\/(?:[\w.]+\/)?(reel|reels|p|tv)\/([\w-]+)/);
  return m ? (m[1] === 'reels' ? 'reel' : m[1]) + '/' + m[2] : '';
}
function el(tag, attrs, kids) {
  const n = document.createElement(tag);
  for (const k in attrs || {}) {
    if (k === 'text') n.textContent = attrs[k];
    else n.setAttribute(k, attrs[k]);
  }
  (kids || []).forEach((c) => c && n.appendChild(c));
  return n;
}
function playButton(color, href) {
  const b = href ? el('a', { class: 'play', href, target: '_blank', rel: 'noopener', 'aria-label': T.play })
                 : el('button', { class: 'play', type: 'button', 'aria-label': T.play });
  const i = el('i'); i.style.background = color; b.appendChild(i);
  return b;
}
function fillFrame(frame, url, color, fallbackHref) {
  frame.textContent = '';
  const yt = ytId(url), ig = igPath(url);
  if (yt) {
    const img = el('img', { src: 'https://i.ytimg.com/vi/' + yt + '/hqdefault.jpg', alt: '', loading: 'lazy' });
    const btn = playButton(color);
    btn.addEventListener('click', () => {
      frame.textContent = '';
      frame.appendChild(el('iframe', {
        src: 'https://www.youtube-nocookie.com/embed/' + yt + '?autoplay=1&rel=0',
        title: 'YouTube', allow: 'autoplay; encrypted-media; picture-in-picture; fullscreen', allowfullscreen: ''
      }));
    });
    frame.append(img, btn);
  } else if (ig) {
    frame.appendChild(el('iframe', {
      src: 'https://www.instagram.com/' + ig + '/embed', title: 'Instagram', loading: 'lazy',
      allow: 'encrypted-media; fullscreen', scrolling: 'no'
    }));
  } else {
    frame.appendChild(playButton(color, url || fallbackHref));
  }
}
const COLORS = { instagram: '#D6336C', youtube: '#E03A3E', track: '#0E8F86', short: '#0E8F86' };
fetch(ROOT + 'content.json', { cache: 'no-cache' })
  .then((r) => r.json())
  .then((data) => {
    const latest = data.latest || {};
    document.querySelectorAll('[data-video]').forEach((card) => {
      const key = card.dataset.video;
      // The Short card falls back to the old track link until the bot fills in latest.short.
      const url = latest[key] || (key === 'short' ? latest.track : '') || '';
      fillFrame(card.querySelector('.frame'), url, COLORS[key], CONFIG.profiles[key]);
      card.querySelector('.cap').href = url || CONFIG.profiles[key];
    });
    startTicker(Array.isArray(data.updates) ? data.updates : []);
    const list = document.getElementById('updatesList');
    if (list && Array.isArray(data.updates) && data.updates.length) {
      list.textContent = '';
      data.updates.forEach((u) => {
        const type = u.type === 'issue' ? 'issue' : 'new';
        list.appendChild(el('li', {}, [el('span', { class: 'tag ' + type, text: T.tags[type] }),
          el('span', { text: u[LANG] || u.ar || u.en || '' })]));
      });
    }
  })
  .catch(() => {
    document.querySelectorAll('[data-video]').forEach((card) => {
      const key = card.dataset.video;
      fillFrame(card.querySelector('.frame'), '', COLORS[key], CONFIG.profiles[key]);
    });
  });

/* ---------- news ticker: titles from content.json "updates", newest first ---------- */
function startTicker(items) {
  const bar = document.getElementById('ticker');
  const link = document.getElementById('tickerText');
  items = items.filter((u) => u[LANG] || u.ar || u.en);
  if (!bar || !items.length) return;
  let i = 0, paused = false;
  const show = () => {
    const u = items[i];
    link.textContent = u[LANG] || u.ar || u.en;
    link.href = u.link || '#updates';
    if (u.link && !u.link.startsWith('#')) { link.target = '_blank'; link.rel = 'noopener'; }
    else { link.removeAttribute('target'); link.removeAttribute('rel'); }
  };
  show();
  bar.hidden = false;
  if (items.length < 2) return;
  const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  bar.addEventListener('mouseenter', () => { paused = true; });
  bar.addEventListener('mouseleave', () => { paused = false; });
  bar.addEventListener('focusin', () => { paused = true; });
  bar.addEventListener('focusout', () => { paused = false; });
  setInterval(() => {
    if (paused) return;
    i = (i + 1) % items.length;
    if (still) { show(); return; }
    link.classList.add('fade');
    setTimeout(() => { show(); link.classList.remove('fade'); }, 350);
  }, 5000);
}

/* ---------- articles: newest 3 posts from the Blogger feed ---------- */
const BLOG_FEED = 'https://baderfpv.blogspot.com/feeds/posts/default?alt=json-in-script&max-results=3&callback=ggArticles';
// Articles with a full page on this site, newest first. Add new ones at the top.
// "blogger" is the path of the same post on Blogger, if it was published there too.
const SITE_ARTICLES = [
  { date: '2026-12-27', href: '/articles/sd-cards-fpv/', title: 'بطاقات الذاكرة لأجهزة FPV: أي بطاقة تناسب جهازك؟' },
  { date: '2026-12-27', href: '/articles/analog-dji-goggles/', title: 'تشغيل Analog على نظارات DJI: ما المتاح وما المخاطر؟',
    blogger: '/2026/12/analog-dji-goggles.html' }
];
// Some posts have no title in Blogger, so fall back to the first heading or the first line of the post.
function postTitle(e) {
  const t = ((e.title && e.title.$t) || '').trim();
  if (t) return t;
  const html = (e.content && e.content.$t) || (e.summary && e.summary.$t) || '';
  const doc = new DOMParser().parseFromString(html, 'text/html');
  const h = doc.querySelector('h1, h2, h3, h4');
  let text = ((h && h.textContent) || doc.body.textContent || '').replace(/\s+/g, ' ').trim();
  if (text.length > 90) text = text.slice(0, 88).replace(/\s+\S*$/, '') + '…';
  return text;
}
window.ggArticles = (data) => {
  const list = document.getElementById('artsList');
  const entries = (data && data.feed && data.feed.entry) || [];
  if (!list || !entries.length) return;
  const more = LANG === 'en' ? 'Read the article' : 'اقرأ المقال';
  const items = SITE_ARTICLES.slice();
  entries.forEach((e) => {
    const link = (e.link || []).find((l) => l.rel === 'alternate');
    if (!link) return;
    const title = postTitle(e), path = new URL(link.href).pathname;
    if (SITE_ARTICLES.some((s) => s.blogger === path || s.title === title)) return;
    items.push({ date: String((e.published && e.published.$t) || '').slice(0, 10), href: link.href, title, ext: true });
  });
  items.sort((x, y) => y.date.localeCompare(x.date));
  list.textContent = '';
  items.slice(0, 3).forEach((it) => {
    const attrs = { class: 'art', href: it.href };
    if (it.ext) { attrs.target = '_blank'; attrs.rel = 'noopener'; }
    list.appendChild(el('a', attrs, [
      el('span', { class: 'art-date', text: it.date }),
      el('b', { dir: 'rtl', text: it.title }),
      el('span', { class: 'art-more', text: more })
    ]));
  });
};
if (document.getElementById('artsList')) {
  const sc = document.createElement('script');
  sc.src = BLOG_FEED;
  sc.async = true;
  document.body.appendChild(sc);
}

/* ---------- assistant ---------- */
const fab = document.getElementById('chatFab');
const panel = document.getElementById('chatPanel');
const msgs = document.getElementById('chatMsgs');
const askForm = document.getElementById('chatForm');
function toggleChat(open) {
  panel.hidden = !open;
  fab.setAttribute('aria-expanded', String(open));
  if (open) askForm.elements.q.focus();
}
function answer(q) {
  const t = q.toLowerCase();
  for (const [re, key] of T.rules) if (re.test(t)) return T.answers[key];
  return T.fallback;
}
function ask(q) {
  q = q.trim();
  if (!q) return;
  msgs.appendChild(el('div', { class: 'msg me', text: q }));
  msgs.appendChild(el('div', { class: 'msg', text: answer(q) }));
  msgs.scrollTop = msgs.scrollHeight;
}
if (fab) {
  fab.addEventListener('click', () => toggleChat(panel.hidden));
  document.getElementById('chatClose').addEventListener('click', () => { toggleChat(false); fab.focus(); });
  document.querySelectorAll('.quick button').forEach((b) => b.addEventListener('click', () => ask(b.textContent)));
  askForm.addEventListener('submit', (e) => { e.preventDefault(); ask(askForm.elements.q.value); askForm.reset(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !panel.hidden) { toggleChat(false); fab.focus(); } });
}
