/* Сервис-воркер: офлайн для сайта, агента, программы и демо. Версию кэша менять при каждой публикации. */
const VER = 'sk-v10';
const CORE = ["./","index.html","app.js","data/menu.js","pwa.js","manifest.webmanifest","img/blueprints/plan-top.svg","img/blueprints/haccp-zones.svg","img/blueprints/side-elevation.svg","img/blueprints/rear-section.svg","img/blueprints/staff-roles.svg","constructor/index.html","constructor/constructor.js","constructor/catalog.js","constructor/view3d.js","constructor/drawings.js","ttk/index.html","ttk/ttk.js","ttk/data.js","img/blueprints/section-long.svg","img/blueprints/plan-coffee.svg","img/blueprints/plan-asia.svg","img/scenes/scene-street.svg","img/scenes/scene-event.svg","img/scenes/scene-park.svg","img/scenes/liveries.svg","icons/icon-192.png","icons/icon-512.png","icons/apple-touch-icon.png","icons/maskable-512.png"];
const PAGE_FALLBACK = 'index.html';

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VER).then((c) => Promise.all(CORE.map((u) => c.add(new Request(u, { cache: 'reload' })).catch(() => null)))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== VER).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('message', (e) => { if (e.data === 'skipWaiting') self.skipWaiting(); });

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (req.headers.has('range') || /\.(mp4|webm)$/i.test(url.pathname)) return; // видео не кэшируем
  const same = url.origin === location.origin;
  const fonts = /fonts\.(googleapis|gstatic)\.com$/.test(url.hostname);
  if (!same && !fonts) return;
  if (req.mode === 'navigate') {
    // страницы: сначала сеть, при отсутствии сети — кэш
    e.respondWith(fetch(req).then((r) => { const cp = r.clone(); caches.open(VER).then((c) => c.put(req, cp)); return r; })
      .catch(() => caches.match(req, { ignoreSearch: true }).then((r) => r || caches.match(new URL(url.pathname.endsWith('/') ? url.pathname + 'index.html' : url.pathname, location.origin).href) || caches.match(PAGE_FALLBACK))));
    return;
  }
  // ресурсы: из кэша сразу, в фоне обновляем
  e.respondWith(caches.match(req).then((hit) => {
    const net = fetch(req).then((r) => { if (r && (r.ok || r.type === 'opaque')) { const cp = r.clone(); caches.open(VER).then((c) => c.put(req, cp)); } return r; }).catch(() => hit);
    return hit || net;
  }));
});
