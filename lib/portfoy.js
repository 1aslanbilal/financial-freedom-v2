import { acilToplami } from './acil.js';
import { tarihOku } from './tarih.js';
import { kurus } from './taksit.js';

export const VARLIKLAR = ['fon', 'hisse', 'nakit'];

/** Ayları toplayıp çıkarmak için sıra numarası. */
export const ayNo = ({ yil, ay }) => yil * 12 + ay - 1;
export const ayCoz = (n) => ({ yil: Math.floor(n / 12), ay: (n % 12) + 1 });

const varlikK = (v) => VARLIKLAR.reduce((t, a) => t + kurus(v[a] || 0), 0);
export const varlikToplami = (v) => varlikK(v) / 100;

/** İlk ay dahil, son ay hariç. */
export const giderToplami = (kayitlar, ilk, son) => kayitlar.reduce((t, k) => {
  const n = ayNo(tarihOku(k.tarih));
  return n >= ilk && n < son ? t + kurus(k.tutar) : t;
}, 0) / 100;

/** gelirler: { yil: [12 öğe] }. Girilmemiş ay null. */
export const ayGeliri = (gelirler, n) => {
  const { yil, ay } = ayCoz(n);
  return gelirler[yil]?.[ay - 1] ?? null;
};

/** Aydaki gelir eksi gider, geliri girilmemişse null. */
export function ayBirikimi({ kayitlar, gelirler }, n) {
  const g = ayGeliri(gelirler, n);
  return g === null ? null : (kurus(g) - kurus(giderToplami(kayitlar, n, n + 1))) / 100;
}

/**
 * Son birikim kaydı ve bir öncekine göre değişimi. Sheet'teki Varlıklar sekmesiyle
 * aynı hesap: dönem, önceki kaydın ayından son kaydın ayına kadar olan tam aylardır.
 * degisim, bu arada alınan hedeflerin tutarı eklenmiş halidir: alım zarar gibi görünmez.
 * ay: kapanan son ay. İki kayıt aynı aydaysa ay, biriken ve getiri null'dır.
 * Hiç kayıt yoksa null döner.
 */
export function portfoyOzeti({ varliklar, kayitlar, gelirler }) {
  if (!varliklar?.length) return null;
  const [dahaOnceki, onceki, son] = [null, null, ...varliklar].slice(-3);
  const ozet = { son, toplam: varlikToplami(son), degisim: null, ay: null, biriken: null, getiri: null };
  if (!onceki) return ozet;
  // Alım kaydı, o güne kadarki acil fon harcamaları düşülmüş tutarlarla yazılır. O harcamalar
  // dönemin giderinde de olduğu için geri eklenir, yoksa getiri olduğundan yüksek çıkar.
  const acilK = onceki.alim && dahaOnceki
    ? kurus(acilToplami(kayitlar.filter((k) => k.tarih.slice(0, 7) === onceki.tarih.slice(0, 7)), dahaOnceki.tarih, onceki.tarih)) : 0;
  const degisimK = varlikK(son) + kurus(son.alim || 0) - varlikK(onceki) - acilK;
  ozet.degisim = degisimK / 100;
  const ilk = ayNo(tarihOku(onceki.tarih)), bitis = ayNo(tarihOku(son.tarih));
  if (bitis <= ilk) return ozet;
  ozet.ay = ayCoz(bitis - 1);
  const aylar = Array.from({ length: bitis - ilk }, (_, i) => ayBirikimi({ kayitlar, gelirler }, ilk + i));
  if (aylar.includes(null)) return ozet;
  const birikenK = aylar.reduce((t, a) => t + kurus(a), 0);
  return { ...ozet, biriken: birikenK / 100, getiri: (degisimK - birikenK) / 100 };
}
