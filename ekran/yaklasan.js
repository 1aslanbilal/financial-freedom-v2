import { ayAdi, ayKisa, gunYalin, para, sayiKisa, t } from '../i18n/index.js';
import { veri } from '../data/index.js';
import { bugun, tarihOku } from '../lib/tarih.js';
import { yaklasanlar } from '../lib/yaklasan.js';
import { ad, el, ornekEtiketi } from './ortak.js';

export function yaklasanEkrani() {
  let istek = 0;
  let secili = null; // { yil, ay }
  const govde = el('div', { class: 'govde dolgulu genis' });

  async function ciz() {
    const bu = ++istek;
    let kayitlar;
    try {
      // Ödemeler yılı aşabilir: bu yıl ve kayıt bulunan sonraki yıllar birlikte okunur.
      const buYil = tarihOku(bugun()).yil;
      const ilk = await veri.yilVerisi(buYil);
      const sonrakiler = await Promise.all(ilk.yillar.filter((y) => y > buYil).map((y) => veri.yilVerisi(y)));
      kayitlar = [ilk, ...sonrakiler].flatMap((v) => v.kayitlar);
    } catch {
      if (bu === istek) govde.replaceChildren(el('p', { class: 'yakinda' }, t('buay.hata')));
      return;
    }
    if (bu !== istek) return;
    const { toplam, aylar } = yaklasanlar(kayitlar, bugun());
    if (!aylar.length) {
      govde.replaceChildren(el('p', { class: 'yakinda' }, t('yaklasan.yok')));
      return;
    }
    const son = aylar.at(-1);
    const enCok = Math.max(...aylar.map((a) => a.toplam));
    const kart = el('section', { class: 'kart odemeler', 'aria-live': 'polite' });
    const sutunlar = aylar.map((a, i) => {
      const boy = el('span', { class: 'boy' });
      boy.style.height = `${a.toplam > 0 ? Math.max(3, Math.round((a.toplam / enCok) * 118)) : 0}px`;
      return el('button', { type: 'button', 'aria-label': t('genel.ayTutar', { ay: ayAdi(a.yil, a.ay), tutar: para(a.toplam) }), onclick: () => sec(i) },
        el('span', { class: 'deger' }, a.toplam ? t('yaklasan.bin', { n: sayiKisa(a.toplam / 1000) }) : ''), boy,
        el('span', { class: 'ay' }, ayKisa(a.ay)),
        // Yıl yalnızca değiştiği yerde yazar.
        el('span', { class: 'yil' }, i && a.ay === 1 ? String(a.yil) : ''));
    });
    function sec(i) {
      const a = aylar[i];
      secili = { yil: a.yil, ay: a.ay };
      sutunlar.forEach((s, j) => s.setAttribute('aria-pressed', i === j));
      kart.replaceChildren(
        el('div', { class: 'baslik-satir' }, el('h2', {}, t('yaklasan.ay', { ay: ayAdi(a.yil, a.ay) })), el('span', { class: 'para' }, para(a.toplam))),
        ...(a.odemeler.length ? a.odemeler.map(odeme) : [el('p', { class: 'soluk bos-ay' }, t('yaklasan.ayBos'))]));
    }
    const eski = secili ? aylar.findIndex((a) => a.yil === secili.yil && a.ay === secili.ay) : -1;
    sec(eski >= 0 ? eski : aylar.findIndex((a) => a.odemeler.length));
    govde.replaceChildren(
      el('div', { class: 'ust' }, el('div', { class: 'toplam' }, para(toplam)),
        el('div', { class: 'butce' }, t('yaklasan.son', { ay: ayAdi(son.yil, son.ay), yil: son.yil, yilli: son.yil !== tarihOku(bugun()).yil, no: son.ay }))),
      el('div', { class: 'odeme-sutunlari' }, ...sutunlar), kart);
  }
  ciz();

  return {
    kok: el('div', { class: 'ekran' },
      el('header', { class: 'bas' }, el('div', {}, el('h1', {}, t('yaklasan.baslik')), ornekEtiketi())),
      govde),
    uyan: ciz,
  };
}

function odeme(k) {
  let cubuk = null;
  if (k.taksit) {
    const dolu = el('div', { class: 'dolu harcanan' });
    dolu.style.width = `${(k.taksit.no / k.taksit.adet) * 100}%`;
    cubuk = el('div', { class: 'cubuk ince', 'aria-hidden': 'true' }, dolu);
  }
  return el('div', { class: 'odeme-satir' },
    el('div', { class: 'ad-tutar' }, el('span', { class: 'ad' }, ad(k)), el('span', { class: 'para' }, para(k.tutar))),
    cubuk,
    el('div', { class: 'kucuk-ad' }, k.taksit ? t('yaklasan.taksit', { gun: gunYalin(k.tarih), ...k.taksit }) : gunYalin(k.tarih)));
}
