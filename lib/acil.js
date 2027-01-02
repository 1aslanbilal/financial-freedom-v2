import { VARLIKLAR } from './portfoy.js';
import { kurus } from './taksit.js';

// "ACIL FON" Türkçe kurala göre "acıl fon" olur; noktasız yazılan da tanınsın.
const sade = (metin) => String(metin ?? '').toLocaleLowerCase('tr').replaceAll('ı', 'i');

/** Hedef adı acil fon mu: "Acil Fon Hedefi". */
export const acilHedefi = (ad) => /(^|[^\p{L}])(acil|emergency)(?!\p{L})/u.test(sade(ad));
/** Harcama açıklamasında "acil fon" geçiyor mu: "acil fondan tamir" de sayılır. */
export const acilHarcamasi = (aciklama) => /(^|[^\p{L}])(acil\s*fon|emergency\s*fund)/u.test(sade(aciklama));

/** sonra hariç, dahil dahil: bu aralıktaki acil fon harcamaları. */
export const acilToplami = (kayitlar, sonra, dahil) => kayitlar.reduce((t, k) =>
  (k.tarih > sonra && k.tarih <= dahil && acilHarcamasi(k.aciklama) ? t + kurus(k.tutar) : t), 0) / 100;

/**
 * Son birikim kaydından sonra, bugüne kadar girilen acil fon harcamaları düşülmüş kayıt.
 * Hiçbir yere yazılmaz; yeni birikim kaydı girilince hesap oradan başlar.
 * Önce nakitten, sonra fondan, sonra hisseden düşer; birikim sıfırın altına inmez.
 */
export function acilDus(son, kayitlar, bugun) {
  const varK = VARLIKLAR.reduce((t, a) => t + kurus(son[a] || 0), 0);
  const cekilenK = Math.max(0, Math.min(varK, kurus(acilToplami(kayitlar, son.tarih, bugun))));
  const guncel = { ...son };
  let kalanK = cekilenK;
  for (const a of ['nakit', 'fon', 'hisse']) {
    const dusenK = Math.min(kalanK, kurus(son[a] || 0));
    guncel[a] = (kurus(son[a] || 0) - dusenK) / 100;
    kalanK -= dusenK;
  }
  return { guncel, cekilen: cekilenK / 100 };
}
