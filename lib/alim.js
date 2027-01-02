import { hedefDagit } from './hedef.js';
import { VARLIKLAR, varlikToplami } from './portfoy.js';
import { kurus } from './taksit.js';

/**
 * Hedefin alınması: tutar önce seçilen varlıktan, yetmezse diğerlerinden düşer.
 * kayit: o günün yeni birikim kaydı. alim, aynı gün alınan hedeflerin toplamıdır;
 * istek yinelenirse iki kez düşmesin diye bütün değerler son halleriyle gider.
 * bozulan: bu alımdan sonra eksik kalan, şimdi dolu hedef (yoksa null).
 */
export function alimUygula({ varliklar, hedefler, ad, tutar, kaynak, tarih }) {
  const son = varliklar.at(-1), toplam = varlikToplami(son);
  const yetersiz = tutar > toplam;
  let kalanK = kurus(Math.min(tutar, toplam));
  const kayit = { tarih, alim: (kurus(tutar) + kurus(son.tarih === tarih ? son.alim ?? 0 : 0)) / 100 };
  for (const a of [kaynak, ...VARLIKLAR.filter((x) => x !== kaynak)]) {
    const dusenK = Math.min(kalanK, kurus(son[a] || 0));
    kayit[a] = (kurus(son[a] || 0) - dusenK) / 100;
    kalanK -= dusenK;
  }
  const dagit = (liste, t) => hedefDagit({ hedefler: liste, toplam: t, aylik: null });
  const dolu = new Set(dagit(hedefler, toplam).filter((h) => h.durum === 'hazir').map((h) => h.ad));
  const bozulan = dagit(hedefCikar(hedefler, ad), toplam - Math.min(tutar, toplam)).find((h) => h.durum !== 'hazir' && dolu.has(h.ad)) ?? null;
  return { kayit, yetersiz, gecerli: tutar > 0 && !yetersiz, bozulan };
}

/** Adı verilen ilk hedefi çıkarır. */
export function hedefCikar(hedefler, ad) {
  const i = hedefler.findIndex((h) => String(h.ad).trim() === ad);
  return hedefler.filter((_, j) => j !== i);
}
