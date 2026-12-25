import { kurus } from './taksit.js';
import { yilOzeti } from './yil.js';

/**
 * Seçili yılın birikim kartı. Hesap Yıllık özetle aynıdır: yalnızca başlamış ve
 * geliri girilmiş aylar; hedef o ayların geliri × hedefOrani.
 * yillar: her yılın { yil, kayitlar, gelirler } verisi.
 * durum: 'gelirYok' | 'asti' | 'kaldi' | 'gecti'
 */
export function birikimOzeti({ yillar, yil, hedefOrani, bugun }) {
  const ozetler = yillar.map((v) => ({ yil: v.yil, ...yilOzeti({ ...v, bugun }) })).filter((o) => o.birikim !== null);
  const toplam = ozetler.length > 1
    ? { ilkYil: Math.min(...ozetler.map((o) => o.yil)), tutar: ozetler.reduce((t, o) => t + kurus(o.birikim), 0) / 100 }
    : null;
  const o = ozetler.find((x) => x.yil === yil);
  if (!o) return { durum: 'gelirYok', toplam };

  const birikimK = kurus(o.birikim);
  const hedefK = Math.round(kurus(o.gelir) * hedefOrani);
  const ortak = { birikim: o.birikim, hedef: hedefK / 100, fark: Math.abs(hedefK - birikimK) / 100, toplam };
  if (birikimK < 0) return { ...ortak, durum: 'asti', ilerleme: 0, yuzde: null };
  if (birikimK >= hedefK) return { ...ortak, durum: 'gecti', ilerleme: 1, yuzde: hedefK ? Math.round((birikimK / hedefK) * 100) : null };
  // Hedefe az kala yuvarlama yüzünden %100 görünmesin.
  return { ...ortak, durum: 'kaldi', ilerleme: birikimK / hedefK, yuzde: Math.min(99, Math.round((birikimK / hedefK) * 100)) };
}

/** Sheet'teki hedefler. Adı boş olanlar atlanır; tutarı olmayan hedefin payı null'dır. */
export const hedefSatirlari = (hedefler) => (hedefler ?? [])
  .filter((h) => String(h.ad ?? '').trim())
  .map((h) => {
    const biriken = h.biriken || 0;
    return { ad: String(h.ad).trim(), hedef: h.hedef || 0, biriken, pay: h.hedef > 0 ? Math.min(1, Math.max(0, biriken / h.hedef)) : null };
  });
