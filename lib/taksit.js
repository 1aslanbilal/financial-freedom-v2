import { ayEkle } from './tarih.js';

export const EN_COK_TAKSIT = 36;
export const kurus = (tutar) => Math.round(tutar * 100);

/** Sunucuyla aynı hesap: kuruşlar aşağı yuvarlanır, fark son taksite eklenir. */
export function taksitTutarlari(tutar, adet) {
  const toplam = kurus(tutar);
  const aylik = Math.floor(toplam / adet);
  return { aylik: aylik / 100, son: (toplam - aylik * (adet - 1)) / 100 };
}

/** Toplam tutarı aylara böler. İlk taksit alışveriş tarihindedir. */
export function taksitBol(tutar, adet, tarih) {
  const { aylik, son } = taksitTutarlari(tutar, adet);
  return Array.from({ length: adet }, (_, i) => ({
    no: i + 1,
    tarih: ayEkle(tarih, i),
    tutar: i === adet - 1 ? son : aylik,
  }));
}

export const taksitNotu = (no, adet, kod) => `Taksit ${no}/${adet} · #${kod}`;

/** Nottan taksit sırası: "Taksit 3/9 · #KOD" ve eski "(3/9) Taksit". Taksit değilse null. */
export function taksitOku(not) {
  const m = /taksit\s*\(?(\d+)\s*\/\s*(\d+)|\(?(\d+)\s*\/\s*(\d+)\)?\s*taksit/i.exec(String(not ?? ''));
  if (!m) return null;
  const no = Number(m[1] ?? m[3]), adet = Number(m[2] ?? m[4]);
  return no >= 1 && adet >= 2 && no <= adet ? { no, adet } : null;
}
