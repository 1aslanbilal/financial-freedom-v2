import { ayKisa, ayYalin, isaretli, para, t, yazilanTutar } from '../i18n/index.js';
import { veri } from '../data/index.js';
import { gelirTusla } from '../lib/gelir.js';
import { kalanEkle } from '../lib/kalan.js';
import { ayBirikimi, ayCoz, ayNo, portfoyOzeti, VARLIKLAR, varlikToplami } from '../lib/portfoy.js';
import { bugun } from '../lib/tarih.js';
import { butunYillar, el, ikon, karo, kaydetAlani, panelAc, sigdir, sutunGrafigi, tuslariDinle, tusTakimi } from './ortak.js';

/** son: son birikim kaydı, yoksa null. kalan: biten aylardan kalan, hazır eklenecek tutar. */
export function varlikPaneliAc({ son, kalan = 0, kaydedince }) {
  const ilk = kalan ? kalanEkle(son, kalan) : son;
  const metin = Object.fromEntries(VARLIKLAR.map((a) => [a, ilk?.[a] ? String(ilk[a]) : '']));
  const dokunulan = new Set();
  let etkin = kalan > 0 ? 'nakit' : VARLIKLAR[0];
  const deger = () => Object.fromEntries(VARLIKLAR.map((a) => [a, Number(metin[a]) || 0]));
  const yazilar = {}, dugmeler = {};
  for (const a of VARLIKLAR) {
    yazilar[a] = el('b');
    dugmeler[a] = el('button', { type: 'button', class: 'girdi', onclick: () => { etkin = a; guncelle(); } },
      karo(a), el('span', { class: 'ad' }, t(`varlik.${a}`)), yazilar[a]);
  }
  const toplam = el('b', { class: 'dev' });
  const fark = el('span', { class: 'artis' });

  function bas(k) {
    if (kaydet.mesgul()) return;
    metin[etkin] = gelirTusla(!dokunulan.has(etkin) && /^[0-9]$/.test(k) ? '' : metin[etkin], k);
    dokunulan.add(etkin);
    guncelle();
  }
  const kaydet = kaydetAlani({
    gecerli: () => varlikToplami(deger()) > 0,
    yaz: () => veri.varlikKaydet({ tarih: bugun(), ...deger() }),
    bitince: async () => {
      p.close();
      kaydedince();
      await kapanisPaneliAc();
    },
  });
  function guncelle() {
    for (const a of VARLIKLAR) {
      yazilar[a].textContent = dokunulan.has(a) ? yazilanTutar(metin[a]) : para(Number(metin[a]) || 0);
      dugmeler[a].setAttribute('aria-pressed', a === etkin);
    }
    const n = varlikToplami(deger());
    toplam.textContent = para(n);
    const d = son ? Math.round((n - varlikToplami(son)) * 100) / 100 : 0;
    fark.textContent = d ? isaretli(d) : '';
    fark.classList.toggle('uyari', d < 0);
    kaydet.guncelle();
  }
  guncelle();
  const p = panelAc(t('varlik.baslik'), ...Object.values(dugmeler),
    kalan > 0 ? el('p', { class: 'ayar-not soluk' }, t('kalan.not')) : null,
    el('div', { class: 'varlik-toplam', 'aria-live': 'polite' }, toplam, fark), tusTakimi(bas), ...kaydet.ogeler);
  p.classList.add('tuslu-panel');
  tuslariDinle(p, bas);
}

/** Yeni ayın ilk güncellemesinden sonra: kapanan ayın sonucu. Kapanan ay yoksa açılmaz. */
async function kapanisPaneliAc() {
  let v;
  try { v = await butunYillar(); } catch { return; }
  const o = portfoyOzeti(v);
  if (!o?.ay) return;
  const son = ayNo(o.ay);
  const sutunlar = Array.from({ length: 6 }, (_, i) => son - 5 + i)
    .map((n) => ({ etiket: ayKisa(ayCoz(n).ay), tutar: ayBirikimi(v, n) ?? 0, secili: n === son }));
  const hucre = (simge, tutar, metin) => el('div', {}, ikon(simge), el('b', { class: tutar < 0 ? 'uyari' : '' }, para(tutar)), el('small', {}, metin));
  const p = panelAc(t('kapanis.baslik', { ay: ayYalin(o.ay.ay) }),
    el('small', { class: 'grafik-adi' }, t('kapanis.ayda')), sutunGrafigi({ sutunlar, sinif: 'yesil-sutun', ad: t('kapanis.grafik') }),
    el('b', { class: o.degisim < 0 ? 'kapanis-tutar uyari' : 'kapanis-tutar' }, isaretli(o.degisim)),
    o.biriken === null ? null : el('div', { class: 'kapanis-ikili' }, hucre('birikim', o.biriken, t('kapanis.biriken')), hucre('hisse', o.getiri, t('kapanis.getiri'))),
    el('button', { type: 'button', class: 'ana-dugme', onclick: () => p.close() }, t('hedefler.tamam')));
}
