import { sunucuHatasi, t } from '../i18n/index.js';
import { api } from '../data/index.js';
import { anahtarOku } from '../lib/anahtar.js';
import { manzara } from './cizim.js';
import { el, ikon } from './ortak.js';

/** Anahtar yokken açılan ekran. girildi(): anahtar doğrulandı, ornek(): örnek veriyle bak. */
export function anahtarEkrani({ girildi, ornek }) {
  let mesgul = false;
  const { gecersiz, bekleyen } = api.durum();
  const alan = el('input', { type: 'password', class: 'anahtar-alani', 'aria-label': t('anahtar.alan'), placeholder: t('anahtar.baslik'),
    autocomplete: 'off', autocapitalize: 'off', autocorrect: 'off', spellcheck: 'false', enterkeyhint: 'go', oninput: () => guncelle('') });
  const aciklama = el('p', { class: 'soluk', id: 'anahtar-aciklama', hidden: true }, t('anahtar.aciklama'));
  const soru = el('button', { type: 'button', class: 'soru', 'aria-label': t('anahtar.yardim'), 'aria-expanded': 'false', 'aria-controls': 'anahtar-aciklama',
    onclick: () => { aciklama.hidden = !aciklama.hidden; soru.setAttribute('aria-expanded', !aciklama.hidden); } }, ikon('soru', 22));
  const durum = el('div', { class: 'anahtar-durum', role: 'status' });
  const dugme = el('button', { type: 'submit', class: 'ana-dugme' });

  function guncelle(metin, hata = false) {
    durum.textContent = metin;
    durum.classList.toggle('uyari', hata);
    dugme.textContent = t(mesgul ? 'anahtar.deneniyor' : 'anahtar.baglan');
    dugme.setAttribute('aria-disabled', mesgul || !alan.value.trim());
  }

  async function dene(e) {
    e.preventDefault();
    if (mesgul || !alan.value.trim()) return;
    const anahtar = anahtarOku(alan.value);
    if (!anahtar) { guncelle(t('anahtar.bicim'), true); return; }
    mesgul = true;
    guncelle('');
    let y;
    try { y = await api.anahtarGir(anahtar); } catch { y = { success: false, neden: 'depo' }; }
    mesgul = false;
    if (y.success) {
      alan.value = '';
      girildi();
      return;
    }
    guncelle(y.hata ? t('anahtar.sunucu', { hata: sunucuHatasi(y.hata) }) : t(`anahtar.${y.neden}`), true);
  }
  guncelle(gecersiz ? t('anahtar.gecersiz') : '', gecersiz);

  return {
    kok: el('form', { class: 'ekran anahtar', onsubmit: dene },
      manzara(),
      el('h1', {}, t('uygulama.ad')),
      el('div', { class: 'anahtar-kutu' }, alan, soru), aciklama,
      bekleyen.length ? el('p', { class: 'anahtar-not' }, t('anahtar.bekleyen', { adet: bekleyen.length })) : null,
      durum, dugme,
      el('button', { type: 'button', class: 'yazi-dugme', onclick: ornek }, t('anahtar.ornek'))),
  };
}
