import { ayYalin, t } from '../i18n/index.js';
import { bugun, tarihOku } from '../lib/tarih.js';
import { el, ikon, panelAc } from './ortak.js';

/** Dokununca alttan seçenek paneli açan düğme. */
function acilir({ ad, sutun, sec }) {
  const yazi = el('span');
  let liste = [], secili;
  const kok = el('button', { type: 'button', class: 'hap acilir', 'aria-haspopup': 'dialog', onclick: () => {
    const p = panelAc(ad, el('div', { class: `kategori-izgara ${sutun}` }, ...liste.map(({ deger, etiket }) =>
      el('button', { type: 'button', 'aria-pressed': String(deger === secili), onclick: () => { p.close(); sec(deger); } }, etiket))));
  } }, yazi, ikon('asagi', 14));
  return {
    kok,
    guncelle(yeniListe, yeniSecili) {
      liste = yeniListe;
      secili = yeniSecili;
      yazi.textContent = liste.find((x) => x.deger === secili)?.etiket ?? String(secili);
      kok.setAttribute('aria-label', `${ad}: ${yazi.textContent}`);
    },
  };
}

/** Kayıt bulunan yıllar ve içinde bulunulan yıl, yeniden eskiye. Tek yıl varsa gizlenir. */
export function yilSecici(sec, { yalnizBaslamis = false } = {}) {
  const d = acilir({ ad: t('secici.yil'), sutun: '', sec });
  d.kok.hidden = true;
  return {
    kok: d.kok,
    guncelle(yillar, yil) {
      const buYil = tarihOku(bugun()).yil;
      const hepsi = [...new Set([...yillar, buYil])].filter((y) => !yalnizBaslamis || y <= buYil).sort((a, b) => b - a);
      d.guncelle(hepsi.map((y) => ({ deger: y, etiket: String(y) })), yil);
      d.kok.hidden = hepsi.length < 2;
    },
  };
}

export function aySecici(sec) {
  const d = acilir({ ad: t('secici.ay'), sutun: 'uc-sutun', sec });
  const liste = Array.from({ length: 12 }, (_, i) => ({ deger: i + 1, etiket: ayYalin(i + 1) }));
  return { kok: d.kok, guncelle: (ay) => d.guncelle(liste, ay) };
}
