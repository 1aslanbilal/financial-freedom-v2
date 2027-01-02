import { odemeBul, ODEMELER } from './eslesme.js';
import { ayCoz, ayNo } from './portfoy.js';
import { tarihOku } from './tarih.js';
import { kurus } from './taksit.js';

const AY_SAYISI = 6;

/**
 * Ödeme yöntemlerinin seçili aydaki toplamı ve payı, son altı ayla birlikte.
 * Dört yöntem hep listededir; eşlemede olmayan yöntem Sheet'teki adıyla sona eklenir.
 */
export function odemeOzeti({ kayitlar, yil, ay }) {
  const son = ayNo({ yil, ay }), ilk = son - AY_SAYISI + 1;
  const gruplar = new Map(ODEMELER.map((o) => [o.id, { id: o.id, sheet: o.sheet, aylikK: Array(AY_SAYISI).fill(0) }]));
  for (const k of kayitlar) {
    const n = ayNo(tarihOku(k.tarih));
    if (n < ilk || n > son) continue;
    const ad = String(k.odeme).trim(), id = odemeBul(ad)?.id ?? ad;
    if (!gruplar.has(id)) gruplar.set(id, { id, sheet: ad, aylikK: Array(AY_SAYISI).fill(0) });
    gruplar.get(id).aylikK[n - ilk] += kurus(k.tutar);
  }
  const liste = [...gruplar.values()];
  const toplamK = liste.reduce((t, g) => t + g.aylikK.at(-1), 0);
  return {
    toplam: toplamK / 100,
    aylar: Array.from({ length: AY_SAYISI }, (_, i) => ayCoz(ilk + i)),
    yontemler: liste.map(({ aylikK, ...g }) => ({ ...g, tutar: aylikK.at(-1) / 100,
      pay: toplamK > 0 ? Math.max(0, aylikK.at(-1) / toplamK) : 0, aylik: aylikK.map((v) => v / 100) }))
      .sort((a, b) => b.tutar - a.tutar),
  };
}
