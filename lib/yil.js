import { tarihOku } from './tarih.js';
import { kurus } from './taksit.js';

/**
 * Yıllık özet. Yıl toplamına yalnızca başlamış ve geliri girilmiş aylar girer.
 * Geliri girilmemiş ayda birikim, aşan ve oran null'dır.
 */
export function yilOzeti({ kayitlar, gelirler, yil, bugun }) {
  const harcamaK = Array(12).fill(0);
  for (const k of kayitlar) {
    const t = tarihOku(k.tarih);
    if (t.yil === yil) harcamaK[t.ay - 1] += kurus(k.tutar);
  }
  const b = tarihOku(bugun);
  const aylar = harcamaK.map((h, i) => {
    const gelirVar = gelirler[i] !== null && gelirler[i] !== undefined;
    const g = gelirVar ? kurus(gelirler[i]) : null;
    return {
      ay: i + 1,
      basladi: yil < b.yil || (yil === b.yil && i + 1 <= b.ay),
      harcama: h / 100,
      gelir: gelirVar ? g / 100 : null,
      birikim: gelirVar ? (g - h) / 100 : null,
      asan: gelirVar ? Math.max(0, h - g) / 100 : null,
      oran: gelirVar && g > 0 ? (g - h) / g : null,
    };
  });

  const topla = (liste, alan) => liste.reduce((t, a) => t + kurus(a[alan]), 0) / 100;
  const baslayan = aylar.filter((a) => a.basladi);
  const sayilan = baslayan.filter((a) => a.gelir !== null);
  const harcanan = baslayan.filter((a) => a.harcama > 0);
  const gelir = topla(sayilan, 'gelir');
  const birikim = topla(sayilan, 'birikim');
  const sirali = [...sayilan].sort((x, y) => y.birikim - x.birikim);
  return {
    aylar,
    gelecek: baslayan.length === 0,
    harcama: topla(baslayan.length ? baslayan : aylar, 'harcama'),
    gelir: sayilan.length ? gelir : null,
    birikim: sayilan.length ? birikim : null,
    oran: gelir > 0 ? birikim / gelir : null,
    gelirsizAy: harcanan.filter((a) => a.gelir === null).length,
    ortalama: harcanan.length ? Math.round((topla(harcanan, 'harcama') * 100) / harcanan.length) / 100 : null,
    enCok: sirali.length > 1 ? sirali[0] : null,
    enAz: sirali.length > 1 ? sirali.at(-1) : null,
  };
}

/**
 * Bir sütunun parçaları. Harcama gelire kadar mavi, geliri aşan bölüm turuncu,
 * kalan gelir yeşildir. Gelir girilmemişse yalnızca harcama vardır.
 */
export function sutun({ harcama, gelir }) {
  if (gelir === null) return { harcama, birikim: 0, asan: 0 };
  return {
    harcama: Math.min(harcama, gelir),
    birikim: Math.max(0, gelir - harcama),
    asan: Math.max(0, harcama - gelir),
  };
}
