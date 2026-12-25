import { ayKaydir, tarihOku } from './tarih.js';
import { kurus, taksitOku } from './taksit.js';

/** Bugünden sonraki bütün kayıtlar: bu aydan son ödemenin ayına kadar, boş aylar dahil. */
export function yaklasanlar(kayitlar, bugun) {
  const gelecek = kayitlar.filter((k) => k.tarih > bugun).sort((a, b) => a.tarih.localeCompare(b.tarih));
  if (!gelecek.length) return { toplam: 0, aylar: [] };
  const aylar = [];
  const son = tarihOku(gelecek.at(-1).tarih);
  for (let { yil, ay } = tarihOku(bugun); yil < son.yil || (yil === son.yil && ay <= son.ay); { yil, ay } = ayKaydir(yil, ay, 1)) {
    const odemeler = gelecek
      .filter((k) => { const t = tarihOku(k.tarih); return t.yil === yil && t.ay === ay; })
      .map((k) => ({ ...k, taksit: taksitOku(k.not) }));
    aylar.push({ yil, ay, toplam: odemeler.reduce((t, k) => t + kurus(k.tutar), 0) / 100, odemeler });
  }
  return { toplam: gelecek.reduce((t, k) => t + kurus(k.tutar), 0) / 100, aylar };
}
