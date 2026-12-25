import { t } from '../i18n/index.js';
import { el, panelAc, secenekler } from './ortak.js';

export function ayarlariAc() {
  const tema = secenekler({
    sinif: 'secim uclu', ad: t('ayarlar.gorunum'),
    liste: ['otomatik', 'acik', 'koyu'].map((deger) => ({ deger, etiket: t(`tema.${deger}`) })),
    sec: (deger) => { window.tema.sec(deger); tema.guncelle(deger); },
  });
  tema.guncelle(window.tema.secim);
  panelAc(t('ayarlar.baslik'), el('div', { class: 'ayar-ad' }, t('ayarlar.gorunum')), tema.kok);
}
