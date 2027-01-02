import { para, sureAdi, t, yuzde } from '../i18n/index.js';
import { ozgurluk, REEL_GETIRI } from '../lib/hedef.js';
import { bugun, tarihOku } from '../lib/tarih.js';
import { el, karo, panelAc, svg } from './ortak.js';

const ADIM = 5000;

/** Ya şöyle olsaydı? Hiçbir şey kaydedilmez. */
export function denemePaneliAc({ toplam, aylikGider, aylik }) {
  const ilk = { gider: Math.round(aylikGider), birikim: Math.round(aylik), getiri: REEL_GETIRI };
  let s = { ...ilk };
  const hesapla = (x) => ozgurluk({ toplam, aylikGider: x.gider, aylik: x.birikim, getiri: x.getiri, bugun: bugun() });
  const simdi = hesapla(ilk), buYil = tarihOku(bugun()).yil;
  const ust = el('div', { class: 'deneme-ust', 'aria-live': 'polite' });
  const dolu = el('i'), nokta = el('u');
  const sonYil = el('small');

  const ayar = (ad, simge, yaz, degis) => {
    const deger = el('b');
    const dugme = (yon) => el('button', { type: 'button', class: 'yuvarlak', 'aria-label': t(yon < 0 ? 'deneme.azalt' : 'deneme.artir', { ad: t(`deneme.${ad}`) }),
      onclick: () => { s = degis(yon); ciz(); } }, yon < 0 ? '−' : '+');
    return { kok: el('div', { class: 'girdi' }, karo(simge), el('span', { class: 'ad' }, t(`deneme.${ad}`)), el('span', { class: 'adim' }, dugme(-1), deger, dugme(1))),
      ciz: () => { deger.textContent = yaz(); } };
  };
  const ayarlar = [
    // Az harcanan para birikime, çok harcanan birikimden gider.
    ayar('gider', 'kartborcu', () => para(s.gider), (yon) => {
      const gider = Math.max(ADIM, s.gider + yon * ADIM);
      return { ...s, gider, birikim: Math.max(0, s.birikim - (gider - s.gider)) };
    }),
    ayar('birikim', 'birikim', () => para(s.birikim), (yon) => ({ ...s, birikim: Math.max(0, s.birikim + yon * ADIM) })),
    ayar('getiri', 'hisse', () => yuzde(s.getiri), (yon) => ({ ...s, getiri: Math.min(15, Math.max(0, Math.round(s.getiri * 100) + yon)) / 100 })),
  ];

  function sonucMetni(o) {
    if (o.ay === null) return ['deneme.ulasilmaz', true];
    if (simdi.ay === null || o.ay === simdi.ay) return [null, false];
    return [o.ay < simdi.ay ? 'deneme.erken' : 'deneme.gec', o.ay > simdi.ay];
  }
  function ciz() {
    const o = hesapla(s);
    const [metin, uyari] = sonucMetni(o);
    const eski = simdi.ay !== null && o.ay !== simdi.ay;
    ust.replaceChildren(el('s', {}, eski ? String(simdi.tarih.yil) : ''), el('b', {}, o.tarih ? String(o.tarih.yil) : '–'),
      el('span', { class: uyari ? 'uyari' : 'artis' }, metin ? t(metin, { sure: sureAdi(Math.abs((o.ay ?? 0) - (simdi.ay ?? 0))) }) : ''));
    const enCok = Math.max(o.ay ?? 0, simdi.ay ?? 0, 1), pay = `${((o.ay ?? enCok) / enCok) * 100}%`;
    dolu.style.width = pay;
    nokta.style.left = pay;
    sonYil.textContent = String((o.ay === enCok ? o : simdi).tarih?.yil ?? '');
    ayarlar.forEach((a) => a.ciz());
  }
  const bayrak = svg('svg', { viewBox: '0 0 24 34', width: 24, height: 34, 'aria-hidden': 'true' },
    svg('path', { d: 'M3 2v30', stroke: 'var(--mu)', 'stroke-width': 3, 'stroke-linecap': 'round' }), svg('path', { d: 'M4 2l17 6-17 7z', fill: 'var(--mu)' }));
  ciz();
  panelAc(t('deneme.baslik'), ust, el('div', { class: 'zaman-cizgisi', 'aria-hidden': 'true' }, dolu, nokta, bayrak),
    el('div', { class: 'baslik-satir', 'aria-hidden': 'true' }, el('small', {}, String(buYil)), sonYil),
    ...ayarlar.map((a) => a.kok),
    el('button', { type: 'button', class: 'yazi-dugme', onclick: () => { s = { ...ilk }; ciz(); } }, t('deneme.basaDon')));
}
