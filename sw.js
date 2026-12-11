/* Belay 的 service worker：把应用存在 iPad 上，没网也能打开。
   每次发布新版本都要改 VERSION（随便改成新的日期加序号），iPad 才会发现有更新。 */
const VERSION = '2026-12-10-21';
const CACHE = 'belay-' + VERSION;
const FONTS = 'belay-fonts';
const SHELL = ['./', './index.html', './en.js', './manifest.json', './icons/icon.svg', './icons/apple-touch-icon.png', './icons/icon-192.png', './icons/icon-512.png'];
const FONT_CSS = 'https://fonts.googleapis.com/css2?family=Fredoka:wght@500;600&family=Orbitron:wght@600;700&family=Rajdhani:wght@600&family=Press+Start+2P&family=Inter:wght@400;500;600&family=Barlow+Condensed:wght@500;600&family=Ma+Shan+Zheng&family=Noto+Serif+SC:wght@400;600&display=swap';
// 中文字体被切成上百个小文件，太大，不预先下载；用到哪几块，打开时顺手存哪几块
const BIG_FONTS = /Noto Serif SC|Ma Shan Zheng/;

self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const c = await caches.open(CACHE);
    await c.addAll(SHELL.map(u => new Request(u, { cache: 'reload' })));
    await cacheFonts();
  })());
});

// 先下载英文和数字字体；没网就跳过，下次再说
async function cacheFonts() {
  try {
    const c = await caches.open(FONTS);
    if (await c.match(FONT_CSS, { ignoreVary: true })) return;
    const res = await fetch(FONT_CSS);
    if (!res.ok) return;
    const css = await res.clone().text();
    const urls = [];
    css.split('@font-face').forEach(block => {
      if (BIG_FONTS.test(block)) return;
      const m = block.match(/url\((https:\/\/fonts\.gstatic\.com[^)]+)\)/);
      if (m) urls.push(m[1]);
    });
    await Promise.all(urls.map(u => fetch(u, { mode: 'cors' }).then(r => r.ok && c.put(u, r)).catch(() => {})));
    await c.put(FONT_CSS, res);
  } catch (err) { /* 没网，下次再存 */ }
}

// 页面点"刷新"时才换成新版本，不会在用的时候突然变
self.addEventListener('message', e => { if (e.data === 'skipWaiting') self.skipWaiting(); });

self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(k => k.startsWith('belay-') && k !== CACHE && k !== FONTS).map(k => caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET') return;
  const u = new URL(r.url);
  if (u.origin === location.origin) {
    // 应用本身：先用存好的，没有再上网拿
    if (r.mode === 'navigate') {
      e.respondWith(caches.match('./index.html', { cacheName: CACHE }).then(x => x || fetch(r)));
    } else {
      e.respondWith(caches.match(r, { ignoreSearch: true }).then(x => x || fetch(r)));
    }
    return;
  }
  if (u.hostname === 'fonts.googleapis.com' || u.hostname === 'fonts.gstatic.com') {
    e.respondWith((async () => {
      const c = await caches.open(FONTS);
      const hit = await c.match(r, { ignoreVary: true });
      if (hit) return hit;
      const res = await fetch(r);
      if (res.ok || res.type === 'opaque') c.put(r, res.clone()).catch(() => {});
      return res;
    })());
  }
});
