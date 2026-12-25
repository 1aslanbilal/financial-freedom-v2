import { ayKisa, ayYalin, para, sayi, t, yuzde } from '../i18n/index.js';
import { veri } from '../data/index.js';
import { izgaraAdimi } from '../lib/grafik.js';
import { HEDEF_ORANI } from '../lib/ozet.js';
import { bugun, tarihOku } from '../lib/tarih.js';
import { sutun, yilOzeti } from '../lib/yil.js';
import { gelirPaneliAc } from './gelir.js';
import { el, ikon, kisaDugme, ornekEtiketi } from './ortak.js';
import { yilSecici } from './secici.js';

const TABAN = 24, BOY = 226; // px, taslaktaki grafik ölçüleri

export function yilEkrani() {
  let { yil, ay } = tarihOku(bugun());
  let istek = 0;

  const baslik = el('h1');
  const secici = yilSecici((y) => { yil = y; ciz(); });
  const govde = el('div', { class: 'govde dolgulu' });

  async function ciz() {
    const bu = ++istek;
    baslik.textContent = t('yil.ozeti', { yil });
    let v;
    try {
      v = await veri.yilVerisi(yil);
    } catch {
      if (bu === istek) govde.replaceChildren(el('p', { class: 'yakinda' }, t('buay.hata')));
      return;
    }
    if (bu !== istek) return;
    secici.guncelle(v.yillar, yil);
    const o = yilOzeti({ ...v, yil, bugun: bugun() });
    const ayKarti = el('section', { class: 'kart', 'aria-live': 'polite' });
    const sutunlar = grafik(o.aylar, (yeni) => { ay = yeni; sec(); });
    const sec = () => { sutunlar.sec(ay); ayKartiniDoldur(ayKarti, o.aylar[ay - 1], () => gelirPaneliAc({ yil, ay, kaydedince: ciz })); };
    sec();
    govde.replaceChildren(...[ust(o), sutunlar.kok, ayKarti, ozetSatirlari(o)].filter(Boolean));
  }
  ciz();

  return {
    kok: el('div', { class: 'ekran' },
      el('header', { class: 'bas' },
        el('div', { class: 'geri-baslik' },
          el('a', { class: 'yuvarlak kartli', href: '#buay', 'aria-label': t('yil.don') }, ikon('geri', 20)),
          el('div', {}, baslik, ornekEtiketi())),
        secici.kok),
      govde),
    uyan: ciz,
  };
}

function ust(o) {
  const satir = (tutar, metin, sinif = '') => [el('div', { class: `toplam ${sinif}` }, para(tutar)), el('div', { class: 'butce' }, metin)];
  let icerik;
  if (o.gelecek) icerik = satir(o.harcama, t('yil.planlanan'));
  else if (o.birikim === null) icerik = satir(o.harcama, t('yil.gelirYok'));
  else if (o.birikim < 0) icerik = satir(-o.birikim, t('yil.asti'), 'uyari');
  else icerik = satir(o.birikim, o.oran === null ? t('yil.biriktirdinSade') : t('yil.biriktirdin', { yuzde: Math.round(o.oran * 100), oran: yuzde(o.oran) }));
  if (o.birikim !== null && o.gelirsizAy) icerik.push(el('div', { class: 'soluk' }, t('yil.eksikAy', { adet: o.gelirsizAy })));
  return el('div', { class: 'ust' }, ...icerik);
}

function grafik(aylar, sec) {
  const enCok = Math.max(...aylar.map((a) => Math.max(a.harcama, a.gelir ?? 0)));
  const tavan = (enCok || 1) * 1.1;
  const px = (v) => (v * BOY) / tavan;
  const binli = tavan >= 4000;
  const cizgiler = [];
  if (enCok) {
    const adim = izgaraAdimi(tavan, 5, [1, 2, 2.5, 5, 10]);
    for (let v = 0; v < tavan; v += adim) {
      const c = el('div', { class: 'yil-cizgi' }, v ? el('span', {}, sayi(binli ? v / 1000 : v)) : null);
      c.style.bottom = `${TABAN + px(v)}px`;
      cizgiler.push(c);
    }
  }
  const parca = (sinif, alt, boy) => {
    if (boy <= 0) return null;
    const d = el('span', { class: `parca ${sinif}` });
    d.style.bottom = `${TABAN + alt}px`;
    d.style.height = `${Math.max(2, boy)}px`;
    return d;
  };
  const dugmeler = aylar.map((a) => {
    const s = sutun(a);
    const ara = s.harcama > 0 ? 2 : 0; // iki renk arasında ince boşluk
    const durum = a.gelir === null ? t('birikim.gelirYok')
      : a.asan ? t('yil.sesAsan', { tutar: para(a.asan) }) : t('yil.sesBirikim', { tutar: para(a.birikim) });
    return el('button', { type: 'button', 'aria-label': t('yil.ses', { ay: ayYalin(a.ay), harcama: para(a.harcama), durum }), onclick: () => sec(a.ay) },
      parca('harcanan', 0, px(s.harcama)),
      parca('biriken', px(s.harcama) + ara, px(s.birikim) - ara),
      parca('asan', px(s.harcama) + ara, px(s.asan) - ara),
      el('span', { class: 'ay' }, ayKisa(a.ay)));
  });
  const aciklama = (sinif, metin) => el('span', { class: 'isaret' }, el('i', { class: sinif }), metin);
  return {
    kok: el('section', { class: 'kart yil-kart' },
      el('div', { class: 'yil-grafik' }, ...cizgiler, el('div', { class: 'sutunlar' }, ...dugmeler)),
      el('div', { class: 'aciklamalar' },
        aciklama('biriken', t('yil.birikim')), aciklama('harcanan', t('yil.harcama')),
        aylar.some((a) => a.asan) ? aciklama('asan', t('yil.gelirAsan')) : null,
        el('span', {}, t(binli ? 'yil.birimBin' : 'yil.birim')))),
    sec: (ay) => dugmeler.forEach((d, i) => d.setAttribute('aria-pressed', i + 1 === ay)),
  };
}

function ayKartiniDoldur(kart, a, gelirAc) {
  const hucre = (ad, tutar, sinif = '') => el('div', {}, el('div', { class: 'kucuk-ad' }, ad), el('div', { class: `deger ${sinif}` }, para(tutar)));
  const ad = el('h2', {}, ayYalin(a.ay));
  if (a.gelir === null) {
    kart.replaceChildren(
      el('div', { class: 'gelir-yok' },
        el('div', {}, ad, el('div', { class: 'soluk' }, t('birikim.gelirYok'))),
        kisaDugme('gelir', t('gelir.baslik'), gelirAc)),
      el('div', { class: 'uc-hucre' }, hucre(t('yil.harcama'), a.harcama, 'mavi')));
    return;
  }
  const durum = a.asan ? el('span', { class: 'durum uyari' }, t('yil.gelirAsildi'))
    : a.oran === null ? null
      : el('span', { class: `durum ${a.oran >= HEDEF_ORANI ? 'iyi' : 'uyari'}` }, t(a.basladi ? 'yil.tasarruf' : 'yil.tasarrufPlan', { oran: yuzde(a.oran) }));
  kart.replaceChildren(
    el('div', { class: 'baslik-satir' }, ad, durum),
    el('div', { class: 'uc-hucre' },
      hucre(t('yil.gelir'), a.gelir), hucre(t('yil.harcama'), a.harcama, 'mavi'),
      a.asan ? hucre(t('yil.asan'), a.asan, 'uyari') : hucre(t('yil.birikim'), a.birikim, 'iyi')));
}

function ozetSatirlari(o) {
  if (o.ortalama === null) return null;
  const satir = (ad, metin) => el('div', { class: 'satir' }, el('span', { class: 'ad' }, ad), el('span', { class: 'para' }, metin));
  const ayli = (a) => t('yil.ayTutar', { ay: ayYalin(a.ay), tutar: para(a.birikim) });
  return el('section', { class: 'kart satirlar' },
    satir(t('yil.ortalama'), para(o.ortalama)),
    o.enCok && o.enCok.birikim > 0 ? satir(t('yil.enCok'), ayli(o.enCok)) : null,
    // Birikimi olmayan ay "en az biriktirdiğin ay" değildir, geliri aşmıştır.
    o.enAz ? (o.enAz.birikim >= 0 ? satir(t('yil.enAz'), ayli(o.enAz))
      : satir(t('yil.enCokAsan'), t('yil.ayTutar', { ay: ayYalin(o.enAz.ay), tutar: para(o.enAz.asan) }))) : null);
}
