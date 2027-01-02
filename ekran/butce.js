import { ayKisa, kategoriKisa, kategoriEtiketi, para, t, yazilanTutar } from '../i18n/index.js';
import { veri } from '../data/index.js';
import { butceListesi, gelirDagilimi, kategoriGecmisi } from '../lib/butce.js';
import { gelirTusla } from '../lib/gelir.js';
import { sonGelir } from '../lib/hedef.js';
import { bugun } from '../lib/tarih.js';
import { butunYillar, durumEtiketi, el, ikon, karo, kaydetAlani, panelAc, sigdir, sutunGrafigi, tuslariDinle, tusTakimi } from './ortak.js';

export function butcelerEkrani() {
  let istek = 0;
  const govde = el('div', { class: 'govde dolgulu genis' });

  async function ciz() {
    const bu = ++istek;
    let v;
    try { v = await butunYillar(); } catch {
      if (bu === istek) govde.replaceChildren(el('p', { class: 'yakinda' }, t('buay.hata')));
      return;
    }
    if (bu !== istek) return;
    const liste = butceListesi({ kategoriler: veri.kategoriler(), butceler: v.butceler });
    govde.replaceChildren(dagilimKarti(gelirDagilimi({ butceler: v.butceler, gelir: sonGelir(v.gelirler), hedefOrani: v.hedefOrani })),
      el('section', { class: 'kart izgara-uc' }, ...liste.map((b) => el('button', { type: 'button', disabled: !v.duzenlenir, onclick: () => butcePaneliAc({ sheet: b.sheet, kaydedince: ciz }) },
        b.tutar ? karo(b.anahtar, 'buyuk') : el('span', { class: 'karo buyuk bos' }, ikon(b.anahtar)),
        el('b', { class: b.tutar ? '' : 'mavi' }, b.tutar ? para(b.tutar) : t('butce.ekle')), el('small', {}, kategoriKisa(b.sheet))))));
  }
  ciz();

  return {
    kok: el('div', { class: 'ekran' },
      el('header', { class: 'bas' }, el('div', { class: 'geri-baslik' },
        el('a', { class: 'yuvarlak kartli', href: '#kategoriler', 'aria-label': t('butce.don') }, ikon('geri', 20)),
        el('div', {}, el('h1', {}, t('butce.baslik')), durumEtiketi()))),
      govde),
    uyan: ciz,
  };
}

function dagilimKarti({ butce, birikim, bosta }) {
  const parcalar = birikim === null ? [] : [['harcanan', butce, 'butce.pay'], ['biriken', birikim, 'butce.birikim'],
    bosta < 0 ? ['asan', -bosta, 'butce.asan'] : ['kalan', bosta, 'butce.bosta']].filter(([, n]) => n > 0);
  const cubuk = el('div', { class: 'bolunmus', 'aria-hidden': 'true' }, ...parcalar.map(([sinif, n]) => {
    const i = el('i', { class: sinif });
    i.style.flexGrow = n;
    return i;
  }));
  return el('section', { class: 'kart' },
    el('div', { class: 'baslik-satir' }, el('b', { class: 'dev' }, para(butce)), el('small', {}, t('butce.ayda'))),
    ...(parcalar.length ? [cubuk, el('div', { class: 'aciklamalar' }, ...parcalar.map(([sinif, n, metin]) =>
      el('span', { class: 'isaret' }, el('i', { class: sinif }), t(metin, { tutar: para(n) }))))] : []));
}

/** sheet: kategorinin Sheet'teki adı. */
export async function butcePaneliAc({ sheet, kaydedince }) {
  let v;
  try { v = await butunYillar(); } catch { return; }
  const [b] = butceListesi({ kategoriler: [sheet], butceler: v.butceler.filter((x) => kategoriEtiketi(x.kategori) === kategoriEtiketi(sheet)) });
  const { aylar, ortalama } = kategoriGecmisi({ kayitlar: v.kayitlar, anahtar: b.anahtar, bugun: bugun() });
  let metin = b.tutar ? String(b.tutar) : '', dokunuldu = false;
  const tutar = el('div', { class: 'tutar', 'aria-live': 'polite' });
  const grafik = el('div');
  const deger = () => Number(metin) || 0;

  function bas(k) {
    if (kaydet.mesgul()) return;
    // Hazır gelen tutarın üstüne yazmaya başlayınca eskisi silinir.
    metin = gelirTusla(!dokunuldu && /^[0-9]$/.test(k) ? '' : metin, k);
    dokunuldu = true;
    guncelle();
  }
  const kaydet = kaydetAlani({
    yaz: () => veri.butceKaydet({ kategori: b.sheet, tutar: deger() }),
    bitince: () => { p.close(); kaydedince(); },
  });
  function guncelle() {
    sigdir(tutar, yazilanTutar(metin));
    tutar.classList.toggle('bos', !deger());
    grafik.replaceChildren(sutunGrafigi({ sinif: 'mavi-sutun', cizgi: deger(), ad: t('butce.grafik'),
      sutunlar: aylar.map((a) => ({ etiket: ayKisa(a.ay), tutar: a.tutar })) }));
  }
  guncelle();
  const p = panelAc(kategoriEtiketi(sheet),
    el('div', { class: 'panel-tutar' }, karo(b.anahtar, 'buyuk'), tutar),
    grafik,
    ortalama === null ? null : el('button', { type: 'button', class: 'hap dolu-hap ortali', onclick: () => { metin = String(ortalama); dokunuldu = false; guncelle(); } }, t('butce.ortalama', { tutar: para(ortalama) })),
    tusTakimi(bas), ...kaydet.ogeler);
  p.classList.add('tuslu-panel');
  tuslariDinle(p, bas);
}
