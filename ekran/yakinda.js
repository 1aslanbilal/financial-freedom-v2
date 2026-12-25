import { t } from '../i18n/index.js';
import { el } from './ortak.js';

export const yakindaEkrani = (baslik) => ({
  kok: el('div', { class: 'ekran' },
    el('header', { class: 'bas' }, el('h1', {}, baslik)),
    el('p', { class: 'yakinda' }, t('yakinda.metin'))),
});
