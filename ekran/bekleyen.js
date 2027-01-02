import { gunAdi, kategoriEtiketi, liste, para, sunucuHatasi, t } from '../i18n/index.js';
import { veri } from '../data/index.js';
import { ad, el, ikon, onayliDugme, panelAc } from './ortak.js';

const EN_COK_SATIR = 10;

/** Sorunu olan kayıtlar önce anlatılır, yoksa bekleyenlerin sayısı. Hiçbiri yoksa null. */
function ozet() {
  const { bekleyen } = veri.durum();
  const say = (...haller) => bekleyen.filter((b) => haller.includes(b.hal)).length;
  const red = say('red'), sorun = say('sorun', 'eski');
  if (red) return { metin: t('bekleyen.redSayi', { adet: red }), uyari: true };
  if (sorun) return { metin: t('bekleyen.sorunSayi', { adet: sorun }), uyari: true };
  // İlk denemesi süren kayıt için satır belirip kaybolmasın.
  return bekleyen.some((b) => !b.yolda) ? { metin: t('bekleyen.sayi', { adet: bekleyen.length }), uyari: false } : null;
}

/** Dokununca listeyi açan satır. yalnizUyari: sıradan bekleyenler için görünmez. */
export function bekleyenSatiri({ yalnizUyari = false } = {}) {
  const o = ozet();
  if (!o || (yalnizUyari && !o.uyari)) return null;
  return el('button', { type: 'button', class: o.uyari ? 'serit uyari' : 'serit', onclick: bekleyenPaneliAc }, el('span', {}, o.metin), ikon('ileri', 16));
}

/** Okunamayan Sheet satırları. Yoksa null. */
export function atlananMetni() {
  const { atlanan } = veri.durum();
  if (!atlanan.length) return null;
  const fazla = atlanan.length > EN_COK_SATIR ? atlanan.length - EN_COK_SATIR : 0;
  const satirlar = atlanan.slice(0, EN_COK_SATIR).map(String);
  if (fazla) satirlar.push(t('atlanan.diger', { adet: fazla }));
  return t('atlanan.metin', { satirlar: liste(satirlar) });
}

export function bekleyenPaneliAc() {
  const govde = el('div', { class: 'bekleyenler' });
  function ciz() {
    const { bekleyen } = veri.durum();
    govde.replaceChildren(...(bekleyen.length ? bekleyen.map(satir) : [el('p', { class: 'soluk' }, t('bekleyen.yok'))]));
  }
  function satir(b) {
    const { kayit: k } = b;
    const durum = b.hal === 'red' ? t(b.hata ? 'bekleyen.red' : 'bekleyen.duzeltme')
      : b.hal === 'sorun' ? t('bekleyen.sorun') : b.hal === 'eski' ? t('bekleyen.eski')
        : t(b.yolda ? 'bekleyen.yolda' : 'bekleyen.bekliyor');
    const dugmeler = [
      b.duzeltilir ? el('button', { type: 'button', onclick: () => duzelt(b.rid) }, t('bekleyen.duzelt')) : null,
      b.hal !== 'bekliyor' ? el('button', { type: 'button', onclick: () => veri.yenidenGonder(b.rid) }, t('bekleyen.gonder')) : null,
      b.silinir ? onayliDugme(t('bekleyen.sil'), t(b.belirsiz ? 'bekleyen.silBelirsiz' : 'bekleyen.silOnay'), () => veri.kayitSil(b.rid)) : null,
    ].filter(Boolean);
    return el('div', { class: 'bekleyen' },
      el('div', { class: 'ad-tutar' }, el('span', { class: 'ad' }, ad(k)), el('span', { class: 'para' }, para(k.tutar))),
      el('div', { class: 'kucuk-ad' }, [gunAdi(k.tarih), kategoriEtiketi(k.kategori), k.taksit > 1 ? t('bekleyen.taksit', { adet: k.taksit }) : null].filter(Boolean).join(', ')),
      el('div', { class: b.hal === 'bekliyor' ? 'bekleyen-durum' : 'bekleyen-durum uyari' }, durum),
      b.hata ? el('div', { class: 'bekleyen-hata' }, sunucuHatasi(b.hata)) : null,
      dugmeler.length ? el('div', { class: 'bekleyen-dugmeler' }, ...dugmeler) : null);
  }
  async function duzelt(rid) {
    const kayit = await veri.duzelt(rid);
    if (!kayit) return; // bu arada gönderilmiş
    p.close();
    dispatchEvent(new CustomEvent('kayit-duzelt', { detail: { rid, kayit } }));
  }
  ciz();
  const birak = veri.dinle(ciz);
  const p = panelAc(t('bekleyen.baslik'), govde);
  p.addEventListener('close', birak);
}
