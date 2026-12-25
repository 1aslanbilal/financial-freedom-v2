import { ayAdi, ayKisa, gunYalin, para, sayiKisa, t, tutarYalin, yuzde } from '../i18n/index.js';
import { veri } from '../data/index.js';
import { birikimOzeti, hedefSatirlari } from '../lib/birikim.js';
import { bugun, tarihOku } from '../lib/tarih.js';
import { yaklasanlar } from '../lib/yaklasan.js';
import { gelirPaneliAc } from './gelir.js';
import { ad, bekliyorIsareti, durumEtiketi, el, kisaDugme } from './ortak.js';
import { yilSecici } from './secici.js';

export function birikimEkrani() {
  let { yil } = tarihOku(bugun());
  let istek = 0;
  let secili = null; // yaklaşan ödemelerde seçili ay: { yil, ay }
  const secici = yilSecici((y) => { yil = y; ciz(); }, { yalnizBaslamis: true });
  const govde = el('div', { class: 'govde dolgulu genis' });

  async function ciz() {
    const bu = ++istek;
    let yillar;
    try {
      // Toplam satırı geçmiş yılları, yaklaşan ödemeler sonraki yılları ister.
      const ilk = await veri.yilVerisi(yil);
      const digerleri = [...new Set([...ilk.yillar, tarihOku(bugun()).yil])].filter((y) => y !== yil);
      yillar = [ilk, ...await Promise.all(digerleri.map((y) => veri.yilVerisi(y)))];
    } catch {
      if (bu === istek) govde.replaceChildren(el('p', { class: 'yakinda' }, t('buay.hata')));
      return;
    }
    if (bu !== istek) return;
    const [{ yillar: kayitliYillar, hedefOrani, hedefler }] = yillar;
    secici.guncelle(kayitliYillar, yil);
    const buAy = tarihOku(bugun());
    // Geçmiş yılda Ocak açılır ki "Bundan sonra hep" bütün yılı doldurabilsin.
    const gelirAc = () => gelirPaneliAc({ yil, ay: yil === buAy.yil ? buAy.ay : 1, kaydedince: ciz });
    govde.replaceChildren(
      birikimKarti(birikimOzeti({ yillar, yil, hedefOrani, bugun: bugun() }), yil, gelirAc),
      ...yaklasanBolumu(yaklasanlar(yillar.flatMap((v) => v.kayitlar), bugun()), secili, (a) => { secili = a; }),
      ...hedefBolumu(hedefSatirlari(hedefler)));
  }
  ciz();

  return {
    kok: el('div', { class: 'ekran' },
      el('header', { class: 'bas' }, el('div', {}, el('h1', {}, t('gezinme.birikim')), durumEtiketi()), secici.kok),
      govde),
    uyan: ciz,
  };
}

function birikimKarti(b, yil, gelirAc) {
  const toplam = b.toplam && el('div', { class: 'soluk toplam-satiri' },
    t(b.toplam.tutar < 0 ? 'birikim.toplamAsti' : 'birikim.toplam', { yil: b.toplam.ilkYil, tutar: para(Math.abs(b.toplam.tutar)) }));
  if (b.durum === 'gelirYok') {
    return el('section', { class: 'kart birikim' },
      el('div', { class: 'gelir-yok' },
        el('div', {}, el('div', { class: 'soluk' }, t('birikim.yil', { yil })), el('div', { class: 'baslik' }, t('birikim.gelirYok'))),
        kisaDugme('gelir', t('gelir.baslik'), gelirAc)),
      toplam);
  }
  const asti = b.durum === 'asti';
  const alt = asti ? t('birikim.geliriAsti')
    : b.durum === 'kaldi' ? t('birikim.hedefeKaldi', { tutar: para(b.fark) })
      : b.fark ? t('birikim.hedefiGecti', { tutar: para(b.fark) }) : t('birikim.hedefTam');
  return el('section', { class: 'kart birikim' },
    el('div', { class: 'ikili' },
      el('div', {}, el('div', { class: 'soluk' }, asti ? t('yil.asan') : t('birikim.yil', { yil })),
        el('div', { class: asti ? 'buyuk uyari' : 'buyuk iyi' }, para(Math.abs(b.birikim)))),
      el('div', {}, el('div', { class: 'soluk' }, t('birikim.hedef')), el('div', { class: 'buyuk' }, para(b.hedef)))),
    ilerleme(b),
    el('div', { class: 'soluk' }, alt),
    toplam);
}

function ilerleme(b) {
  const dolu = el('div', { class: 'git' });
  dolu.style.width = `${b.ilerleme * 100}%`;
  const kok = el('div', { class: 'ilerle', role: 'img', 'aria-label': t('birikim.cubuk', { oran: yuzde((b.yuzde ?? 0) / 100) }) },
    el('div', { class: 'yol' }), dolu);
  if (b.yuzde !== null) {
    const rozet = el('div', { class: b.yuzde > 99 ? 'rozet uzun' : 'rozet' }, yuzde(b.yuzde / 100));
    rozet.style.left = `clamp(24px, ${b.ilerleme * 100}%, 100% - 24px)`;
    kok.append(rozet);
  }
  return kok;
}

const bolumBasligi = (metin, tutar) => el('div', { class: 'bolum' }, el('h2', {}, metin), tutar ? el('b', {}, tutar) : null);

function yaklasanBolumu({ toplam, aylar }, onceki, secildi) {
  if (!aylar.length) {
    return [bolumBasligi(t('yaklasan.baslik')), el('section', { class: 'kart odeme-yok' }, t('yaklasan.yok'))];
  }
  const enCok = Math.max(...aylar.map((a) => a.toplam));
  const kart = el('section', { class: 'kart odemeler', 'aria-live': 'polite' });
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
    const a = aylar[i];
    secildi({ yil: a.yil, ay: a.ay });
    sutunlar.forEach((s, j) => s.setAttribute('aria-pressed', i === j));
    kart.replaceChildren(
      el('div', { class: 'baslik-satir' }, el('h2', {}, t('yaklasan.ay', { ay: ayAdi(a.yil, a.ay) })), el('span', { class: 'para' }, para(a.toplam))),
      ...(a.odemeler.length ? a.odemeler.map(odeme) : [el('p', { class: 'soluk bos-ay' }, t('yaklasan.ayBos'))]));
  }
  const eski = onceki ? aylar.findIndex((a) => a.yil === onceki.yil && a.ay === onceki.ay) : -1;
  sec(eski >= 0 ? eski : aylar.findIndex((a) => a.odemeler.length));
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

function hedefBolumu(hedefler) {
  if (!hedefler.length) return [];
  return [bolumBasligi(t('hedefler.baslik')), el('section', { class: 'kart hedefler' },
    ...hedefler.map((h) => el('div', { class: 'hedef' },
      el('div', { class: 'ad-tutar' }, el('span', { class: 'ad' }, h.ad),
        el('span', { class: 'para' }, para(h.biriken), h.pay === null ? null : el('span', { class: 'soluk' }, ` ${t('hedefler.bolu', { n: tutarYalin(h.hedef) })}`))),
      h.pay === null ? null : inceCubuk(h.pay, ''))))];
}
