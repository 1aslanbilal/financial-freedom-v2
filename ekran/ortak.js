import { anAdi, kategoriEtiketi, t } from '../i18n/index.js';
import { veri } from '../data/index.js';

/** Metinler hep düğüm olarak eklenir, innerHTML kullanılmaz. */
export function el(ad, ozellikler = {}, ...cocuklar) {
  const d = document.createElement(ad);
  ozellikVer(d, ozellikler);
  d.append(...cocuklar.filter((c) => c !== null && c !== undefined));
  return d;
}

export function svg(ad, ozellikler = {}, ...cocuklar) {
  const d = document.createElementNS('http://www.w3.org/2000/svg', ad);
  ozellikVer(d, ozellikler);
  d.append(...cocuklar);
  return d;
}

function ozellikVer(d, ozellikler) {
  for (const [ad, deger] of Object.entries(ozellikler)) {
    if (ad.startsWith('on')) d.addEventListener(ad.slice(2), deger);
    else if (deger !== null && deger !== undefined && deger !== false) d.setAttribute(ad, deger === true ? '' : deger);
  }
}

const IKONLAR = {
  // gezinme ve düğmeler
  ekle: ['M12 5v14M5 12h14'],
  anahtar: ['M15 9h.01M10.500 13.500L4 20v-3.500M7 17l2.500 2.500M19 9.500a5 5 0 1 1-10 0 5 5 0 0 1 10 0z'],
  buay: ['M3 18l6-6 4 3 8-10'],
  kategoriler: ['M4 6h16M4 12h11M4 18h6'],
  birikim: ['M5 9v7a3 3 0 0 0 3 3h9a3 3 0 0 0 3-3v-5a3 3 0 0 0-3-3H6a2 2 0 0 1 0-4h10M16 13.5h.01'],
  geri: ['M15 5l-7 7 7 7'],
  ileri: ['M9 5l7 7-7 7'],
  asagi: ['M6 9l6 6 6-6'],
  kapat: ['M6 6l12 12M18 6L6 18'],
  sil: ['M9 5h10a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H9l-6-7zM11.5 9.500l5 5M16.500 9.500l-5 5'],
  ayarlar: ['M4 7h9M17 7h3M4 17h3M11 17h9', [15, 7, 2], [9, 17, 2]],
  gelir: ['M12 4v11M7 10l5 5 5-5M5 20h14'],
  yil: ['M5 20V10M12 20V4M19 20v-7'],
  tumu: ['M6 4h2.500a2 2 0 0 1 2 2v2.500a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2zM15.500 4H18a2 2 0 0 1 2 2v2.500a2 2 0 0 1-2 2h-2.500a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2zM6 13.500h2.500a2 2 0 0 1 2 2V18a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-2.500a2 2 0 0 1 2-2zM15.500 13.500H18a2 2 0 0 1 2 2V18a2 2 0 0 1-2 2h-2.500a2 2 0 0 1-2-2v-2.500a2 2 0 0 1 2-2z'],
  // kategoriler
  market: ['M4 5h2l2 10h9l2-7H7', [9.5, 19, 1.3], [16, 19, 1.3]],
  yemek: ['M7 4v7M4.500 4v4a2.500 2.500 0 0 0 5 0V4M7 11v9M17 4c-2.500 1-3 5-3 8h3v8'],
  ulasim: ['M5 16v-4l2-5h10l2 5v4zM5 12h14', [8, 17, 1.6], [16, 17, 1.6]],
  saglik: ['M9.500 4h5v5.500H20v5h-5.500V20h-5v-5.500H4v-5h5.500z'],
  giyim: ['M9 4l-5.500 3 2 4.500L8 10.500V20h8v-9.500l2.500 1 2-4.500L15 4a3 3 0 0 1-6 0z'],
  bakim: ['M12 3c3 4 5.500 7 5.500 10.500a5.500 5.500 0 0 1-11 0C6.500 10 9 7 12 3z'],
  ev: ['M4 11l8-7 8 7M6 10v10h12V10'],
  fatura: ['M13 3L6 13h5l-1 8 8-11h-6z'],
  kartborcu: ['M4 6h16v12H4zM4 10h16'],
  sigorta: ['M12 3l7 3v5c0 5-3 8-7 10-4-2-7-5-7-10V6z'],
  genel: ['M4 4h8l8 8-8 8-8-8z', [8.5, 8.5, 1]],
};

export function ikon(ad, boy = 24) {
  const parcalar = (IKONLAR[ad] ?? IKONLAR.genel).map((p) => (typeof p === 'string'
    ? svg('path', { d: p })
    : svg('circle', { cx: p[0], cy: p[1], r: p[2] })));
  return svg('svg', { class: 'ikon', 'aria-hidden': 'true', width: boy, height: boy, viewBox: '0 0 24 24' }, ...parcalar);
}

/** Harf sayısı CSS'e gider, yazı uzadıkça küçülür. */
export function sigdir(d, metin) {
  d.textContent = metin;
  d.style.setProperty('--harf', Math.max(1, metin.length));
}

/** Kaydın ekrandaki adı: açıklama, boşsa kategori. */
export const ad = (k) => String(k.aciklama).trim() || kategoriEtiketi(k.kategori);

/** Sağında ikon kutusu olan düğme. hedef metinse bağlantı, işlevse düğme. */
export const kisaDugme = (simge, metin, hedef) => (typeof hedef === 'function'
  ? el('button', { type: 'button', class: 'kisa-dugme', onclick: hedef }, metin, el('span', {}, ikon(simge, 20)))
  : el('a', { class: 'kisa-dugme', href: hedef }, metin, el('span', {}, ikon(simge, 20))));

/** Başlığın altındaki satır: örnek veride uyarı, gerçek veride son güncelleme. Dokununca yenilenir. */
export function durumEtiketi() {
  if (veri.ornek) return el('span', { class: 'ornek' }, t('ornek.etiket'));
  const d = el('button', { type: 'button', class: 'guncelleme', onclick: () => veri.yenile() });
  etiketiDoldur(d);
  return d;
}

function etiketiDoldur(d) {
  const { alinma, yenileniyor, yenilemeHatasi } = veri.durum();
  const an = alinma ? anAdi(alinma) : '';
  d.textContent = yenileniyor ? t('veri.yenileniyor') : t(yenilemeHatasi ? 'veri.yenilenemedi' : 'veri.guncellendi', { an });
  d.setAttribute('aria-label', yenileniyor ? t('veri.yenileniyor') : t('veri.etiket', { an }));
  d.classList.toggle('uyari', yenilemeHatasi && !yenileniyor);
}

export const durumEtiketleriniYenile = () => document.querySelectorAll('.guncelleme').forEach(etiketiDoldur);

/** Henüz Sheet'e yazılmamış kaydın işareti. */
export const bekliyorIsareti = (k) => (k.bekliyor ? el('span', { class: 'bekliyor' }, t('bekleyen.isaret')) : null);

/** İlk dokunuşta onay metnine döner, ikincide işi yapar. */
export function onayliDugme(metin, onay, is) {
  let soruldu = false;
  const d = el('button', { type: 'button', class: 'uyari', onclick: () => {
    if (soruldu) { is(); return; }
    soruldu = true;
    d.textContent = onay;
  } }, metin);
  return d;
}

/** Alttan açılan panel. Odak ve Esc davranışı tarayıcının dialog öğesinden gelir. */
export function panelAc(baslik, ...icerik) {
  const d = el('dialog', { class: 'panel', 'aria-label': baslik, onclose: () => d.remove(),
    onclick: (e) => { if (e.target === d) d.close(); } },
  el('div', { class: 'panel-ic' },
    el('div', { class: 'panel-bas' }, el('h2', {}, baslik),
      el('button', { type: 'button', class: 'yuvarlak', 'aria-label': t('kapat'), onclick: () => d.close() }, ikon('kapat', 20))),
    ...icerik));
  document.body.append(d);
  d.showModal();
  return d;
}

/** Tek seçimli düğme grubu. */
export function secenekler({ sinif, ad, liste, sec }) {
  const dugmeler = liste.map(({ deger, etiket }) =>
    el('button', { type: 'button', onclick: () => sec(deger) }, etiket));
  return {
    kok: el('div', { class: sinif, role: 'group', 'aria-label': ad }, ...dugmeler),
    guncelle: (secili) => liste.forEach(({ deger }, i) => dugmeler[i].setAttribute('aria-pressed', deger === secili)),
  };
}
