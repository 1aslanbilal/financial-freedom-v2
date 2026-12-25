import test from 'node:test';
import assert from 'node:assert/strict';
import { mockOlustur } from '../data/mock.js';
import { gelirDegisimi, gelirTusla } from '../lib/gelir.js';
import { kategoriOzeti } from '../lib/kategoriOzeti.js';
import { taksitOku } from '../lib/taksit.js';
import { yaklasanlar } from '../lib/yaklasan.js';
import { sutun, yilOzeti } from '../lib/yil.js';
import { bulunmaEki } from '../i18n/tr.js';

const BUGUN = '2026-12-25';
const bos = () => Array(12).fill(null);
const k = (tarih, tutar, kategori = 'Diğer', not = '') => ({ tarih, tutar, kategori, not, aciklama: '' });

test('2026 özeti taslaktaki rakamları verir', async () => {
  const v = await mockOlustur().yilVerisi(2026);
  const o = yilOzeti({ ...v, bugun: BUGUN });
  assert.deepEqual(o.aylar.map((a) => a.harcama), [37900, 36500, 42100, 43300, 40300, 43000, 77500, 44600, 39900, 46300, 45200, 72000]);
  assert.equal(o.birikim, 631400);
  assert.equal(Math.round(o.oran * 100), 53);
  assert.equal(Math.round(o.ortalama), 47383);
  assert.deepEqual([o.enCok.ay, o.enCok.birikim, o.enAz.ay, o.enAz.birikim], [2, 63500, 7, 22500]);
});

test('yıl toplamına yalnızca başlamış ve geliri girilmiş aylar girer', () => {
  const gelirler = bos();
  gelirler[0] = 100; gelirler[2] = 100; gelirler[5] = 1000;
  const kayitlar = [k('2027-01-05', 40), k('2027-02-05', 70), k('2027-03-05', 130), k('2027-06-05', 10)];
  const o = yilOzeti({ kayitlar, gelirler, yil: 2027, bugun: '2027-03-10' });
  assert.equal(o.birikim, 30); // 60 - 30; Şubat gelirsiz, Haziran başlamadı
  assert.equal(o.gelirsizAy, 1);
  assert.deepEqual([o.aylar[1].birikim, o.aylar[1].asan, o.aylar[1].oran], [null, null, null]);
  assert.equal(o.aylar[2].asan, 30);
  assert.equal(yilOzeti({ kayitlar, gelirler, yil: 2027, bugun: BUGUN }).gelecek, true);
  assert.equal(yilOzeti({ kayitlar, gelirler: bos(), yil: 2027, bugun: '2027-03-10' }).birikim, null);
});

test('sütun: geliri aşan bölüm ayrı, gelirsiz ayda eksi birikim yok', () => {
  assert.deepEqual(sutun({ harcama: 40, gelir: 100 }), { harcama: 40, birikim: 60, asan: 0 });
  assert.deepEqual(sutun({ harcama: 130, gelir: 100 }), { harcama: 100, birikim: 0, asan: 30 });
  assert.deepEqual(sutun({ harcama: 130, gelir: null }), { harcama: 130, birikim: 0, asan: 0 });
});

test('kategoriler: bütçesi 0 veya tanımsız olan aşıldı sayılmaz', () => {
  const o = kategoriOzeti({
    yil: 2026, ay: 12, bugun: BUGUN,
    butceler: [{ kategori: 'Ulaşım (Akbil/Benzin) ', tutar: 100 }, { kategori: 'Aile', tutar: 0 }, { kategori: 'Seyahat', tutar: 50 }],
    kayitlar: [k('2026-12-01', 150, 'Ulaşım'), k('2026-12-01', 900, 'Aile'), k('2026-12-01', 500, 'Evcil Hayvan'),
      k('2026-12-01', 50, 'Seyahat'), k('2026-11-01', 90, 'Ulaşım'), k('2026-11-01', 90, 'Giyim & Aksesuar')],
  });
  assert.deepEqual(o.map((x) => [x.sheet, x.durum]),
    [['Aile', 'butcesiz'], ['Evcil Hayvan', 'butcesiz'], ['Ulaşım', 'asan'], ['Seyahat', 'icinde']]);
  assert.equal(o[2].fark, 50);
  assert.equal(o[2].ortalama, 20);
  assert.equal(o[3].fark, 0);
});

test('nottan taksit sırası', () => {
  assert.deepEqual(taksitOku('Taksit 3/9 · #KSK1'), { no: 3, adet: 9 });
  assert.deepEqual(taksitOku('(1/9) Taksit'), { no: 1, adet: 9 });
  assert.deepEqual(taksitOku('hediye Taksit 2/3 · #AB12'), { no: 2, adet: 3 });
  assert.equal(taksitOku('1/2 kilo peynir'), null);
  assert.equal(taksitOku(''), null);
  assert.equal(taksitOku(undefined), null);
});

test('yaklaşan: bugünden sonraki bütün kayıtlar, yılı aşarak ve boş aylarla', () => {
  const y = yaklasanlar([k('2026-12-25', 1), k('2026-12-26', 2), k('2027-02-01', 4, 'Diğer', 'Taksit 2/3 · #A'), k('2027-02-03', 8.5)], BUGUN);
  assert.equal(y.toplam, 14.5);
  assert.deepEqual(y.aylar.map((a) => [a.yil, a.ay, a.toplam]), [[2026, 12, 2], [2027, 1, 0], [2027, 2, 12.5]]);
  assert.deepEqual(y.aylar[2].odemeler.map((o) => o.taksit), [{ no: 2, adet: 3 }, null]);
  assert.deepEqual(yaklasanlar([k('2026-12-25', 1)], BUGUN).aylar, []);
});

test('örnek veride ileri tarihli tek ödeme ve yılı aşan taksit var', async () => {
  const m = mockOlustur();
  const kayitlar = [...(await m.yilVerisi(2026)).kayitlar, ...(await m.yilVerisi(2027)).kayitlar];
  const hepsi = yaklasanlar(kayitlar, BUGUN).aylar.flatMap((a) => a.odemeler);
  assert.ok(hepsi.some((o) => o.taksit === null));
  assert.ok(hepsi.some((o) => o.taksit?.adet === 9 && o.tarih > '2027-07-01'));
});

test('bundan sonra hep: önceki aylar değişmez, farklı gelirler bildirilir', async () => {
  const gelirler = bos();
  gelirler[4] = 50; gelirler[5] = 60; gelirler[7] = 80; gelirler[8] = 100;
  assert.deepEqual(gelirDegisimi({ gelirler, ay: 6, sonrakiler: true, tutar: 100 }), { ilk: 6, son: 12, farkli: [8] });
  assert.deepEqual(gelirDegisimi({ gelirler, ay: 6, sonrakiler: false, tutar: 100 }), { ilk: 6, son: 6, farkli: [] });

  const m = mockOlustur();
  assert.deepEqual(await m.gelirKaydet({ yil: 2026, ay: 6, tutar: 90000, sonrakiler: true }), { success: true, adet: 7 });
  assert.deepEqual((await m.yilVerisi(2026)).gelirler, [...Array(5).fill(100000), ...Array(7).fill(90000)]);
  assert.equal((await m.yilVerisi(2027)).gelirler[0], 110000);
  await m.gelirKaydet({ yil: 2027, ay: 5, tutar: 1, sonrakiler: false });
  assert.deepEqual((await m.yilVerisi(2027)).gelirler.slice(3, 6), [null, 1, null]);
  assert.equal((await m.gelirKaydet({ yil: 2027, ay: 5, tutar: 0 })).success, false);
  assert.equal((await mockOlustur().yilVerisi(2026)).gelirler[5], 100000);
});

test('gelir tuşları ve bulunma eki', () => {
  assert.equal(gelirTusla('', '000'), '');
  assert.equal(gelirTusla('45', '000'), '45000');
  assert.equal(gelirTusla('12345678', '9'), '12345678');
  assert.equal(gelirTusla('1500.5', 'sil'), '1500.');
  assert.deepEqual([2026, 2027, 2030, 2033, 2040].map(bulunmaEki), ['da', 'de', 'da', 'te', 'ta']);
});
