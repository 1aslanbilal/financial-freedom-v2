import { DIL, t } from './i18n/index.js';
import { api, ornekleBak, veri } from './data/index.js';
import { durumEtiketleriniYenile, el, ikon } from './ekran/ortak.js';
import { anahtarEkrani } from './ekran/anahtar.js';
import { butcelerEkrani } from './ekran/butce.js';
import { birikimEkrani } from './ekran/birikim.js';
import { ekleEkrani, kaydiDuzelt } from './ekran/ekle.js';
import { buayEkrani } from './ekran/buay.js';
import { kategorilerEkrani } from './ekran/kategoriler.js';
import { yilEkrani } from './ekran/yil.js';

const EKRANLAR = {
  ekle: ekleEkrani,
  buay: buayEkrani,
  kategoriler: kategorilerEkrani,
  birikim: birikimEkrani,
  yil: yilEkrani,
  butceler: butcelerEkrani,
};
const SEKMELER = ['ekle', 'buay', 'kategoriler', 'birikim'];
// Alt gezinmede yeri olmayan ekranların bağlı olduğu sekme.
const UST_SEKME = { yil: 'buay', butceler: 'kategoriler' };

const alan = document.getElementById('ekran');
const gezinme = document.getElementById('gezinme');
let acik = null;
let anahtarBekleniyor = false;

const baglantilar = SEKMELER.map((ad) => el('a', { href: `#${ad}` }, ikon(ad), t(`gezinme.${ad}`)));
gezinme.setAttribute('aria-label', t('gezinme.ad'));
gezinme.append(...baglantilar);

function yerlestir(ekran) {
  document.querySelectorAll('dialog').forEach((d) => d.close());
  acik?.kapat?.();
  acik = ekran();
  alan.replaceChildren(acik.kok);
  gezinme.hidden = anahtarBekleniyor;
}

function goster() {
  if (anahtarBekleniyor) return;
  const ad = Object.hasOwn(EKRANLAR, location.hash.slice(1)) ? location.hash.slice(1) : 'ekle';
  yerlestir(EKRANLAR[ad]);
  SEKMELER.forEach((s, i) => {
    if (s === ad) baglantilar[i].setAttribute('aria-current', 'page');
    else baglantilar[i].removeAttribute('aria-current');
    baglantilar[i].classList.toggle('secili', s === (UST_SEKME[ad] ?? ad));
  });
}

function anahtarIste() {
  anahtarBekleniyor = true;
  ornekleBak(false);
  const gec = (ornek) => () => {
    anahtarBekleniyor = false;
    ornekleBak(ornek);
    goster();
  };
  yerlestir(() => anahtarEkrani({ girildi: gec(false), ornek: gec(true) }));
}

document.documentElement.lang = DIL;
document.title = t('uygulama.ad');
addEventListener('hashchange', goster);
addEventListener('anahtar-iste', anahtarIste);
addEventListener('kayit-duzelt', ({ detail }) => {
  kaydiDuzelt(detail);
  if (location.hash === '#ekle') goster();
  else location.hash = 'ekle';
});
// Mac'te tutar klavyeyle yazılabilsin.
addEventListener('keydown', (e) => {
  if (e.metaKey || e.ctrlKey || e.altKey || document.querySelector('dialog[open]')) return;
  acik?.tus?.(e);
});

// Veri veya kuyruk değişti: anahtar gittiyse iste, yoksa açık ekranı yenile.
api.dinle(() => {
  if (veri.ornek || anahtarBekleniyor) return;
  if (!api.durum().anahtar) { anahtarIste(); return; }
  durumEtiketleriniYenile();
  acik?.uyan?.();
});
// Uygulama arka planda beklerken gün değişmiş, bağlantı gelmiş olabilir.
document.addEventListener('visibilitychange', () => {
  if (document.hidden) return;
  acik?.uyan?.();
  if (!veri.ornek) api.uyan();
});
addEventListener('online', () => { if (!veri.ornek) api.uyan(); });

let anahtarVar = false;
try { anahtarVar = await api.basla(); } catch { /* depo açılamadı: anahtar ekranı gelir */ }
if (anahtarVar) goster();
else anahtarIste();

if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
