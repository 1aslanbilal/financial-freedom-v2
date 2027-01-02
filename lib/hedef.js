import { acilHedefi } from './acil.js';
import { ayCoz, ayNo, giderToplami } from './portfoy.js';
import { tarihOku } from './tarih.js';
import { kurus } from './taksit.js';

export const EN_COK_HEDEF = 6;
export const GIDER_KATI = 25;
export const REEL_GETIRI = 0.05;

/** Girilmiş en son ayın geliri, hiç yoksa null. */
export function sonGelir(gelirler) {
  for (const yil of Object.keys(gelirler).map(Number).sort((a, b) => b - a)) {
    const g = gelirler[yil].findLast((x) => x > 0);
    if (g) return g;
  }
  return null;
}

/** Bu aydan önceki 12 tam ayın gideri. */
export function yillikGider(kayitlar, bugun) {
  const bu = ayNo(tarihOku(bugun));
  return giderToplami(kayitlar, bu - 12, bu);
}

/**
 * Hedefler sırayla dolar. Adı boş olanlar atlanır.
 * toplam null ise (birikim hiç girilmemiş) Sheet'teki biriken kullanılır.
 * aylik: ayda birikmesi beklenen tutar; tarih son güncelleme ayından sayılır.
 * cekilen: toplamdan düşülmüş acil fon harcaması. Yalnızca acil fon hedefini eksiltir, sıradakileri değil;
 * sonraki birikim güncellemesinde dağıtım yeniden öncelik sırasıyla yapılır.
 * durum: 'hazir' | 'doluyor' | 'sirada'
 */
export function hedefDagit({ hedefler, toplam, aylik, guncelleme, bugun, cekilen = 0 }) {
  const liste = (hedefler ?? []).filter((h) => String(h.ad ?? '').trim());
  const acil = liste.find((h) => acilHedefi(h.ad));
  // Acil fondan çıkan para, onun dolabildiği kadarıyla sınırlıdır; fazlası diğerlerinden eksilir.
  let havuzK = kurus(toplam ?? 0) + kurus(cekilen);
  for (const h of liste) { if (h === acil) break; havuzK -= kurus(h.hedef || 0); }
  const acilEksikK = acil ? Math.max(0, Math.min(kurus(cekilen), kurus(acil.hedef || 0), havuzK)) : 0;
  let kalanK = kurus(toplam ?? 0) + acilEksikK, eksikK = 0, acik = false;
  return liste.map((h) => {
    const hedefK = kurus(h.hedef || 0);
    const ayrilanK = toplam === null ? kurus(h.biriken || 0) : Math.max(0, Math.min(hedefK, kalanK));
    kalanK -= ayrilanK;
    const birikenK = h === acil ? Math.max(0, ayrilanK - acilEksikK) : ayrilanK;
    eksikK += Math.max(0, hedefK - birikenK);
    const hazir = hedefK > 0 && birikenK >= hedefK;
    const durum = hazir ? 'hazir' : acik ? 'sirada' : 'doluyor';
    acik ||= !hazir;
    let tarih = null;
    if (!hazir && hedefK > 0 && toplam !== null && aylik > 0) {
      const n = Math.ceil(eksikK / kurus(aylik)) - 1;
      tarih = ayCoz(Math.max(ayNo(tarihOku(guncelleme)) + n, ayNo(tarihOku(bugun))));
    }
    return { ad: String(h.ad).trim(), hedef: hedefK / 100, biriken: birikenK / 100,
      pay: hedefK > 0 ? Math.min(1, birikenK / hedefK) : 0, durum, tarih };
  });
}

/** Gereken tutara kaç ayda ulaşılır. getiri enflasyon üstü yıllık orandır. Ulaşılamıyorsa null. */
export function ayKaldi({ toplam, gereken, aylik, getiri }) {
  if (toplam >= gereken) return 0;
  const r = (1 + getiri) ** (1 / 12) - 1;
  const n = r === 0 ? (gereken - toplam) / aylik
    : Math.log((gereken * r + aylik) / (toplam * r + aylik)) / Math.log(1 + r);
  return Number.isFinite(n) && n > 0 && n <= 1200 ? Math.ceil(n) : null;
}

/** Yıllık giderin 25 katı. Hedef alışverişleri hesaba katılmaz. Gider yoksa null. */
export function ozgurluk({ toplam, aylikGider, aylik, getiri = REEL_GETIRI, bugun }) {
  if (!(aylikGider > 0)) return null;
  const gereken = aylikGider * 12 * GIDER_KATI;
  const ay = ayKaldi({ toplam, gereken, aylik: aylik ?? 0, getiri });
  return { gereken, pay: Math.min(1, toplam / gereken), yeterAy: toplam / aylikGider, ay,
    tarih: ay === null ? null : ayCoz(ayNo(tarihOku(bugun)) + ay) };
}
