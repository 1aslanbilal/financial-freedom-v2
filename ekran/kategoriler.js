import { ayKisa, gunYalin, kategoriEtiketi, kategoriKisa, odemeEtiketi, odemeKisa, para, t, yuzde } from '../i18n/index.js';
import { veri } from '../data/index.js';
import { ayinKayitlari, kategoriOzeti } from '../lib/kategoriOzeti.js';
import { odemeOzeti } from '../lib/odemeOzeti.js';
import { bugun, tarihOku } from '../lib/tarih.js';
import { butcePaneliAc } from './butce.js';
import { ad, bekliyorIsareti, butunYillar, durumEtiketi, el, halka, ikon, karo, panelAc, secenekler, sigdir, tonla } from './ortak.js';
import { aySecici, yilSecici } from './secici.js';

const PAY_SAYISI = 6; // üstteki çubukta ayrı renkte görünen kategori
let gorunum = 'kategori'; // sekme değişince de hatırlanır

export function kategorilerEkrani() {
  let { yil, ay } = tarihOku(bugun());
  let istek = 0;

  const yillar = yilSecici((y) => { yil = y; ciz(); });
  const aylar = aySecici((a) => { ay = a; ciz(); });
  const gecis = secenekler({ sinif: 'gecis', ad: t('kategoriler.gorunum'),
    liste: [['kategori', 'tumu'], ['odeme', 'banka']].map(([deger, simge]) => ({ deger, etiket: [ikon(simge, 20), t(`kategoriler.${deger}`)] })),
    sec: (g) => { gorunum = g; ciz(); } });
  const icerik = el('div', { class: 'icerik' });

  async function ciz() {
    const bu = ++istek;
    aylar.guncelle(ay);
    gecis.guncelle(gorunum);
    let v, hepsi;
    try { [v, hepsi] = await Promise.all([veri.yilVerisi(yil), butunYillar()]); } catch {
      if (bu === istek) icerik.replaceChildren(el('p', { class: 'yakinda' }, t('buay.hata')));
      return;
    }
    if (bu !== istek) return;
    yillar.guncelle(v.yillar, yil);
    if (gorunum === 'odeme') {
      icerik.replaceChildren(...odemeGorunumu(odemeOzeti({ kayitlar: hepsi.kayitlar, yil, ay })));
      return;
    }
    const ozet = kategoriOzeti({ ...v, yil, ay, bugun: bugun() });
    icerik.replaceChildren(payKarti(ozet), ozet.length ? halkalar(ozet, (k) => kategoriPaneliAc(k, ay, v.duzenlenir, ciz)) : bos());
  }
  ciz();

  return {
    kok: el('div', { class: 'ekran' },
      el('header', { class: 'bas' },
        el('div', {}, el('h1', {}, t('gezinme.kategoriler')), durumEtiketi()),
        el('div', { class: 'seciciler' }, yillar.kok, aylar.kok)),
      el('div', { class: 'govde dolgulu genis' }, gecis.kok, icerik)),
    uyan: ciz,
  };
}

const bos = () => el('p', { class: 'yakinda' }, t('kategoriler.bos'));

/** Ayın toplamı ve en çok harcanan kategorilerin payı. */
function payKarti(ozet) {
  const sirali = ozet.filter((k) => k.tutar > 0);
  const toplam = ozet.reduce((n, k) => n + Math.round(k.tutar * 100), 0) / 100;
  const kalan = sirali.slice(PAY_SAYISI).reduce((n, k) => n + k.tutar, 0);
  const parca = (tutar, ton) => {
    const i = tonla(el('i', { class: 'ton-dolu' }), ton);
    i.style.flexGrow = tutar;
    return i;
  };
  return el('section', { class: 'kart' },
    sirali.length ? el('div', { class: 'bolunmus', 'aria-hidden': 'true' }, ...sirali.slice(0, PAY_SAYISI).map((k) => parca(k.tutar, k.anahtar)), ...(kalan ? [parca(kalan, '')] : [])) : null,
    el('div', { class: 'dev-satir' }, el('b', { class: 'buyuk' }, para(toplam)), el('a', { class: 'hap dolu-hap simgeli', href: '#butceler' }, t('butce.baslik'), ikon('ileri', 16))));
}

const halkalar = (ozet, ac) => el('section', { class: 'kart izgara-uc' },
  ...[...ozet].sort((a, b) => (b.durum === 'asan') - (a.durum === 'asan')).map((k) => {
    const asan = k.durum === 'asan';
    return el('button', { type: 'button', 'aria-label': t('kategoriler.ses', { ad: kategoriEtiketi(k.sheet), tutar: para(k.tutar), durum: not(k) }), onclick: () => ac(k) },
      halka({ dilimler: [{ pay: k.pay ?? 0, sinif: asan ? 'yay asan' : 'yay' }], kalinlik: 9 }, tonla(el('span', { class: 'ton-yazi' }, ikon(k.anahtar, 28)), k.anahtar)),
      el('b', { class: asan ? 'uyari' : '' }, para(k.tutar)), el('small', {}, kategoriKisa(k.sheet)));
  }));

function not(k) {
  if (k.durum === 'butcesiz') return t('buay.butceYok');
  if (k.durum === 'asan') return t('kategoriler.asildi', { tutar: para(k.fark), butce: para(k.butce) });
  return k.fark === 0 ? t('buay.butceTam') : t('kategoriler.kaldi', { tutar: para(k.fark) });
}

function kategoriPaneliAc(k, ay, duzenlenir, kaydedince) {
  const p = panelAc(kategoriEtiketi(k.sheet),
    el('div', { class: 'dev-satir' },
      el('div', {}, el('b', { class: 'dev' }, para(k.tutar)), el('div', { class: k.durum === 'asan' ? 'soluk uyari' : 'soluk' }, not(k))),
      duzenlenir ? el('button', { type: 'button', class: 'hap dolu-hap', onclick: () => { p.close(); butcePaneliAc({ sheet: k.sheet, kaydedince }); } }, t('butce.pay')) : null),
    detayKur(k, ay));
}

function odemeGorunumu(o) {
  const ay = ayKisa(o.aylar.at(-1).ay), toplam = el('b');
  sigdir(toplam, para(o.toplam));
  if (!o.yontemler.some((y) => y.aylik.some((v) => v > 0))) return [bos()];
  const enCok = Math.max(1, ...o.aylar.map((_, i) => o.yontemler.reduce((n, y) => n + Math.max(0, y.aylik[i]), 0)));
  return [
    el('section', { class: 'kart ortala' }, halka({ sinif: 'pasta', kalinlik: 12, dilimler: o.yontemler.map((y) => ({ pay: y.pay, sinif: 'ton-yay', ad: y.id })) },
      toplam, el('small', {}, ay))),
    el('section', { class: 'kart izgara-dort' }, ...o.yontemler.map((y) => el('div', { role: 'img', 'aria-label': t('genel.ayTutar', { ay: odemeEtiketi(y.sheet), tutar: para(y.tutar) }) },
      karo(y.id, 'orta-boy'), el('b', {}, para(Math.round(y.tutar))), el('small', {}, t('kategoriler.odemePay', { ad: odemeKisa(y.sheet), oran: yuzde(y.pay) }))))),
    el('section', { class: 'kart yigin', role: 'img', 'aria-label': t('kategoriler.odemeGrafik') }, ...o.aylar.map((a, i) => el('div', {},
      el('span', { class: 'kule' }, ...o.yontemler.filter((y) => y.aylik[i] > 0).reverse().map((y) => {
        const c = tonla(el('i', { class: 'ton-dolu' }), y.id);
        c.style.height = `${(y.aylik[i] / enCok) * 100}%`;
        return c;
      })), el('small', { class: i === o.aylar.length - 1 ? 'secili' : '' }, ayKisa(a.ay))))),
  ];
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
