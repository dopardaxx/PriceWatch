// App shell cache + push notifications for Price Watch. Prices are never cached.
const PREFIX = 'pricewatch-', CACHE = PREFIX + 'v10';
const SHELL = ['./', 'index.html', 'base.css', 'watch.css', 'secure.js', 'import.js', 'app.js', 'worker/watch-worker.js', 'manifest.webmanifest', 'icons/icon.svg', 'icons/icon-192.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  // only our own old caches: Port Monitor shares this origin
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith(PREFIX) && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  e.respondWith(
    // GitHub Pages lets browsers reuse files for 10 minutes; always check, so fixes arrive at once
    fetch(url.href, { cache: 'no-cache' }).then(res => {
      if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(url.origin + url.pathname, copy)); }
      return res;
    }).catch(() => caches.open(CACHE).then(async c => (await c.match(e.request, { ignoreSearch: true })) || (e.request.mode === 'navigate' ? c.match('index.html') : Response.error())))
  );
});

// "🟢 Buy NVDA (locked) 141.83" -> label and price
const lines = body => String(body || '').split('\n').map(l => /^\S+ (?:Buy|Sell|Observe) (.+) [\d.,]+$/u.exec(l)).filter(Boolean).map(m => ({ label: m[1] }));
// alerts are kept for the app, which shows what is new after unlocking
function saveAlert(a) {
  return new Promise((ok, no) => {
    const r = indexedDB.open('pricewatch', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('alerts', { keyPath: 'id', autoIncrement: true });
    r.onerror = () => no(r.error);
    r.onsuccess = () => { const t = r.result.transaction('alerts', 'readwrite'); t.objectStore('alerts').add(a); t.oncomplete = () => { r.result.close(); ok(); }; t.onerror = () => no(t.error); };
  });
}
self.addEventListener('push', e => {
  let d = {};
  try { d = e.data.json(); } catch { /* show a generic message */ }
  // a grouped message: put the names in the title, that is what shows on a locked phone
  const names = d.tag === 'many' ? [...new Set(lines(d.body).map(l => l.label.replace(/ \(.*\)$/, '')))] : [];
  const title = names.length ? `ถึงเป้า: ${names.slice(0, 4).join(', ')}${names.length > 4 ? ' และอื่นๆ' : ''}` : d.title || 'Price Watch';
  e.waitUntil(Promise.all([
    self.registration.showNotification(title, { body: d.body || 'มีราคาถึงเป้า', tag: d.tag, renotify: !!d.tag, icon: 'icons/icon-192.png', data: { symbol: d.symbol || '' } }),
    d.tag === 'test' ? null : saveAlert({ at: Date.now(), symbol: d.symbol || '', labels: lines(d.body).map(l => l.label), title: d.title || '', body: d.body || '' }).catch(() => {}),
  ]));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const symbol = e.notification.data && e.notification.data.symbol;
  e.waitUntil((async () => {
    const wins = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    const w = wins.find(c => c.url.startsWith(self.registration.scope));
    if (w) { await w.focus(); w.postMessage({ open: symbol, alert: true }); return; }
    await self.clients.openWindow(self.registration.scope + (symbol ? '#t=' + encodeURIComponent(symbol) : ''));
  })());
});
