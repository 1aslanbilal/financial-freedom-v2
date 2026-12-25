import { kategoriBul } from './eslesme.js';
import { tarihOku } from './tarih.js';
import { kurus } from './taksit.js';

const anahtar = (ad) => kategoriBul(ad)?.id ?? String(ad).trim();

/**
 * Kategorilerin seçili aydaki durumu ve yıl içindeki dağılımı, çoktan aza.
 * durum: 'asan' | 'butcesiz' | 'icinde'. Bütçesi 0 veya boş olan hep 'butcesiz'dir.
 */
export function kategoriOzeti({ kayitlar, butceler, yil, ay, bugun }) {
  const butce = new Map();
  for (const b of butceler) {
    const a = anahtar(b.kategori);
    butce.set(a, (butce.get(a) ?? 0) + kurus(b.tutar || 0));
  }
  const gruplar = new Map();
  for (const k of kayitlar) {
    const t = tarihOku(k.tarih);
    if (t.yil !== yil) continue;
    const a = anahtar(k.kategori);
    if (!gruplar.has(a)) gruplar.set(a, { anahtar: a, sheet: k.kategori, aylikK: Array(12).fill(0), kayitlar: [] });
    const g = gruplar.get(a);
    g.aylikK[t.ay - 1] += kurus(k.tutar);
    g.kayitlar.push(k);
  }
  const b = tarihOku(bugun);
  const baslayan = yil < b.yil ? 12 : yil > b.yil ? 0 : b.ay;

  return [...gruplar.values()]
    .filter((g) => g.aylikK[ay - 1] !== 0)
    .map(({ aylikK, ...g }) => {
      const tutarK = aylikK[ay - 1], butceK = butce.get(g.anahtar) ?? 0;
      return {
        ...g,
        tutar: tutarK / 100,
        butce: butceK / 100,
        fark: Math.abs(tutarK - butceK) / 100,
        pay: butceK > 0 ? Math.min(1, Math.max(0, tutarK / butceK)) : null,
        durum: butceK <= 0 ? 'butcesiz' : tutarK > butceK ? 'asan' : 'icinde',
        aylik: aylikK.map((v) => v / 100),
        ortalama: baslayan ? Math.round(aylikK.slice(0, baslayan).reduce((x, y) => x + y, 0) / baslayan) / 100 : null,
      };
    })
    .sort((x, y) => y.tutar - x.tutar);
}

export const ayinKayitlari = (kayitlar, ay) => kayitlar
  .filter((k) => tarihOku(k.tarih).ay === ay)
  .sort((a, b) => b.tarih.localeCompare(a.tarih));
