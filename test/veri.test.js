import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { mockOlustur } from '../data/mock.js';
import { bellekDepo } from '../araclar/bellek-depo.js';
import { apiOlustur } from '../data/api.js';
import { ayOzeti } from '../lib/ozet.js';
import { kategoriBul, KATEGORILER, ODEMELER } from '../lib/eslesme.js';
import metinler, { iyelikEki } from '../i18n/tr.js';
import { gunAdi, kategoriEtiketi, para, yazilanTutar, yuzde } from '../i18n/index.js';

const kok = new URL('../', import.meta.url);
const oku = (d) => readFileSync(new URL(d, kok), 'utf8');
const ozet = async (m, yil, ay) => {
  const v = await m.yilVerisi(yil);
  return ayOzeti({ ...v, gelir: v.gelirler[ay - 1], ay, bugun: '2026-12-25' });
};

test('Aralık 2026 taslaktaki rakamları verir', async () => {
  const o = await ozet(mockOlustur(), 2026, 12);
  assert.equal(o.toplam, 72000);
  assert.equal(o.butce, 60000);
  assert.equal(o.asimGunu, 16);
  assert.equal(o.birikim.tutar, 28000);
  assert.equal(o.onlarsiz, 40000);
  assert.deepEqual(o.sonHareketler.map((k) => k.aciklama), ['Restoran', 'Kozmetik', 'Fırın']);
  // Bugüne kadarki çizgi taslaktakiyle gün gün aynı.
  assert.deepEqual(o.biriken.slice(0, 24), [3000, 3800, 5200, 6000, 8100, 9500, 11000, 19000, 19400, 21000, 38000, 38600,
    41000, 41500, 54000, 61000, 61500, 62000, 63800, 65500, 67000, 68400, 69100, 70000]);
});

test('örnek veri: üç yıl, yılı aşan taksit, boş gelirler', async () => {
  const m = mockOlustur();
  const a = await m.yilVerisi(2026), b = await m.yilVerisi(2027);
  assert.deepEqual(a.yillar, [2025, 2026, 2027]);
  const kasko = [...a.kayitlar, ...b.kayitlar].filter((k) => k.aciklama === 'Kasko');
  assert.equal(kasko.length, 9);
  assert.equal(kasko[0].tarih, '2026-11-30');
  assert.equal(kasko[3].tarih, '2027-02-28');
  assert.equal(kasko[8].tarih, '2027-07-30');
  assert.equal(b.gelirler[4], null);
  assert.equal((await ozet(m, 2027, 5)).birikim, null);
});

test('mock kaydet: taksite böler, aynı rid iki kez yazılmaz', async () => {
  const m = mockOlustur();
  const kayit = { rid: 'abcd-1', tarih: '2026-12-31', aciklama: 'Deneme', kategori: 'Ev & Teknoloji', tutar: 100, odeme: 'Kredi Kartı', not: '', taksit: 3 };
  assert.deepEqual(await m.kaydet(kayit), { success: true, mesaj: 'Kaydedildi', adet: 3, tekrar: false });
  assert.equal((await m.kaydet(kayit)).tekrar, true);
  const y = (await m.yilVerisi(2027)).kayitlar.filter((k) => k.aciklama === 'Deneme');
  assert.deepEqual(y.map((k) => [k.tarih, k.tutar, k.not]),
    [['2027-01-31', 33.33, 'Taksit 2/3 · #ABCD'], ['2027-02-28', 33.34, 'Taksit 3/3 · #ABCD']]);
  assert.equal((await m.kaydet({ ...kayit, rid: 'x', odeme: 'Nakit' })).success, false);
  assert.equal((await m.kaydet({ ...kayit, rid: 'y', taksit: 37 })).success, false);
});

test('api, örnek sağlayıcının bütün işlevlerini taşır', async () => {
  const api = apiOlustur({ depo: bellekDepo(), adres: '' }), m = mockOlustur();
  for (const [ad, deger] of Object.entries(m)) assert.equal(typeof api[ad], typeof deger, ad);
  assert.deepEqual(Object.keys(api.durum()).sort(), Object.keys(m.durum()).sort());
  await assert.rejects(api.yilVerisi(2026));
  assert.equal((await m.gelirKaydet({ yil: 2026, ay: 3, tutar: null, sonrakiler: false })).success, true);
  assert.deepEqual((await m.yilVerisi(2026)).gelirler.slice(1, 4), [100000, null, 100000]);
});

test('kategori eşlemesi', () => {
  assert.equal(kategoriBul('Ulaşım (Akbil/Benzin) ').id, 'ulasim');
  assert.equal(kategoriBul('Diğer Zorunlu').id, 'diger');
  assert.equal(kategoriBul('Abonelikler (Dizi, Müzik)').id, 'abonelik');
  assert.equal(kategoriEtiketi('Evcil Hayvan '), 'Evcil Hayvan');
  assert.equal(new Set(KATEGORILER.map((k) => k.id)).size, 17);
});

test('biçimler', () => {
  assert.equal(para(72000), '72.000 ₺');
  assert.equal(para(3333.3), '3.333,30 ₺');
  assert.equal(yazilanTutar('1234.5'), '1.234,5 ₺');
  assert.equal(yazilanTutar(''), '0 ₺');
  assert.equal(yuzde(0.28), '%28');
  assert.match(gunAdi('2020-02-05'), /^5 Şubat 2020$/);
  assert.deepEqual([28, 30, 56, 40, 50, 100, 3, 0].map(iyelikEki), ['i', 'u', 'sı', 'ı', 'si', 'ü', 'ü', 'ı']);
});

test('kullanılan bütün metin anahtarları tr.js içinde', () => {
  for (const x of [...KATEGORILER, ...ODEMELER]) assert.ok(metinler[x.etiket], x.etiket);
  for (const k of KATEGORILER) assert.ok(metinler[`ornekAciklama.${k.id}`], k.id);
  for (const k of KATEGORILER) assert.ok(metinler[`kisayol.${k.id}`], k.id);
  for (const o of ODEMELER) assert.ok(metinler[`odemeKisa.${o.id}`], o.id);
  for (const d of ['app.js', 'i18n/index.js', ...readdirSync(new URL('ekran/', kok)).map((f) => `ekran/${f}`)]) {
    for (const [, a] of oku(d).matchAll(/\bt\('([\w.]+)'/g)) assert.ok(metinler[a], `${d}: ${a}`);
  }
});

test('service worker listesi dosyalarla aynı', () => {
  const liste = [...oku('sw.js').match(/DOSYALAR = \[([\s\S]*?)\];/)[1].matchAll(/'([^']+)'/g)].map((m) => m[1]);
  for (const d of liste) assert.ok(existsSync(new URL(d, kok)), d);
  for (const klasor of ['lib', 'data', 'i18n', 'ekran', 'css', 'icons']) {
    for (const f of readdirSync(new URL(`${klasor}/`, kok)).filter((f) => f !== 'logo.svg')) assert.ok(liste.includes(`${klasor}/${f}`), `${klasor}/${f}`);
  }
});
