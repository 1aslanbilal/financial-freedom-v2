import { kategoriBul } from './eslesme.js';
import { ayCoz, ayNo } from './portfoy.js';
import { tarihOku } from './tarih.js';
import { kurus } from './taksit.js';

const GECMIS_AY = 6;
export const kategoriAnahtari = (ad) => kategoriBul(ad)?.id ?? String(ad).trim();

/**
 * Kategorilerin aylık bütçeleri, çoktan aza; bütçesizler sonda.
 * sheet: bütçe kaydederken gönderilecek ad (Aylık Bütçe'deki yazılışı, yoksa kategori adı).
 */
export function butceListesi({ kategoriler, butceler }) {
  const m = new Map();
  for (const b of butceler) {
    const a = kategoriAnahtari(b.kategori);
    if (m.has(a)) m.get(a).tutar += b.tutar || 0;
    else m.set(a, { anahtar: a, sheet: b.kategori, tutar: b.tutar || 0 });
  }
  for (const k of kategoriler) {
    const a = kategoriAnahtari(k);
    if (!m.has(a)) m.set(a, { anahtar: a, sheet: k, tutar: 0 });
  }
  return [...m.values()].sort((x, y) => y.tutar - x.tutar);
}

/** Gelirin bütçe, birikim hedefi ve boşta kalan payı. bosta eksi olabilir. */
export function gelirDagilimi({ butceler, gelir, hedefOrani }) {
  const butceK = butceler.reduce((t, b) => t + kurus(b.tutar || 0), 0);
  if (!(gelir > 0)) return { butce: butceK / 100, birikim: null, bosta: null };
  const birikimK = Math.round(kurus(gelir) * hedefOrani);
  return { butce: butceK / 100, birikim: birikimK / 100, bosta: (kurus(gelir) - butceK - birikimK) / 100 };
}

/** Kategorinin bu aydan önceki altı tam ayı. ortalama onluğa yukarı yuvarlanır. */
export function kategoriGecmisi({ kayitlar, anahtar, bugun }) {
  const bu = ayNo(tarihOku(bugun)), ilk = bu - GECMIS_AY;
  const aylikK = Array(GECMIS_AY).fill(0);
  for (const k of kayitlar) {
    const n = ayNo(tarihOku(k.tarih));
    if (n >= ilk && n < bu && kategoriAnahtari(k.kategori) === anahtar) aylikK[n - ilk] += kurus(k.tutar);
  }
  const toplam = aylikK.reduce((a, b) => a + b, 0);
  return {
    aylar: aylikK.map((v, i) => ({ ...ayCoz(ilk + i), tutar: v / 100 })),
    ortalama: toplam > 0 ? Math.ceil(toplam / GECMIS_AY / 1000) * 10 : null,
  };
}
