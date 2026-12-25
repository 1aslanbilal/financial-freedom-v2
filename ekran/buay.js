import { ayAdi, gunAdi, odemeEtiketi, para, sayi, t, yakinGun, yuzde } from '../i18n/index.js';
import { veri } from '../data/index.js';
import { kategoriBul } from '../lib/eslesme.js';
import { grafikHesapla, SAG, SOL, TABAN } from '../lib/grafik.js';
import { ayOzeti } from '../lib/ozet.js';
import { ayKaydir, bugun, tarihOku, tarihYaz } from '../lib/tarih.js';
import { ayarlariAc } from './ayarlar.js';
import { gelirPaneliAc } from './gelir.js';
import { atlananMetni, bekleyenSatiri } from './bekleyen.js';
import { ad, bekliyorIsareti, durumEtiketi, el, ikon, kisaDugme, svg } from './ortak.js';

export function buayEkrani() {
  let { yil, ay } = tarihOku(bugun());
  let istek = 0;
  let gelir = null;

  const baslik = el('h1', { 'aria-live': 'polite' });
  const onceki = el('button', { type: 'button', class: 'ok', 'aria-label': t('buay.oncekiAy'), onclick: () => git(-1) }, ikon('geri', 20));
  const sonraki = el('button', { type: 'button', class: 'ok', 'aria-label': t('buay.sonrakiAy'), onclick: () => git(1) }, ikon('ileri', 20));
  const govde = el('div', { class: 'govde' });

  function git(fark) {
    ({ yil, ay } = ayKaydir(yil, ay, fark));
    ciz();
    govde.scrollTop = 0;
  }
  const gelirAc = () => gelirPaneliAc({ yil, ay, kaydedince: ciz });

  async function ciz() {
    const bu = ++istek;
    baslik.textContent = ayAdi(yil, ay);
    let v;
    try {
      v = await veri.yilVerisi(yil);
    } catch {
      if (bu === istek) govde.replaceChildren(el('p', { class: 'yakinda' }, t('buay.hata')));
      return;
    }
    if (bu !== istek) return; // bu arada başka aya geçildi
    // Kayıt bulunan yıllar ve içinde bulunulan yıl arasında gezilir.
    const yillar = [...v.yillar, tarihOku(bugun()).yil];
    onceki.disabled = ay === 1 && yil <= Math.min(...yillar);
    sonraki.disabled = ay === 12 && yil >= Math.max(...yillar);
    gelir = v.gelirler[ay - 1] ?? null;
    const o = ayOzeti({ kayitlar: v.kayitlar, butceler: v.butceler, gelir, hedefOrani: v.hedefOrani, yil, ay, bugun: bugun() });
    govde.replaceChildren(...[bekleyenSatiri({ yalnizUyari: true }), atlanan(), toplamKarti(o, gelirAc), grafik(o, yil, ay), birikimKarti(o, v.hedefOrani, gelirAc), hareketler(o), buyukler(o)].filter(Boolean));
  }
  ciz();

  return {
    kok: el('div', { class: 'ekran buay' },
      el('header', { class: 'bas' },
        el('div', { class: 'ay-sec' }, onceki, el('div', {}, baslik, durumEtiketi()), sonraki),
        el('button', { type: 'button', class: 'yuvarlak kartli', 'aria-label': t('ayarlar.baslik'), onclick: () => ayarlariAc({ yil, ay, gelir, degisince: ciz }) }, ikon('ayarlar', 22))),
      govde),
    uyan: ciz,
  };
}

function atlanan() {
  const metin = atlananMetni();
  return metin && el('p', { class: 'serit-not uyari' }, metin);
}

function toplamKarti(o, gelirAc) {
  const asti = o.butce > 0 && o.butceFarki > 0;
  const metin = !o.butce ? t('buay.butceYok')
    : o.butceFarki === 0 ? t('buay.butceTam')
      : t(asti ? 'buay.butceAsti' : 'buay.butceKaldi', { tutar: para(Math.abs(o.butceFarki)) });
  return el('section', { class: 'kart' },
    el('div', { class: 'toplam' }, para(o.toplam)),
    el('div', { class: asti ? 'butce uyari' : 'butce' }, metin),
    el('div', { class: 'kisa-dugmeler' }, kisaDugme('gelir', t('gelir.baslik'), gelirAc), kisaDugme('yil', t('yil.baslik'), '#yil')));
}

const yol = (noktalar) => noktalar.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`).join(' ');
const binli = (v) => (v >= 1000 ? t('grafik.bin', { n: sayi(v / 1000) }) : sayi(v));

function grafik(o, yil, ay) {
  const g = grafikHesapla(o);
  const { alt, ust } = g.gercek;
  const cizim = [];
  const ekle = (ad, ozellik, ...c) => cizim.push(svg(ad, ozellik, ...c));

  for (const { v, y } of g.izgara) {
    ekle('line', { class: 'izgara', x1: SOL, x2: SAG, y1: y, y2: y });
    ekle('text', { class: 'eksen kucuk', x: 20, y: y + 4 }, binli(v));
  }
  if (alt.length) {
    const kapanis = ust.length ? [[g.uc[0], g.butceY], [g.uc[0], TABAN]] : [[g.uc[0], TABAN]];
    ekle('path', { class: 'dolgu', d: `${yol([...alt, ...kapanis, [SOL, TABAN]])} Z` });
  } else if (ust.length) {
    ekle('path', { class: 'dolgu', d: `${yol([[SOL, g.butceY], [g.uc[0], g.butceY], [g.uc[0], TABAN], [SOL, TABAN]])} Z` });
  }
  if (ust.length) ekle('path', { class: 'dolgu asan', d: `${yol([...ust, [g.uc[0], g.butceY], [ust[0][0], g.butceY]])} Z` });
  if (g.butceY !== null) ekle('line', { class: 'butce-cizgi', x1: SOL, x2: SAG, y1: g.butceY, y2: g.butceY });
  if (alt.length) ekle('path', { class: 'cizgi', d: yol(alt) });
  if (ust.length) ekle('path', { class: 'cizgi asan', d: yol(ust) });
  if (g.plan.alt.length) ekle('path', { class: 'cizgi plan', d: yol(g.plan.alt) });
  if (g.plan.ust.length) ekle('path', { class: 'cizgi plan asan', d: yol(g.plan.ust) });
  if (g.uc) ekle('circle', { class: ust.length ? 'uc asan' : 'uc', cx: g.uc[0], cy: g.uc[1], r: 6 });
  if (g.butceY !== null) ekle('text', { class: 'butce-yazi', x: 62, y: Math.max(12, g.butceY - 8) }, t('grafik.butce', { tutar: para(o.butce) }));

  const asimGunu = o.asimGunu && gunAdi(tarihYaz(yil, ay, o.asimGunu));
  const x = g.asimX === null ? null : Math.min(SAG - 32, Math.max(SOL + 32, g.asimX));
  if (x === null || x > SOL + 50) ekle('text', { class: 'eksen', x: SOL, y: 175 }, '1');
  if (x === null || x < SAG - 60) ekle('text', { class: 'eksen son', x: SAG, y: 175 }, String(o.gunler));
  if (x !== null) ekle('text', { class: 'eksen asim', x, y: 175 }, asimGunu);

  const ozet = [t('grafik.ozet', { ay: ayAdi(yil, ay), toplam: para(o.toplam) }),
    asimGunu && t('grafik.asim', { butce: para(o.butce), gun: asimGunu })].filter(Boolean).join(' ');
  return svg('svg', { class: 'grafik', viewBox: '0 0 390 180', role: 'img', 'aria-label': ozet }, ...cizim);
}

function birikimKarti({ birikim: b, donem }, hedefOrani, gelirAc) {
  if (!b) {
    return el('section', { class: 'kart gelir-yok' },
      el('div', {}, el('div', { class: 'baslik' }, t('birikim.gelirYok')), el('div', { class: 'soluk' }, t('birikim.gelirYokNot'))),
      kisaDugme('gelir', t('gelir.baslik'), gelirAc));
  }
  const cubuk = el('div', { class: 'dolu' });
  cubuk.style.width = `${b.ilerleme * 100}%`;
  const hedef = yuzde(hedefOrani);
  const asti = b.tutar < 0;
  return el('section', { class: 'kart' },
    el('div', { class: 'ikili' },
      el('div', {}, el('div', { class: 'soluk' }, t(asti ? 'yil.asan' : `birikim.${donem}`)),
        el('div', { class: asti ? 'buyuk uyari' : 'buyuk iyi' }, para(Math.abs(b.tutar)))),
      el('div', {}, el('div', { class: 'soluk' }, t('birikim.hedef')), el('div', { class: 'buyuk' }, para(b.hedef)))),
    el('div', { class: 'cubuk', role: 'img', 'aria-label': t('birikim.cubuk', { oran: yuzde(b.ilerleme) }) }, cubuk),
    el('div', { class: 'soluk' }, b.oran === null || b.oran < 0
      ? t('birikim.oranEksi', { hedef })
      : t('birikim.oran', { yuzde: Math.round(b.oran * 100), oran: yuzde(b.oran), hedef })));
}

function hareketler({ sonHareketler }) {
  if (!sonHareketler.length) return null;
  return el('section', { class: 'kart liste' }, el('h2', {}, t('buay.sonHareketler')),
    ...sonHareketler.map((k) => el('div', { class: 'hareket' },
      el('span', { class: 'daire' }, ikon(kategoriBul(k.kategori)?.id, 20)),
      el('span', { class: 'ad' }, el('span', {}, ad(k)), el('span', { class: 'soluk' }, `${yakinGun(k.tarih)}, ${odemeEtiketi(k.odeme)}`, bekliyorIsareti(k))),
      el('span', { class: 'para' }, para(k.tutar)))));
}

function buyukler({ enBuyukler, onlarsiz }) {
  if (!enBuyukler.length) return null;
  return el('section', { class: 'kart liste' }, el('h2', {}, t('buay.ucBuyuk')),
    el('div', { class: 'soluk' }, t('buay.onlarsiz', { tutar: para(onlarsiz) })),
    ...enBuyukler.map((k) => el('div', { class: 'satir' }, el('span', { class: 'ad' }, ad(k), bekliyorIsareti(k)), el('span', { class: 'para' }, para(k.tutar)))));
}
