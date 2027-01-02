// Önce ağ, olmazsa önbellek: yeni sürüm hemen gelir, çevrimdışıyken uygulama yine açılır.
const ONBELLEK = 'harcama-v2-kabuk-6';
const BEKLEME_MS = 3000;
const DOSYALAR = [
  './', 'manifest.webmanifest', 'tema.js', 'app.js', 'css/uygulama.css',
  'fonts/onest-latin.woff2', 'fonts/onest-latin-ext.woff2',
  'icons/ikon-180.png', 'icons/ikon-192.png', 'icons/ikon-512.png', 'icons/ikon-maske-512.png',
  'i18n/index.js', 'i18n/tr.js', 'i18n/en.js',
  'data/index.js', 'data/adres.js', 'data/depo.js', 'data/mock.js', 'data/api.js',
  'lib/acil.js', 'lib/alim.js', 'lib/anahtar.js', 'lib/yanit.js', 'lib/butce.js', 'lib/degisiklik.js', 'lib/eslesme.js', 'lib/gelir.js', 'lib/grafik.js', 'lib/hedef.js', 'lib/kalan.js', 'lib/kategoriOzeti.js', 'lib/odemeOzeti.js', 'lib/ozet.js', 'lib/portfoy.js', 'lib/taksit.js', 'lib/tarih.js', 'lib/tutar.js', 'lib/yaklasan.js', 'lib/yil.js',
  'ekran/ortak.js', 'ekran/anahtar.js', 'ekran/bekleyen.js', 'ekran/klavye.js', 'ekran/ekle.js', 'ekran/buay.js', 'ekran/ayarlar.js',
  'ekran/gelir.js', 'ekran/secici.js', 'ekran/kategoriler.js', 'ekran/alim.js', 'ekran/birikim.js', 'ekran/butce.js', 'ekran/cizim.js', 'ekran/deneme.js', 'ekran/hedefler.js', 'ekran/varlik.js', 'ekran/yil.js',
];

self.addEventListener('install', (e) => {
  self.skipWaiting();
  e.waitUntil(caches.open(ONBELLEK).then((c) => c.addAll(DOSYALAR.map((d) => new Request(d, { cache: 'reload' })))));
});

self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    // Aynı alan adında v1 de yaşıyor: yalnızca bu uygulamanın önbelleklerini sil.
    const adlar = await caches.keys();
    await Promise.all(adlar.filter((a) => a.startsWith('harcama-v2-') && a !== ONBELLEK).map((a) => caches.delete(a)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (e) => {
  const { request } = e;
  if (request.method !== 'GET' || !request.url.startsWith(self.registration.scope)) return;
  const anahtar = request.mode === 'navigate' ? self.registration.scope : request.url;
  const agdan = fetch(anahtar, { cache: 'no-cache' }).then(async (yanit) => {
    if (yanit.ok) await (await caches.open(ONBELLEK)).put(anahtar, yanit.clone());
    return yanit;
  });
  e.waitUntil(agdan.catch(() => {}));
  e.respondWith((async () => {
    const sure = new Promise((_, red) => setTimeout(() => red(new Error('zaman aşımı')), BEKLEME_MS));
    try {
      return await Promise.race([agdan, sure]);
    } catch {
      return (await (await caches.open(ONBELLEK)).match(anahtar)) ?? agdan;
    }
  })());
});
