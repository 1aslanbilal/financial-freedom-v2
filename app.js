import { t } from './i18n/index.js';
import { el, ikon } from './ekran/ortak.js';
import { ekleEkrani } from './ekran/ekle.js';
import { buayEkrani } from './ekran/buay.js';
import { yakindaEkrani } from './ekran/yakinda.js';

const EKRANLAR = {
  ekle: ekleEkrani,
  buay: buayEkrani,
  kategoriler: () => yakindaEkrani(t('gezinme.kategoriler')),
  yaklasan: () => yakindaEkrani(t('gezinme.yaklasan')),
  gelir: () => yakindaEkrani(t('gelir.baslik')),
  yil: () => yakindaEkrani(t('yil.baslik')),
};
const SEKMELER = ['ekle', 'buay', 'kategoriler', 'yaklasan'];
// Alt gezinmede yeri olmayan ekranlar Bu ay'dan açılır.
const UST_SEKME = { gelir: 'buay', yil: 'buay' };

const alan = document.getElementById('ekran');
const gezinme = document.getElementById('gezinme');
let acik = null;

const baglantilar = SEKMELER.map((ad) => el('a', { href: `#${ad}` }, ikon(ad), t(`gezinme.${ad}`)));
gezinme.setAttribute('aria-label', t('gezinme.ad'));
gezinme.append(...baglantilar);

function goster() {
  const ad = Object.hasOwn(EKRANLAR, location.hash.slice(1)) ? location.hash.slice(1) : 'ekle';
  document.querySelectorAll('dialog').forEach((d) => d.close());
  acik?.kapat?.();
  acik = EKRANLAR[ad]();
  alan.replaceChildren(acik.kok);
  SEKMELER.forEach((s, i) => {
    if (s === ad) baglantilar[i].setAttribute('aria-current', 'page');
    else baglantilar[i].removeAttribute('aria-current');
    baglantilar[i].classList.toggle('secili', s === (UST_SEKME[ad] ?? ad));
  });
}

document.title = t('uygulama.ad');
addEventListener('hashchange', goster);
// Mac'te tutar klavyeyle yazılabilsin.
addEventListener('keydown', (e) => {
  if (e.metaKey || e.ctrlKey || e.altKey || document.querySelector('dialog[open]')) return;
  acik?.tus?.(e);
});
// Uygulama arka planda beklerken gün değişmiş olabilir.
document.addEventListener('visibilitychange', () => { if (!document.hidden) acik?.uyan?.(); });
goster();

if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
