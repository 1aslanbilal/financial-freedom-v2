import { anAdi, DIL, DIL_LISTESI, dilSec, para, t } from '../i18n/index.js';
import { veri } from '../data/index.js';
import { atlananMetni } from './bekleyen.js';
import { gelirPaneliAc } from './gelir.js';
import { el, ikon, panelAc, secenekler } from './ortak.js';

/** gelir: seçili ayın geliri, girilmemişse null. */
export function ayarlariAc({ yil, ay, gelir, degisince }) {
  const tema = secenekler({
    sinif: 'secim uclu', ad: t('ayarlar.gorunum'),
    liste: ['otomatik', 'acik', 'koyu'].map((deger) => ({ deger, etiket: t(`tema.${deger}`) })),
    sec: (deger) => { window.tema.sec(deger); tema.guncelle(deger); },
  });
  tema.guncelle(window.tema.secim);
  const dil = secenekler({
    sinif: 'secim ikili-secim', ad: t('ayarlar.dil'),
    liste: DIL_LISTESI.map((deger) => ({ deger, etiket: t(`dil.${deger}`) })), sec: dilSec,
  });
  dil.guncelle(DIL);
  const gercek = veri.ornek ? null : veriSatirlari(() => p.close());
  const p = panelAc(t('ayarlar.baslik'),
    el('div', { class: 'ayar-ad' }, t('ayarlar.gorunum')), tema.kok,
    el('div', { class: 'ayar-ad' }, t('ayarlar.dil')), dil.kok,
    el('button', { type: 'button', class: 'ayar-satir', onclick: () => {
      p.close();
      gelirPaneliAc({ yil, ay, kaydedince: degisince });
    } }, el('span', {}, t('ayarlar.gelir')), el('span', { class: 'deger' }, gelir === null ? t('birikim.gelirYok') : para(gelir))),
    el('a', { class: 'ayar-satir', href: '#butceler' }, t('butce.baslik'), ikon('ileri', 20)),
    ...(gercek?.ogeler ?? [el('button', { type: 'button', class: 'ayar-satir', onclick: () => dispatchEvent(new Event('anahtar-iste')) }, t('ayarlar.anahtar'))]));
  if (gercek) p.addEventListener('close', veri.dinle(gercek.guncelle));
}

function veriSatirlari(kapat) {
  const zaman = el('div', { class: 'soluk' });
  const dugme = el('button', { type: 'button', class: 'hap dolu-hap', onclick: () => veri.yenile() });
  const atlanan = el('p', { class: 'ayar-not uyari' });
  const guncelle = () => {
    const d = veri.durum();
    zaman.textContent = d.alinma ? t(d.yenilemeHatasi ? 'veri.yenilenemediUzun' : 'veri.sonGuncelleme', { an: anAdi(d.alinma) }) : '';
    zaman.classList.toggle('uyari', d.yenilemeHatasi);
    dugme.textContent = t(d.yenileniyor ? 'veri.yenileniyor' : 'veri.yenile');
    dugme.setAttribute('aria-disabled', d.yenileniyor);
    atlanan.textContent = atlananMetni() ?? '';
    atlanan.hidden = !atlanan.textContent;
  };
  guncelle();
  return { guncelle, ogeler: [
    el('div', { class: 'ayar-satir', role: 'status' }, el('div', {}, el('div', {}, t('veri.baslik')), zaman), dugme),
    atlanan,
    el('button', { type: 'button', class: 'ayar-satir uyari', onclick: () => { kapat(); cikisPaneliAc(); } }, t('cikis.baslik')),
  ] };
}

function cikisPaneliAc() {
  const metin = el('p', { class: 'cikis-metin' });
  const durum = el('div', { class: 'anahtar-durum uyari', role: 'status' });
  const gonder = el('button', { type: 'button', class: 'ana-dugme', onclick: async () => {
    gonder.setAttribute('aria-disabled', 'true');
    durum.textContent = '';
    await veri.yenile();
    gonder.removeAttribute('aria-disabled');
    if (veri.durum().bekleyen.length) durum.textContent = t('cikis.gonderilemedi');
  } }, t('cikis.onceGonder'));
  const cik = el('button', { type: 'button', onclick: () => veri.cikis() });
  function guncelle() {
    const adet = veri.durum().bekleyen.length;
    metin.textContent = adet ? t('cikis.bekleyen', { adet }) : t('cikis.metin');
    metin.classList.toggle('uyari', adet > 0);
    gonder.hidden = !adet;
    cik.textContent = t(adet ? 'cikis.yineDe' : 'cikis.onay');
    cik.className = adet ? 'yazi-dugme uyari' : 'ana-dugme tehlike';
  }
  guncelle();
  const birak = veri.dinle(guncelle);
  panelAc(t('cikis.baslik'), metin, durum, gonder, cik).addEventListener('close', birak);
}
