/* Live Discord online count for the bar under the header. Stays hidden if Discord doesn't answer
   or fewer than MIN_ONLINE members are online. */
(function () {
  const MIN_ONLINE = 5;
  const el = document.querySelector('[data-discord]');
  if (!el) return;
  const en = document.documentElement.lang === 'en';
  fetch('https://discord.com/api/v10/invites/6UfnkrcX9v?with_counts=true')
    .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
    .then((d) => {
      const online = Number(d.approximate_presence_count);
      if (!(online >= MIN_ONLINE)) return;
      el.textContent = en ? `${online} online now` : `المتصلون الآن: ${online}`;
      el.hidden = false;
    })
    .catch(() => {});
})();
