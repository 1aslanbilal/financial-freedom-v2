import test from 'node:test';
import assert from 'node:assert/strict';
import { mockOlustur } from '../data/mock.js';
import { kalanAdi, sureAdi } from '../i18n/index.js';
import { acilDus, acilHarcamasi, acilHedefi } from '../lib/acil.js';
import { alimUygula } from '../lib/alim.js';
import { butceListesi, gelirDagilimi, kategoriGecmisi } from '../lib/butce.js';
import { ayKaldi, hedefDagit, ozgurluk, sonGelir, yillikGider } from '../lib/hedef.js';
import { kalanEkle, kalanOzeti } from '../lib/kalan.js';
import { odemeOzeti } from '../lib/odemeOzeti.js';
import { portfoyOzeti } from '../lib/portfoy.js';
import { yaklasanlar } from '../lib/yaklasan.js';

const BUGUN = '2027-01-02';
const HEDEFLER = [{ ad: 'Acil fon', hedef: 250000 }, { ad: 'Araba ', hedef: 400000 }, { ad: ' ', hedef: 5 }, { ad: 'Ev', hedef: 2000000 }];
const dagit = (ek) => hedefDagit({ hedefler: HEDEFLER, toplam: 420000, aylik: 40000, guncelleme: '2027-01-01', bugun: BUGUN, ...ek });
const harca = (tarih, tutar, ek = {}) => ({ tarih, tutar, kategori: 'Market & Gıda', odeme: 'Nakit', ...ek });

test('hedefler sırayla dolar, tarihler taslaktakiyle aynı', () => {
  const h = dagit();
  assert.deepEqual(h.map((x) => [x.ad, x.biriken, x.durum]), [['Acil fon', 250000, 'hazir'], ['Araba', 170000, 'doluyor'], ['Ev', 0, 'sirada']]);
  assert.deepEqual(h.map((x) => x.tarih), [null, { yil: 2027, ay: 6 }, { yil: 2031, ay: 8 }]);
  assert.equal(h[1].pay, 0.425);
});

test('hedef tarihi: gelir yoksa yok, geçmişe düşmez', () => {
  assert.equal(dagit({ aylik: null })[1].tarih, null);
  assert.deepEqual(dagit({ bugun: '2027-09-10' })[1].tarih, { yil: 2027, ay: 9 });
});

test('birikim girilmemişse Sheet’teki biriken kullanılır; hedef listesi boş olabilir', () => {
  const [h] = dagit({ toplam: null, hedefler: [{ ad: 'Ev', hedef: 100, biriken: 40 }] });
  assert.deepEqual([h.biriken, h.pay, h.tarih], [40, 0.4, null]);
  assert.deepEqual(dagit({ hedefler: undefined }), []);
});

test('özgürlük: 25 kat, %5 reel getiri, daha az harcayınca 2 yıl 7 ay erken', () => {
  const o = ozgurluk({ toplam: 420000, aylikGider: 40000, aylik: 40000, bugun: BUGUN });
  assert.deepEqual([o.gereken, o.pay, o.yeterAy, o.tarih.yil], [12000000, 0.035, 10.5, 2042]);
  const az = ozgurluk({ toplam: 420000, aylikGider: 35000, aylik: 45000, bugun: BUGUN });
  assert.equal(az.gereken, 10500000);
  assert.equal(sureAdi(o.ay - az.ay), '2 yıl 7 ay');
  assert.equal(ozgurluk({ toplam: 1, aylikGider: 0, aylik: 1, bugun: BUGUN }), null);
});

test('ay sayısı: getirisiz, ulaşılmış ve ulaşılamaz', () => {
  assert.equal(ayKaldi({ toplam: 100, gereken: 1000, aylik: 100, getiri: 0 }), 9);
  assert.equal(ayKaldi({ toplam: 10, gereken: 10, aylik: 0, getiri: 0 }), 0);
  assert.equal(ayKaldi({ toplam: 0, gereken: 10, aylik: 0, getiri: 0.05 }), null);
  assert.equal(ayKaldi({ toplam: 5, gereken: 10, aylik: 0, getiri: 0 }), null);
});

test('portföy: dönem tam aylar, getiri = değişim − biriken', () => {
  const varliklar = [{ tarih: '2026-12-03', fon: 100, hisse: 50, nakit: 0 }, { tarih: '2027-01-02', fon: 120, hisse: 60, nakit: 10 }];
  const kayitlar = [harca('2026-11-30', 99), harca('2026-12-01', 30), harca('2026-12-31', 40), harca('2027-01-01', 77)];
  const g = Array(12).fill(null);
  g[11] = 100;
  const o = portfoyOzeti({ varliklar, kayitlar, gelirler: { 2026: g } });
  assert.deepEqual([o.toplam, o.degisim, o.ay, o.biriken, o.getiri], [190, 40, { yil: 2026, ay: 12 }, 30, 10]);
  assert.equal(portfoyOzeti({ varliklar, kayitlar, gelirler: {} }).biriken, null);
  const ayni = portfoyOzeti({ varliklar: [{ tarih: '2027-01-01', fon: 1 }, { tarih: '2027-01-20', fon: 3 }], kayitlar, gelirler: {} });
  assert.deepEqual([ayni.toplam, ayni.degisim, ayni.ay], [3, 2, null]);
  assert.equal(portfoyOzeti({ varliklar: [], kayitlar, gelirler: {} }), null);
  assert.equal(portfoyOzeti({ varliklar: varliklar.slice(0, 1), kayitlar, gelirler: {} }).degisim, null);
});

test('hedef alımı: seçilen varlıktan başlar, kalanı diğerlerinden düşer, dolu hedef eksilirse bildirir', () => {
  const varliklar = [{ tarih: '2027-01-01', fon: 750, hisse: 450, nakit: 0 }];
  const hedefler = [{ ad: 'Acil fon', hedef: 500 }, { ad: 'Araba', hedef: 900 }, { ad: 'Ev', hedef: 4000 }];
  const al = (ek) => alimUygula({ varliklar, hedefler, ad: 'Araba', tutar: 1000, kaynak: 'fon', tarih: BUGUN, ...ek });
  assert.deepEqual(al().kayit, { tarih: BUGUN, alim: 1000, fon: 0, hisse: 200, nakit: 0 });
  assert.deepEqual([al().bozulan.ad, al().bozulan.biriken], ['Acil fon', 200]);
  assert.deepEqual([al({ tutar: 500, kaynak: 'hisse' }).kayit.fon, al({ tutar: 500 }).bozulan], [700, null]);
  assert.deepEqual([al({ tutar: 1201 }).gecerli, al({ tutar: 0 }).gecerli, al().gecerli], [false, false, true]);
  // Aynı gün ikinci alım ilkinin üstüne eklenir.
  assert.equal(al({ varliklar: [{ tarih: BUGUN, fon: 2000, hisse: 0, nakit: 0, alim: 300 }] }).kayit.alim, 1300);
});

test('acil fon açıklaması tanınır, benzerleri tanınmaz', () => {
  for (const a of ['Acil fon', 'ACİL FON tamir', 'ACIL FON', 'araba, acil fondan', 'acilfon']) assert.ok(acilHarcamasi(a), a);
  for (const a of ['', null, 'Acil servis', 'Fon alımı', 'vacil fon', 'acil durum']) assert.ok(!acilHarcamasi(a), String(a));
  assert.deepEqual(['Acil Fon Hedefi', 'ACIL FON', 'Acilim'].map(acilHedefi), [true, true, false]);
});

test('acil fon harcaması: son kayıttan sonra ve günü gelmişse düşer, önce nakitten', () => {
  const son = { tarih: '2027-01-02', fon: 100, hisse: 50, nakit: 30 };
  const k = (tarih, tutar, aciklama = 'Acil fon') => ({ tarih, tutar, aciklama });
  const kayitlar = [k('2027-01-02', 5), k('2027-01-03', 40.5), k('2027-01-10', 7), k('2027-01-04', 9, 'Migros')];
  assert.deepEqual(acilDus(son, kayitlar, '2027-01-05'), { guncel: { tarih: '2027-01-02', fon: 89.5, hisse: 50, nakit: 0 }, cekilen: 40.5 });
  assert.equal(acilDus(son, [k('2027-01-03', 999)], '2027-01-05').cekilen, 180);
  assert.equal(acilDus({ ...son, tarih: '2027-01-10' }, kayitlar, '2027-01-20').cekilen, 0);
});

test('acil fon harcaması yalnızca acil fon hedefini eksiltir, tarihler kayar', () => {
  const h = dagit({ toplam: 400000, cekilen: 20000 });
  assert.deepEqual(h.map((x) => x.biriken), [230000, 170000, 0]);
  assert.deepEqual(h.map((x) => x.tarih), [{ yil: 2027, ay: 1 }, { yil: 2027, ay: 7 }, { yil: 2031, ay: 9 }]);
  // Acil fona yetmeyen bölüm diğerlerinden eksilir.
  assert.deepEqual(dagit({ toplam: 120000, cekilen: 300000 }).map((x) => x.biriken), [0, 120000, 0]);
  // Acil fon listede yoksa toplam ne ise o dağıtılır.
  assert.deepEqual(dagit({ hedefler: [{ ad: 'Ev', hedef: 500000 }], toplam: 400000, cekilen: 20000 })[0].biriken, 400000);
});

test('alımdan önceki acil fon harcaması getiriyi şişirmez', () => {
  const o = portfoyOzeti({ gelirler: { 2027: Array(12).fill(100) }, kayitlar: [harca('2027-02-05', 20, { aciklama: 'Acil fon' })], varliklar: [
    { tarih: '2027-02-01', fon: 1000, hisse: 0, nakit: 0 }, { tarih: '2027-02-10', fon: 80, hisse: 0, nakit: 0, alim: 900 }, { tarih: '2027-03-01', fon: 190, hisse: 0, nakit: 0 }] });
  assert.deepEqual([o.degisim, o.biriken, o.getiri], [90, 80, 10]);
});

test('hedef alımı getiriyi ve değişimi bozmaz', () => {
  const g = Array(12).fill(100);
  const once = { tarih: '2027-02-01', fon: 1000, hisse: 0, nakit: 0 };
  const o = portfoyOzeti({ varliklar: [once, { tarih: '2027-03-01', fon: 210, hisse: 0, nakit: 0, alim: 900 }], kayitlar: [harca('2027-02-10', 40)], gelirler: { 2027: g } });
  assert.deepEqual([o.toplam, o.degisim, o.biriken, o.getiri], [210, 110, 60, 50]);
});

test('son gelir ve son 12 tam ay', () => {
  assert.equal(sonGelir({ 2026: Array(12).fill(5), 2027: [7, 8, ...Array(10).fill(null)] }), 8);
  assert.equal(sonGelir({ 2026: Array(12).fill(null) }), null);
  assert.equal(yillikGider([harca('2025-12-31', 1), harca('2026-01-01', 10), harca('2026-12-31', 20), harca('2027-01-01', 100)], BUGUN), 30);
});

test('ödeme yöntemleri: yıl başında önceki yılın ayları da gelir', () => {
  const o = odemeOzeti({ yil: 2027, ay: 1, kayitlar: [harca('2027-01-05', 75), harca('2027-01-06', 25, { odeme: 'Kredi Kartı' }), harca('2026-08-01', 9), harca('2026-07-31', 500), harca('2027-01-07', 0, { odeme: 'Çek ' })] });
  assert.deepEqual([o.toplam, o.aylar[0], o.yontemler.length], [100, { yil: 2026, ay: 8 }, 5]);
  assert.deepEqual([o.yontemler[0].id, o.yontemler[0].pay, o.yontemler[0].aylik], ['nakit', 0.75, [9, 0, 0, 0, 0, 75]]);
});

test('bütçe listesi: Aylık Bütçe’deki ad korunur, bütçesizler sonda', () => {
  const l = butceListesi({ kategoriler: ['Ulaşım', 'Ev & Teknoloji', 'Evcil Hayvan'], butceler: [{ kategori: 'Ulaşım (Akbil/Benzin)', tutar: 40 }, { kategori: 'Market & Gıda', tutar: 90 }] });
  assert.deepEqual(l.map((b) => [b.anahtar, b.sheet, b.tutar]), [['market', 'Market & Gıda', 90], ['ulasim', 'Ulaşım (Akbil/Benzin)', 40], ['ev', 'Ev & Teknoloji', 0], ['Evcil Hayvan', 'Evcil Hayvan', 0]]);
  const butceler = [{ tutar: 26000 }];
  assert.deepEqual(gelirDagilimi({ butceler, gelir: 80000, hedefOrani: 0.5 }), { butce: 26000, birikim: 40000, bosta: 14000 });
  assert.equal(gelirDagilimi({ butceler, gelir: 40000, hedefOrani: 0.5 }).bosta, -6000);
  assert.equal(gelirDagilimi({ butceler, gelir: null, hedefOrani: 0.5 }).birikim, null);
});

test('kategori geçmişi: içinde bulunulan ay sayılmaz, ortalama onluğa yuvarlanır', () => {
  const g = kategoriGecmisi({ anahtar: 'market', bugun: BUGUN, kayitlar: [harca('2026-07-01', 601), harca('2026-12-31', 600), harca('2027-01-01', 999), harca('2026-06-30', 999)] });
  assert.deepEqual([g.aylar[0], g.aylar.at(-1), g.ortalama], [{ yil: 2026, ay: 7, tutar: 601 }, { yil: 2026, ay: 12, tutar: 600 }, 210]);
  assert.equal(kategoriGecmisi({ anahtar: 'market', bugun: BUGUN, kayitlar: [] }).ortalama, null);
});

test('mock: bütçe, birikim ve hedef kaydı', async () => {
  const m = mockOlustur();
  assert.equal((await m.butceKaydet({ kategori: 'Ev & Teknoloji', tutar: 500 })).success, true);
  await m.varlikKaydet({ tarih: '2027-02-01', fon: 1, hisse: 2, nakit: 3 });
  await m.hedefKaydet({ hedefler: [{ ad: 'Tatil', hedef: 10 }], hedefOrani: 0.3 });
  const v = await m.yilVerisi(2027);
  assert.deepEqual([v.butceler.find((b) => b.kategori === 'Ev & Teknoloji').tutar, v.varliklar.at(-1).nakit, v.hedefler.length, v.hedefOrani], [500, 3, 1, 0.3]);
  assert.equal((await m.hedefKaydet({ hedefler: Array(7).fill({ ad: 'x', hedef: 1 }), hedefOrani: 0.3 })).success, false);
  assert.deepEqual(yaklasanlar([], BUGUN), { toplam: 0, aylar: [] });
});

test('biten aydan kalan: gelir eksi gider, acil fon harcaması katılmaz', () => {
  const g = [1000, 1000, 1000, ...Array(9).fill(null)];
  const son = { tarih: '2027-01-02', fon: 5000, hisse: 1000, nakit: 0 };
  const kayitlar = [harca('2027-01-10', 300), harca('2027-01-20', 50.5), harca('2027-01-25', 200, { aciklama: 'acil fon tamir' }), harca('2027-02-01', 90)];
  const k = (ek) => kalanOzeti({ varliklar: [son], kayitlar, gelirler: { 2027: g }, bugun: '2027-02-01', ...ek });
  assert.deepEqual(k(), { ilk: { yil: 2027, ay: 1 }, son: { yil: 2027, ay: 1 }, tutar: 649.5, eksikAy: null });
  assert.equal(k({ bugun: '2027-01-31' }), null);
  assert.equal(k({ varliklar: [] }), null);
  assert.equal(k({ varliklar: [son, { ...son, tarih: '2027-02-01' }] }), null);
  // Atlanan ay birlikte gelir; geliri eksik ay varsa tutar verilmez.
  assert.deepEqual([k({ bugun: '2027-03-05' }).tutar, k({ bugun: '2027-03-05' }).son.ay], [1559.5, 2]);
  assert.deepEqual(k({ bugun: '2027-05-01' }).eksikAy, { yil: 2027, ay: 4 });
  assert.equal(k({ kayitlar: [harca('2027-01-10', 1200)] }).tutar, -200);
  // Yıl geçişi
  assert.equal(kalanOzeti({ varliklar: [{ ...son, tarih: '2026-12-01' }], kayitlar: [harca('2026-12-31', 400)], gelirler: { 2026: Array(12).fill(1000) }, bugun: '2027-01-01' }).tutar, 600);
});

test('Aldım kaydı ayı kapatmaz, değerler de güncellendiyse kapatır', () => {
  const g = { 2027: Array(12).fill(1000) };
  const son = { tarih: '2027-01-02', fon: 5000, hisse: 0, nakit: 0 };
  const kayitlar = [harca('2027-01-10', 300), harca('2027-01-20', 200, { aciklama: 'acil fon' })];
  const k = (alim) => kalanOzeti({ varliklar: [son, { tarih: '2027-02-03', hisse: 0, nakit: 0, alim: 900, ...alim }], kayitlar, gelirler: g, bugun: '2027-02-05' });
  assert.equal(k({ fon: 3900 }).tutar, 700);
  assert.equal(k({ fon: 4600 }), null);
});

test('kalan nakde eklenir, eksik önce nakitten düşer', () => {
  const son = { tarih: '2027-01-02', fon: 500, hisse: 100, nakit: 50.25 };
  assert.deepEqual(kalanEkle(son, 100.5), { fon: 500, hisse: 100, nakit: 150.75 });
  assert.deepEqual(kalanEkle(son, -70.25), { fon: 480, hisse: 100, nakit: 0 });
  assert.deepEqual(kalanEkle(son, -9999), { fon: 0, hisse: 0, nakit: 0 });
  const ay = (ilk, sonAy, tutar) => kalanAdi({ ilk: { yil: 2026, ay: ilk }, son: { yil: 2026, ay: sonAy }, tutar });
  assert.deepEqual([ay(10, 10, 5), ay(9, 9, -5)], ['Ekimden kalan', 'Eylülde eksik']);
});
