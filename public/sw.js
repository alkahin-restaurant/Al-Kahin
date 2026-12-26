// بيخلي الموقع يفتح حتى لو النت قطع. ما بيحفظ أي طلبات أو بيانات دخول.
const CACHE = 'kahin-v1'
const HOME = new URL('./', self.location).href

// نحفظ الصفحة مع ملفاتها سوا، عشان ما نحفظ صفحة ناقصة
async function saveHome(res) {
  const c = await caches.open(CACHE)
  const html = await res.clone().text()
  const files = [...html.matchAll(/(?:src|href)="(\.\/[^"]+)"/g)].map(m => new URL(m[1], HOME).href)
  await Promise.all(files.map(async u => { if (!await c.match(u)) await c.add(u) }))
  await c.put(HOME, res)
  // امسح ملفات الكود القديمة بعد أي تحديث
  for (const req of await c.keys()) if (/\/assets\/[^/]+\.(js|css)$/.test(req.url) && !files.includes(req.url)) await c.delete(req)
}

self.addEventListener('install', e => e.waitUntil(
  fetch(HOME, { cache: 'no-cache' }).then(r => { if (!r.ok) throw new Error(r.status); return saveHome(r) }).then(() => self.skipWaiting())))

self.addEventListener('activate', e => e.waitUntil(
  caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('kahin-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())))

// الصفحة: من النت أولا، ولو النت بطيء (٤ ثواني) أو قاطع من المحفوظ
async function page(e) {
  const net = fetch(e.request)
  e.waitUntil(net.then(r => r.ok ? saveHome(r.clone()) : null).catch(() => {}))
  const saved = await caches.match(HOME)
  if (!saved) return net
  const slow = new Promise(ok => setTimeout(() => ok(saved), 4000))
  return Promise.race([net.then(r => r.ok ? r : saved, () => saved), slow])
}

// الملفات الثابتة: من المحفوظ أولا
async function cacheFirst(req) {
  const c = await caches.open(CACHE), hit = await c.match(req)
  if (hit) return hit
  const r = await fetch(req)
  if (r.ok || r.type === 'opaque') c.put(req, r.clone()).catch(() => {})
  return r
}

self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url)
  if (req.method !== 'GET' || req.headers.has('range') || url.pathname.endsWith('.mp4')) return
  const mine = url.origin === self.location.origin
  if (req.mode === 'navigate') {
    if (mine && [HOME, HOME + 'index.html'].includes(url.origin + url.pathname)) e.respondWith(page(e))
    return
  }
  if ((mine && url.href.startsWith(HOME) && !url.pathname.endsWith('/sw.js'))
    || /^fonts\.(googleapis|gstatic)\.com$/.test(url.hostname)
    || url.pathname.includes('/storage/v1/object/public/menu/')) e.respondWith(cacheFirst(req))
})
