import { gunSayisi, tarihOku, tarihYaz } from './tarih.js';
import { kurus } from './taksit.js';

/** Birikim hedefi: gelirin yarısı. */
export const HEDEF_ORANI = 0.5;

const topla = (liste) => liste.reduce((t, k) => t + kurus(k.tutar), 0);

/**
 * Bir ayın bütün hesapları. Toplama ileri tarihli ödemeler de girer.
 * gelir null ise birikim de null olur: gelir girilmemiş demektir, 0 değil.
 */
export function ayOzeti({ kayitlar, butceler, gelir, yil, ay, bugun }) {
  const gunler = gunSayisi(yil, ay);
  const ilk = tarihYaz(yil, ay, 1);
  const son = tarihYaz(yil, ay, gunler);
  const ayin = kayitlar.filter((k) => k.tarih >= ilk && k.tarih <= son);
  const toplamK = topla(ayin);
  const butceK = topla(butceler);

  const gunluk = Array(gunler).fill(0);
  for (const k of ayin) gunluk[tarihOku(k.tarih).gun - 1] += kurus(k.tutar);
  let ara = 0;
  const birikenK = gunluk.map((g) => (ara += g));
  const asim = butceK > 0 ? birikenK.findIndex((v) => v > butceK) : -1;

  // Çizginin düz bölümü bugüne kadar, noktalı bölümü sonrası.
  const gecenGun = bugun > son ? gunler : bugun < ilk ? 0 : tarihOku(bugun).gun;

  const sonHareketler = ayin
    .map((k, sira) => ({ k, sira }))
    .filter(({ k }) => k.tarih <= bugun)
    .sort((a, b) => b.k.tarih.localeCompare(a.k.tarih) || b.sira - a.sira)
    .slice(0, 3)
    .map(({ k }) => k);
  const enBuyukler = ayin.length > 3 ? [...ayin].sort((a, b) => b.tutar - a.tutar).slice(0, 3) : [];

  return {
    toplam: toplamK / 100,
    butce: butceK / 100,
    butceFarki: (toplamK - butceK) / 100,
    biriken: birikenK.map((v) => v / 100),
    asimGunu: asim < 0 ? null : asim + 1,
    gunler,
    gecenGun,
    donem: gecenGun === 0 ? 'gelecek' : bugun > son ? 'gecmis' : 'simdi',
    birikim: birikimHesapla(gelir, toplamK),
    sonHareketler,
    enBuyukler,
    onlarsiz: (toplamK - topla(enBuyukler)) / 100,
  };
}

function birikimHesapla(gelir, toplamK) {
  if (gelir === null || gelir === undefined) return null;
  const gelirK = kurus(gelir);
  const tutarK = gelirK - toplamK;
  const hedefK = Math.round(gelirK * HEDEF_ORANI);
  return {
    tutar: tutarK / 100,
    hedef: hedefK / 100,
    oran: gelirK > 0 ? tutarK / gelirK : null,
    ilerleme: hedefK > 0 ? Math.min(1, Math.max(0, tutarK / hedefK)) : 0,
  };
}
