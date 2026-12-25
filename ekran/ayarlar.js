import { para, t } from '../i18n/index.js';
import { gelirPaneliAc } from './gelir.js';
import { el, panelAc, secenekler } from './ortak.js';

/** gelir: seçili ayın geliri, girilmemişse null. */
export function ayarlariAc({ yil, ay, gelir, degisince }) {
  const tema = secenekler({
    sinif: 'secim uclu', ad: t('ayarlar.gorunum'),
    liste: ['otomatik', 'acik', 'koyu'].map((deger) => ({ deger, etiket: t(`tema.${deger}`) })),
    sec: (deger) => { window.tema.sec(deger); tema.guncelle(deger); },
  });
  tema.guncelle(window.tema.secim);
  const p = panelAc(t('ayarlar.baslik'),
    el('div', { class: 'ayar-ad' }, t('ayarlar.gorunum')), tema.kok,
    el('button', { type: 'button', class: 'ayar-satir', onclick: () => {
      p.close();
      gelirPaneliAc({ yil, ay, kaydedince: degisince });
    } }, el('span', {}, t('ayarlar.gelir')), el('span', { class: 'deger' }, gelir === null ? t('birikim.gelirYok') : para(gelir))));
}
