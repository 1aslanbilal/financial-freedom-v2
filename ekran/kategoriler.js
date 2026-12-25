import { ayKisa, gunYalin, kategoriEtiketi, para, t } from '../i18n/index.js';
import { veri } from '../data/index.js';
import { ayinKayitlari, kategoriOzeti } from '../lib/kategoriOzeti.js';
import { bugun, tarihOku } from '../lib/tarih.js';
import { ad, bekliyorIsareti, durumEtiketi, el } from './ortak.js';
import { aySecici, yilSecici } from './secici.js';

const GRUPLAR = ['asan', 'butcesiz', 'icinde'];

export function kategorilerEkrani() {
  let { yil, ay } = tarihOku(bugun());
  let istek = 0;
  let acik = null; // açık kategorinin anahtarı

  const yillar = yilSecici((y) => { yil = y; ciz(); });
  const aylar = aySecici((a) => { ay = a; ciz(); });
  const govde = el('div', { class: 'govde dolgulu' });

  async function ciz() {
    const bu = ++istek;
    aylar.guncelle(ay);
    let v;
    try {
      v = await veri.yilVerisi(yil);
    } catch {
      if (bu === istek) govde.replaceChildren(el('p', { class: 'yakinda' }, t('buay.hata')));
      return;
    }
    if (bu !== istek) return;
    yillar.guncelle(v.yillar, yil);
    const ozet = kategoriOzeti({ ...v, yil, ay, bugun: bugun() });
    const satirlar = [];
    const degistir = (k) => {
      acik = acik === k ? null : k;
      satirlar.forEach((s) => s.guncelle(acik));
    };
    const bolumler = GRUPLAR.map((durum) => {
      const liste = ozet.filter((k) => k.durum === durum);
      if (!liste.length) return null;
      const grup = liste.map((k) => satir(k, ay, degistir));
      satirlar.push(...grup);
      return el('section', { class: 'grup' },
        el('h2', { class: durum === 'asan' ? 'uyari' : '' }, t(`kategoriler.${durum}`)),
        el('div', { class: 'kart' }, ...grup.map((s) => s.kok)));
    }).filter(Boolean);
    satirlar.forEach((s) => s.guncelle(acik));
    govde.replaceChildren(...(bolumler.length ? bolumler : [el('p', { class: 'yakinda' }, t('kategoriler.bos'))]));
  }
  ciz();

  return {
    kok: el('div', { class: 'ekran' },
      el('header', { class: 'bas' },
        el('div', {}, el('h1', {}, t('gezinme.kategoriler')), durumEtiketi()),
        el('div', { class: 'seciciler' }, yillar.kok, aylar.kok)),
      govde),
    uyan: ciz,
  };
}

function not(k) {
  if (k.durum === 'butcesiz') return t('buay.butceYok');
  if (k.durum === 'asan') return t('kategoriler.asildi', { tutar: para(k.fark), butce: para(k.butce) });
  return k.fark === 0 ? t('buay.butceTam') : t('kategoriler.kaldi', { tutar: para(k.fark) });
}

function satir(k, ay, degistir) {
  let cubuk = null;
  if (k.pay !== null) {
    const dolu = el('span', { class: k.durum === 'asan' ? 'dolu asan' : 'dolu harcanan' });
    dolu.style.width = `${k.pay * 100}%`;
    cubuk = el('span', { class: 'cubuk ince' }, dolu);
  }
  const dugme = el('button', { type: 'button', class: 'kategori-dugme', onclick: () => degistir(k.anahtar) },
    el('span', { class: 'ad-tutar' }, el('span', { class: 'ad' }, kategoriEtiketi(k.sheet)), el('span', { class: 'para' }, para(k.tutar))),
    cubuk, el('span', { class: k.durum === 'asan' ? 'kucuk-ad uyari' : 'kucuk-ad' }, not(k)));
  const kok = el('div', { class: 'kategori-satir' }, dugme);
  let detay = null;
  return {
    kok,
    guncelle(acik) {
      const ac = acik === k.anahtar;
      dugme.setAttribute('aria-expanded', ac);
      if (ac && !detay) kok.append(detay = detayKur(k, ay));
      if (!ac && detay) { detay.remove(); detay = null; }
    },
  };
}

function detayKur(k, ay) {
  const secim = el('span', { class: 'secilen' });
  const liste = el('div', { class: 'kayitlar' });
  const enCok = Math.max(...k.aylik, 1);
  const sutunlar = k.aylik.map((v, i) => {
    const boy = el('span', { class: 'boy' });
    boy.style.height = `${v > 0 ? Math.max(3, Math.round((v / enCok) * 92)) : 0}px`;
    return el('button', { type: 'button', 'aria-label': t('genel.ayTutar', { ay: ayKisa(i + 1), tutar: para(v) }), onclick: () => sec(i + 1) },
      boy, el('span', { class: 'ay' }, ayKisa(i + 1)));
  });
  function sec(a) {
    sutunlar.forEach((s, i) => s.setAttribute('aria-pressed', i + 1 === a));
    secim.textContent = t('genel.ayTutar', { ay: ayKisa(a), tutar: para(k.aylik[a - 1]) });
    liste.replaceChildren(...ayinKayitlari(k.kayitlar, a).map((x) => el('div', { class: 'kayit' },
      el('span', { class: 'ad' }, ad(x), ' ', el('span', { class: 'soluk' }, gunYalin(x.tarih)), bekliyorIsareti(x)), el('span', { class: 'para' }, para(x.tutar)))));
  }
  sec(ay);
  return el('div', { class: 'detay' },
    el('div', { class: 'baslik-satir' }, secim, k.ortalama === null ? null : el('span', { class: 'soluk' }, t('kategoriler.ortalama', { tutar: para(k.ortalama) }))),
    el('div', { class: 'ay-sutunlari' }, ...sutunlar), liste);
}
