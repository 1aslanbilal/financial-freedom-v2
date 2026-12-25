import test from 'node:test';
import assert from 'node:assert/strict';
import { ayEkle, ayKaydir, dun, gunSayisi } from '../lib/tarih.js';
import { taksitBol, taksitNotu, taksitTutarlari } from '../lib/taksit.js';
import { tusla } from '../lib/tutar.js';
import { ayOzeti } from '../lib/ozet.js';
import { butcedenBol, grafikHesapla, izgaraAdimi } from '../lib/grafik.js';

test('ay sonu taşarsa ayın son günü', () => {
  assert.equal(ayEkle('2027-01-31', 1), '2027-02-28');
  assert.equal(ayEkle('2028-01-31', 1), '2028-02-29');
  assert.equal(ayEkle('2027-01-31', 3), '2027-04-30');
});

test('yıl geçişi', () => {
  assert.equal(ayEkle('2026-12-15', 1), '2027-01-15');
  assert.equal(ayEkle('2026-11-30', 14), '2028-01-30');
  assert.deepEqual(ayKaydir(2027, 1, -1), { yil: 2026, ay: 12 });
  assert.deepEqual(ayKaydir(2026, 12, 1), { yil: 2027, ay: 1 });
  assert.equal(dun('2027-01-01'), '2026-12-31');
  assert.equal(dun('2028-03-01'), '2028-02-29');
  assert.equal(gunSayisi(2027, 2), 28);
});

test('kuruşlar aşağı yuvarlanır, fark son taksitte', () => {
  assert.deepEqual(taksitTutarlari(10000, 3), { aylik: 3333.33, son: 3333.34 });
  assert.deepEqual(taksitTutarlari(1200, 12), { aylik: 100, son: 100 });
  assert.deepEqual(taksitTutarlari(100, 9), { aylik: 11.11, son: 11.12 });
});

test('taksitlerin toplamı her zaman girilen tutar', () => {
  for (const tutar of [0.37, 19.99, 370, 1234.56, 999999.99]) {
    for (let n = 2; n <= 36; n++) {
      const t = taksitBol(tutar, n, '2026-10-31').reduce((a, p) => a + Math.round(p.tutar * 100), 0);
      assert.equal(t, Math.round(tutar * 100));
    }
  }
});

test('kısa aydan sonra taksit asıl güne döner', () => {
  assert.deepEqual(taksitBol(400, 4, '2026-12-31').map((p) => p.tarih),
    ['2026-12-31', '2027-01-31', '2027-02-28', '2027-03-31']);
  assert.equal(taksitNotu(2, 9, 'AB12'), 'Taksit 2/9 · #AB12');
});

test('tuş takımı', () => {
  const yaz = (tuslar) => tuslar.reduce((m, k) => tusla(m, k), '');
  assert.equal(yaz(['0', '0', '5']), '5');
  assert.equal(yaz(['.', '5', '0', '9']), '0.50');
  assert.equal(yaz(['1', '.', '.', '2']), '1.2');
  assert.equal(yaz([...'123456789']), '12345678');
  assert.equal(yaz(['1', '2', 'sil', 'sil', 'sil']), '');
});

const k = (tarih, tutar, aciklama = '') => ({ tarih, tutar, aciklama });
const temel = { butceler: [{ tutar: 100 }], gelir: 1000, hedefOrani: 0.5, yil: 2026, ay: 12, bugun: '2026-12-10' };

test('ay toplamı: ay sınırı, kuruş ve ileri tarihli ödeme', () => {
  const o = ayOzeti({ ...temel, kayitlar: [k('2026-11-30', 999), k('2026-12-01', 0.1), k('2026-12-05', 0.2), k('2026-12-31', 150), k('2027-12-01', 999)] });
  assert.equal(o.toplam, 150.3);
  assert.equal(o.butceFarki, 50.3);
  assert.equal(o.asimGunu, 31);
  assert.equal(o.gecenGun, 10);
  assert.deepEqual(o.sonHareketler.map((x) => x.tutar), [0.2, 0.1]);
  assert.equal(o.birikim.tutar, 849.7);
  assert.equal(o.birikim.hedef, 500);
});

test('bütçeye tam eşitlik aşım değildir', () => {
  const o = ayOzeti({ ...temel, kayitlar: [k('2026-12-01', 100)] });
  assert.equal(o.asimGunu, null);
  assert.equal(o.butceFarki, 0);
});

test('geliri girilmemiş ayda birikim yok, 0 gelir ise girilmiş sayılır', () => {
  assert.equal(ayOzeti({ ...temel, gelir: null, kayitlar: [k('2026-12-01', 50)] }).birikim, null);
  const sifir = ayOzeti({ ...temel, gelir: 0, kayitlar: [k('2026-12-01', 50)] }).birikim;
  assert.equal(sifir.tutar, -50);
  assert.equal(sifir.oran, null);
});

test('dönem: geçmiş, şimdi, gelecek', () => {
  const d = (yil, ay) => ayOzeti({ ...temel, kayitlar: [], yil, ay });
  assert.equal(d(2026, 11).donem, 'gecmis');
  assert.equal(d(2026, 11).gecenGun, 30);
  assert.equal(d(2026, 12).donem, 'simdi');
  assert.equal(d(2027, 1).donem, 'gelecek');
  assert.equal(d(2027, 1).gecenGun, 0);
});

test('grafik: ızgara adımı ve bütçe kesişimi', () => {
  assert.equal(izgaraAdimi(76000), 20000);
  assert.equal(izgaraAdimi(4), 1);
  const b = butcedenBol([[0, 100], [10, 0]], 50);
  assert.deepEqual(b.alt.at(-1), [5, 50]);
  assert.deepEqual(b.ust[0], [5, 50]);
  // Boş ay ve bütçesiz ay hata vermez.
  for (const gecenGun of [0, 1, 31]) {
    const g = grafikHesapla({ biriken: Array(31).fill(0), butce: 0, gecenGun, gunler: 31 });
    assert.equal(g.asimX, null);
    assert.equal(g.plan.alt.length, 0);
  }
});
