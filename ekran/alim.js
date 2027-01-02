import { kisaAyYil, para, t, yazilanTutar } from '../i18n/index.js';
import { veri } from '../data/index.js';
import { acilHedefi } from '../lib/acil.js';
import { alimUygula } from '../lib/alim.js';
import { gelirTusla } from '../lib/gelir.js';
import { VARLIKLAR, varlikToplami } from '../lib/portfoy.js';
import { bugun } from '../lib/tarih.js';
import { hedefCizimi } from './cizim.js';
import { el, kaydetAlani, panelAc, secenekler, sigdir, tuslariDinle, tusTakimi } from './ortak.js';

/** Hedefin durumu. Birikim girilmişse ve hedef acil fon değilse "Aldım" düğmesi de çıkar. */
export function hedefDetayiAc({ hedef, hedefler, varliklar, duzenle, kaydedince }) {
  const alinir = varliklar.length > 0 && !acilHedefi(hedef.ad);
  const alt = hedef.durum === 'hazir' ? t('hedefler.hazir') : hedef.tarih ? t('hedefler.tahmini', { ay: kisaAyYil(hedef.tarih.yil, hedef.tarih.ay) }) : '';
  const p = panelAc(hedef.ad,
    el('div', { class: 'hedef-detay' }, hedefCizimi(hedef.ad, hedef.pay, 120), el('b', { class: 'dev' }, para(hedef.biriken)),
      el('span', { class: 'soluk' }, t('hedefler.tutari', { tutar: para(hedef.hedef) })), el('span', { class: 'artis' }, alt)),
    alinir ? el('button', { type: 'button', class: 'ana-dugme', onclick: () => { p.close(); alimPaneliAc({ hedef, hedefler, varliklar, kaydedince }); } }, t('alim.aldim')) : null,
    el('button', { type: 'button', class: 'yazi-dugme', onclick: () => { p.close(); duzenle(); } }, t('hedefler.duzenleDugme')));
}

/** Ödenen tutar birikimden düşer, hedef listeden kalkar. Harcama kaydı oluşmaz. */
function alimPaneliAc({ hedef, hedefler, varliklar, kaydedince }) {
  const son = varliklar.at(-1);
  let metin = String(Math.round(hedef.hedef)), dokunuldu = false;
  let kaynak = VARLIKLAR.reduce((a, b) => (son[b] > son[a] ? b : a));
  const tutar = el('div', { class: 'tutar', 'aria-live': 'polite' });
  const kalan = el('div', { class: 'alim-kalan', 'aria-live': 'polite' });
  const kaynaklar = secenekler({ sinif: 'secim uclu', ad: t('alim.kaynak'), liste: VARLIKLAR.map((a) => ({ deger: a, etiket: t(`varlik.${a}`) })),
    sec: (a) => { kaynak = a; guncelle(); } });
  const sonuc = () => alimUygula({ varliklar, hedefler, ad: hedef.ad, tutar: Number(metin) || 0, kaynak, tarih: bugun() });

  function bas(k) {
    if (kaydet.mesgul()) return;
    metin = gelirTusla(!dokunuldu && /^[0-9]$/.test(k) ? '' : metin, k);
    dokunuldu = true;
    guncelle();
  }
  const kaydet = kaydetAlani({
    metin: 'alim.aldim',
    gecerli: () => sonuc().gecerli,
    yaz: () => veri.alimKaydet({ ad: hedef.ad, ...sonuc().kayit }),
    bitince: () => { p.close(); kaydedince(); },
  });
  function guncelle() {
    const o = sonuc();
    sigdir(tutar, yazilanTutar(metin));
    tutar.classList.toggle('bos', !Number(metin));
    kaynaklar.guncelle(kaynak);
    kalan.replaceChildren(...(o.yetersiz ? [el('span', { class: 'uyari' }, t('alim.yetersiz', { tutar: para(varlikToplami(son)) }))]
      : [el('b', {}, t('alim.kalan', { tutar: para(varlikToplami(o.kayit)) })),
        el('small', {}, VARLIKLAR.filter((a) => son[a] > 0).map((a) => t('genel.ayTutar', { ay: t(`varlik.${a}`), tutar: para(o.kayit[a]) })).join(' · ')),
        o.bozulan ? el('small', { class: 'uyari' }, t('alim.bozulan', { ad: o.bozulan.ad, tutar: para(o.bozulan.biriken) })) : null].filter(Boolean)));
    kaydet.guncelle();
  }
  guncelle();
  const p = panelAc(t('alim.baslik', { ad: hedef.ad }), el('div', { class: 'panel-tutar' }, tutar), kaynaklar.kok, kalan, tusTakimi(bas), ...kaydet.ogeler);
  p.classList.add('tuslu-panel');
  tuslariDinle(p, bas);
}
