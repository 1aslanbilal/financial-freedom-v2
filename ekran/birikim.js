import { ayAdi, aydaAdi, ayKisa, gunYalin, isaretli, kalanAdi, kisaAyYil, para, sayiKisa, t, yuzde } from '../i18n/index.js';
import { acilDus } from '../lib/acil.js';
import { hedefDagit, ozgurluk, sonGelir, yillikGider } from '../lib/hedef.js';
import { kalanOzeti } from '../lib/kalan.js';
import { portfoyOzeti, VARLIKLAR, varlikToplami } from '../lib/portfoy.js';
import { bugun } from '../lib/tarih.js';
import { yaklasanlar } from '../lib/yaklasan.js';
import { hedefDetayiAc } from './alim.js';
import { hedefCizimi, ozgurlukYolu } from './cizim.js';
import { denemePaneliAc } from './deneme.js';
import { gelirPaneliAc } from './gelir.js';
import { hedeflerPaneliAc } from './hedefler.js';
import { ad, bekliyorIsareti, butunYillar, durumEtiketi, el, ikon } from './ortak.js';
import { varlikPaneliAc } from './varlik.js';

export function birikimEkrani() {
  let istek = 0;
  let secili = null; // yaklaşan ödemelerde seçili ay: { yil, ay }
  let hedefleriAc = null;
  const ayar = el('button', { type: 'button', class: 'yuvarlak kartli', hidden: true, 'aria-label': t('hedefler.duzenle'), onclick: () => hedefleriAc() }, ikon('ayarlar', 22));
  const govde = el('div', { class: 'govde dolgulu genis' });

  async function ciz() {
    const bu = ++istek;
    let v;
    try { v = await butunYillar(); } catch {
      if (bu === istek) govde.replaceChildren(el('p', { class: 'yakinda' }, t('buay.hata')));
      return;
    }
    if (bu !== istek) return;
    const gun = bugun();
    const ozet = portfoyOzeti(v);
    const { guncel, cekilen } = ozet ? acilDus(ozet.son, v.kayitlar, gun) : {};
    const p = ozet && { ...ozet, son: guncel, toplam: varlikToplami(guncel), cekilen };
    const gelir = sonGelir(v.gelirler);
    const aylik = gelir === null ? null : gelir * v.hedefOrani;
    const aylikGider = yillikGider(v.kayitlar, gun) / 12;
    const hedefler = hedefDagit({ hedefler: v.hedefler, toplam: p?.toplam ?? null, aylik, guncelleme: p?.son.tarih, bugun: gun, cekilen });
    const o = p && ozgurluk({ toplam: p.toplam, aylikGider, aylik, bugun: gun });
    ayar.hidden = !v.duzenlenir;
    hedefleriAc = () => hedeflerPaneliAc({ hedefler: v.hedefler, hedefOrani: v.hedefOrani, kaydedince: ciz });
    const guncelle = v.duzenlenir ? () => varlikPaneliAc({ son: p?.son ?? null, kaydedince: ciz }) : null;
    const kalan = v.duzenlenir ? kalanOzeti({ ...v, bugun: gun }) : null;
    const yaklasan = yaklasanlar(v.kayitlar, gun);
    govde.replaceChildren(...[
      p ? portfoyKarti(p, guncelle) : guncelle && bosKart(guncelle),
      kalan && kalanKarti(kalan, {
        ekle: () => varlikPaneliAc({ son: p.son, kalan: kalan.tutar, kaydedince: ciz }),
        gelirGir: () => gelirPaneliAc({ ...kalan.eksikAy, kaydedince: ciz }),
      }),
      hedefKarti(hedefler, v.duzenlenir ? (hedef) => hedefDetayiAc({ hedef, hedefler: v.hedefler, varliklar: p ? [p.son] : [], duzenle: hedefleriAc, kaydedince: ciz }) : null),
      o && ozgurlukKarti({ ...o, yillikGider: aylikGider * 12, yaklasan: yaklasan.toplam, kalan: p.toplam - yaklasan.toplam }, () => denemePaneliAc({ toplam: p.toplam, aylikGider, aylik: aylik ?? 0 })),
      ...yaklasanBolumu(yaklasan, secili, (a) => { secili = a; }),
    ].filter(Boolean));
  }
  ciz();

  return {
    kok: el('div', { class: 'ekran' },
      el('header', { class: 'bas' }, el('div', {}, el('h1', {}, t('gezinme.birikim')), durumEtiketi()), ayar),
      govde),
    uyan: ciz,
  };
}

const bosKart = (guncelle) => el('section', { class: 'kart' },
  el('button', { type: 'button', class: 'kesik-dugme', onclick: guncelle }, ikon('ekle', 22), t('varlik.gir')));

function portfoyKarti(p, guncelle) {
  const parcalar = VARLIKLAR.filter((a) => p.son[a] > 0);
  const cubuk = el('div', { class: 'parcalar', 'aria-hidden': 'true' }, ...parcalar.map((a) => {
    const i = el('i', { class: a });
    i.style.flexGrow = p.son[a];
    return i;
  }));
  return el('section', { class: 'kart' },
    el('div', { class: 'dev-satir' }, el('b', { class: 'dev' }, para(p.toplam)),
      guncelle && el('button', { type: 'button', class: 'yuvarlak', 'aria-label': t('varlik.baslik'), onclick: guncelle }, ikon('ekle', 22))),
    p.degisim ? el('div', { class: p.degisim < 0 ? 'artis uyari' : 'artis' },
      p.ay ? t('varlik.ayda', { tutar: isaretli(p.degisim), ayda: aydaAdi(p.ay.ay) }) : isaretli(p.degisim)) : null,
    p.cekilen ? el('div', { class: 'artis uyari' }, t('varlik.acil', { tutar: para(p.cekilen) })) : null,
    cubuk,
    el('div', { class: 'parca-adlari' }, ...parcalar.map((a) => el('small', { class: 'isaret' }, el('i', { class: a }), t('genel.ayTutar', { ay: t(`varlik.${a}`), tutar: para(p.son[a]) })))));
}

/** Biten aylardan kalan tutar. Kullanıcı kaydetmeden birikime eklenmez. */
function kalanKarti({ eksikAy, ...k }, { ekle, gelirGir }) {
  if (k.tutar === 0) return null;
  return el('section', { class: 'kart kalan-kart' }, ...(eksikAy
    ? [el('button', { type: 'button', class: 'kesik-dugme', onclick: gelirGir }, ikon('ekle', 22), t('kalan.gelirGir', { ay: ayAdi(eksikAy.yil, eksikAy.ay) }))]
    : [el('div', {}, el('small', {}, kalanAdi(k)), el('b', { class: k.tutar < 0 ? 'uyari' : '' }, para(Math.abs(k.tutar)))),
      el('button', { type: 'button', class: 'hap', onclick: ekle }, t(k.tutar < 0 ? 'kalan.dus' : 'kalan.ekle'))]));
}

function hedefKarti(hedefler, ac) {
  if (!hedefler.length) return null;
  const dortlu = hedefler.length === 4; // dördü tek satıra sığar, çizimler küçülür
  return el('section', { class: dortlu ? 'kart izgara-uc hedef-kart dortlu' : 'kart izgara-uc hedef-kart', 'aria-label': t('hedefler.baslik') }, ...hedefler.map((h) => {
    const alt = h.durum === 'hazir' ? t('hedefler.hazir') : h.tarih ? kisaAyYil(h.tarih.yil, h.tarih.ay) : yuzde(h.pay);
    return el('button', { type: 'button', disabled: !ac, onclick: () => ac(h),
      'aria-label': t('hedefler.ses', { ad: h.ad, biriken: para(h.biriken), hedef: para(h.hedef), durum: alt }) },
    hedefCizimi(h.ad, h.pay, dortlu ? 60 : undefined), el('b', {}, h.ad), el('small', { class: h.durum === 'hazir' ? 'iyi' : '' }, alt));
  }));
}

const ozgurlukKarti = (o, dene) => el('section', { class: 'kart' },
  el('div', { class: 'baslik-satir' }, el('h2', {}, t('ozgurluk.baslik')), el('b', { class: 'ozgurluk-yili' }, o.tarih ? String(o.tarih.yil) : '–')),
  ozgurlukYolu(o.pay),
  el('dl', { class: 'ozgurluk-bilgi' }, ...[
    ['gereken', para(Math.round(o.gereken))], ['ulasilan', yuzde(o.pay, 1)],
    ['gider', para(Math.round(o.yillikGider))], ['yeter', t('sure.ay', { n: sayiKisa(o.yeterAy) })],
    ['yaklasan', para(Math.round(o.yaklasan))], ['kalan', para(Math.round(o.kalan))],
  ].map(([ad, deger]) => el('div', {}, el('dt', {}, t(`ozgurluk.${ad}`)), el('dd', { class: ad === 'kalan' && o.kalan < 0 ? 'uyari' : '' }, deger)))),
  el('button', { type: 'button', class: 'hap dolu-hap simgeli tam-en', onclick: dene }, ikon('deneme', 20), t('deneme.baslik')));

const bolumBasligi = (metin, tutar) => el('div', { class: 'bolum' }, el('h2', {}, metin), tutar ? el('b', {}, tutar) : null);

function yaklasanBolumu({ toplam, aylar }, onceki, secildi) {
  if (!aylar.length) {
    return [bolumBasligi(t('yaklasan.baslik')), el('section', { class: 'kart odeme-yok' }, t('yaklasan.yok'))];
  }
  const enCok = Math.max(...aylar.map((a) => a.toplam));
  // Liste kapalı başlar; aya dokununca açılır, yeniden dokununca kapanır.
  let acik = -1;
  const kart = el('section', { class: 'kart odemeler', hidden: true, 'aria-live': 'polite' });
  const sutunlar = aylar.map((a, i) => {
    const boy = el('span', { class: 'boy' });
    boy.style.height = `${a.toplam > 0 ? Math.max(3, Math.round((a.toplam / enCok) * 62)) : 0}px`;
    return el('button', { type: 'button', 'aria-label': t('genel.ayTutar', { ay: ayAdi(a.yil, a.ay), tutar: para(a.toplam) }), onclick: () => sec(i) },
      el('span', { class: 'deger' }, a.toplam ? t('yaklasan.bin', { n: sayiKisa(a.toplam / 1000) }) : ''), boy,
      el('span', { class: 'ay' }, ayKisa(a.ay)),
      // Yıl yalnızca değiştiği yerde yazar.
      el('span', { class: 'yil' }, i && a.ay === 1 ? String(a.yil) : ''));
  });
  function sec(i) {
    acik = acik === i ? -1 : i;
    const a = aylar[acik];
    secildi(a ? { yil: a.yil, ay: a.ay } : null);
    sutunlar.forEach((s, j) => s.setAttribute('aria-pressed', acik === j));
    kart.hidden = !a;
    if (!a) return;
    kart.replaceChildren(
      el('div', { class: 'baslik-satir' }, el('h2', {}, t('yaklasan.ay', { ay: ayAdi(a.yil, a.ay) })), el('span', { class: 'para' }, para(a.toplam))),
      ...(a.odemeler.length ? a.odemeler.map(odeme) : [el('p', { class: 'soluk bos-ay' }, t('yaklasan.ayBos'))]));
  }
  const eski = onceki ? aylar.findIndex((a) => a.yil === onceki.yil && a.ay === onceki.ay) : -1;
  if (eski >= 0) sec(eski);
  return [bolumBasligi(t('yaklasan.baslik'), para(toplam)), el('div', { class: 'odeme-sutunlari' }, ...sutunlar), kart];
}

function inceCubuk(pay, sinif) {
  const dolu = el('div', { class: `dolu ${sinif}` });
  dolu.style.width = `${pay * 100}%`;
  return el('div', { class: 'cubuk ince', 'aria-hidden': 'true' }, dolu);
}

const odeme = (k) => el('div', { class: 'odeme-satir' },
  el('div', { class: 'ad-tutar' }, el('span', { class: 'ad' }, ad(k), bekliyorIsareti(k)), el('span', { class: 'para' }, para(k.tutar))),
  k.taksit ? inceCubuk(k.taksit.no / k.taksit.adet, 'harcanan') : null,
  el('div', { class: 'kucuk-ad' }, k.taksit ? t('yaklasan.taksit', { gun: gunYalin(k.tarih), ...k.taksit }) : gunYalin(k.tarih)));
