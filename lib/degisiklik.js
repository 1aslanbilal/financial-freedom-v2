// Kaydedilen değişikliğin veriye işlenmesi. mock ve api aynısını kullanır.
import { kategoriAnahtari } from './butce.js';

/** tutar 0 ise kategorinin bütçesi kalkar. */
export function butceDegistir(butceler, kategori, tutar) {
  const a = kategoriAnahtari(kategori);
  const i = butceler.findIndex((b) => kategoriAnahtari(b.kategori) === a);
  return i < 0 ? [...butceler, { kategori, tutar }] : butceler.map((b, j) => (j === i ? { ...b, tutar } : b));
}

/** Aynı günün kaydı varsa yerine geçer; o gün yapılmış alım korunur. */
export function varlikEkle(varliklar, yeni) {
  const eski = (varliklar ?? []).find((v) => v.tarih === yeni.tarih);
  return [...(varliklar ?? []).filter((v) => v !== eski), { ...yeni, alim: yeni.alim ?? eski?.alim ?? 0 }]
    .sort((a, b) => a.tarih.localeCompare(b.tarih));
}
