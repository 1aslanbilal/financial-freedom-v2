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
