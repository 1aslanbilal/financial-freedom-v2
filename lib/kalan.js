import { acilHarcamasi, acilToplami } from './acil.js';
import { ayCoz, ayGeliri, ayNo, giderToplami, VARLIKLAR, varlikToplami } from './portfoy.js';
import { tarihOku } from './tarih.js';
import { kurus } from './taksit.js';

// "Aldım" kaydı yalnızca hedefin tutarını düşer, ayı kapatmaz. Aynı gün değerler de güncellendiyse kapatır.
const yalnizAlim = (kayitlar, onceki, v) => v.alim > 0 && kurus(varlikToplami(v)) + kurus(v.alim)
  === kurus(varlikToplami(onceki)) - kurus(acilToplami(kayitlar, onceki.tarih, v.tarih));

/**
 * Son birikim güncellemesinden beri biten ayların gelir − gider toplamı.
 * Acil fon harcamaları katılmaz, çünkü birikimden zaten düşülür.
 * Biten ay veya birikim kaydı yoksa null. Geliri girilmemiş ilk ay varsa eksikAy odur ve tutar null'dır.
 */
export function kalanOzeti({ varliklar, kayitlar, gelirler, bugun }) {
  if (!varliklar?.length) return null;
  let i = varliklar.length - 1;
  while (i > 0 && yalnizAlim(kayitlar, varliklar[i - 1], varliklar[i])) i--;
  const ilkN = ayNo(tarihOku(varliklar[i].tarih)), bitis = ayNo(tarihOku(bugun));
  if (bitis <= ilkN) return null;
  const aylar = Array.from({ length: bitis - ilkN }, (_, j) => ilkN + j);
  const ozet = { ilk: ayCoz(ilkN), son: ayCoz(bitis - 1), tutar: null, eksikAy: null };
  const eksik = aylar.find((n) => ayGeliri(gelirler, n) === null);
  if (eksik !== undefined) return { ...ozet, eksikAy: ayCoz(eksik) };
  const gelirK = aylar.reduce((t, n) => t + kurus(ayGeliri(gelirler, n)), 0);
  const gider = giderToplami(kayitlar.filter((k) => !acilHarcamasi(k.aciklama)), ilkN, bitis);
  return { ...ozet, tutar: (gelirK - kurus(gider)) / 100 };
}

/** Kalan tutar nakde eklenir. Eksik tutar önce nakitten, yetmezse fon ve hisseden düşer, sıfırın altına inmez. */
export function kalanEkle(son, tutar) {
  const sonuc = Object.fromEntries(VARLIKLAR.map((a) => [a, son[a] || 0]));
  if (tutar >= 0) return { ...sonuc, nakit: (kurus(sonuc.nakit) + kurus(tutar)) / 100 };
  let kalanK = kurus(-tutar);
  for (const a of ['nakit', 'fon', 'hisse']) {
    const dusenK = Math.min(kalanK, kurus(sonuc[a]));
    sonuc[a] = (kurus(sonuc[a]) - dusenK) / 100;
    kalanK -= dusenK;
  }
  return sonuc;
}
