import { para, t, yazilanTutar, yuzde } from '../i18n/index.js';
import { veri } from '../data/index.js';
import { gelirTusla } from '../lib/gelir.js';
import { EN_COK_HEDEF } from '../lib/hedef.js';
import { hedefCizimi } from './cizim.js';
import { el, ikon, kaydetAlani, onayliDugme, panelAc, sigdir, tuslariDinle, tusTakimi } from './ortak.js';

/** Hedeflerin sırası, tutarları ve aylık birikim oranı. */
export function hedeflerPaneliAc({ hedefler, hedefOrani, kaydedince }) {
  let liste = hedefler.map(({ ad, hedef }) => ({ ad, hedef }));
  const satirlar = el('div', { class: 'hedef-listesi' });
  const ekle = el('button', { type: 'button', class: 'kesik-dugme', onclick: () => hedefPaneliAc({ bitti: (h) => { liste.push(h); ciz(); } }) }, ikon('ekle', 22), t('hedefler.ekle'));
  const oranYazi = el('b');
  const ilkOran = Math.round(hedefOrani * 100);
  const oran = el('input', { type: 'range', min: 0, max: 100, step: ilkOran % 5 ? 1 : 5, 'aria-label': t('hedefler.oran'), oninput: oranCiz });
  oran.value = ilkOran;
  function oranCiz() {
    oranYazi.textContent = yuzde(oran.value / 100);
    oran.style.setProperty('--dolu', `${oran.value}%`);
  }

  function tasi(nereden, nereye) {
    if (nereye < 0 || nereye >= liste.length || nereden === nereye) return;
    liste.splice(nereye, 0, ...liste.splice(nereden, 1));
  }
  function ciz(odak = null) {
    satirlar.replaceChildren(...liste.map((h, i) => {
      const tutamak = el('button', { type: 'button', class: 'tutamak', 'aria-label': t('hedefler.tasi', { ad: h.ad }),
        onpointerdown: (e) => surukle(e, i),
        onkeydown: (e) => {
          const fark = { ArrowUp: -1, ArrowDown: 1 }[e.key];
          if (!fark) return;
          e.preventDefault();
          tasi(i, i + fark);
          ciz(Math.min(liste.length - 1, Math.max(0, i + fark)));
        } });
      return el('div', { class: 'girdi' }, el('em', {}, String(i + 1)),
        el('button', { type: 'button', class: 'girdi-ic', onclick: () => hedefPaneliAc({ hedef: h,
          bitti: (yeni) => { liste[i] = yeni; ciz(); }, silindi: () => { liste.splice(i, 1); ciz(); } }) },
        hedefCizimi(h.ad, 1, 40), el('span', { class: 'ad' }, h.ad), el('b', {}, para(h.hedef))), tutamak);
    }));
    ekle.hidden = liste.length >= EN_COK_HEDEF;
    if (odak !== null) satirlar.children[odak].querySelector('.tutamak').focus();
  }

  /** Satır parmağı izler, bırakılınca geçtiği satırın yerine oturur. */
  function surukle(e, i) {
    e.preventDefault();
    const satir = satirlar.children[i], adim = satir.offsetHeight + 8, bas = e.clientY;
    const yer = (y) => Math.min(liste.length - 1, Math.max(0, i + Math.round((y - bas) / adim)));
    e.target.setPointerCapture(e.pointerId);
    satir.classList.add('tasinan');
    const oynat = ({ clientY }) => {
      const hedef = yer(clientY);
      [...satirlar.children].forEach((s, j) => {
        const kay = j === i ? clientY - bas : j > i && j <= hedef ? -adim : j < i && j >= hedef ? adim : 0;
        s.style.transform = kay ? `translateY(${kay}px)` : '';
      });
    };
    const bitir = (son) => {
      e.target.removeEventListener('pointermove', oynat);
      e.target.removeEventListener('pointerup', bitir);
      e.target.removeEventListener('pointercancel', bitir);
      if (son.type === 'pointerup') tasi(i, yer(son.clientY));
      ciz();
    };
    e.target.addEventListener('pointermove', oynat);
    e.target.addEventListener('pointerup', bitir);
    e.target.addEventListener('pointercancel', bitir);
  }

  const kaydet = kaydetAlani({
    yaz: () => veri.hedefKaydet({ hedefler: liste, hedefOrani: oran.value / 100 }),
    bitince: () => { p.close(); kaydedince(); },
  });
  ciz();
  oranCiz();
  const p = panelAc(t('hedefler.baslik'), satirlar, ekle,
    el('label', { class: 'kutu' }, el('span', { class: 'baslik-satir' }, t('hedefler.oran'), oranYazi), oran),
    ...kaydet.ogeler);
}

function hedefPaneliAc({ hedef = null, bitti, silindi }) {
  let metin = hedef ? String(hedef.hedef) : '', dokunuldu = false;
  const ad = el('input', { type: 'text', class: 'anahtar-alani', 'aria-label': t('hedefler.ad'), placeholder: t('hedefler.ad'), maxlength: 40, autocomplete: 'off', enterkeyhint: 'done',
    oninput: guncelle, onkeydown: (e) => { if (e.key === 'Enter') ad.blur(); } });
  ad.value = hedef?.ad ?? '';
  const tutar = el('div', { class: 'tutar', 'aria-live': 'polite' });
  const tamam = el('button', { type: 'button', class: 'ana-dugme', onclick: () => {
    if (!gecerli()) return;
    p.close();
    bitti({ ad: ad.value.trim(), hedef: Number(metin) });
  } }, t('hedefler.tamam'));
  const gecerli = () => Boolean(ad.value.trim()) && Number(metin) > 0;
  function bas(k) {
    metin = gelirTusla(!dokunuldu && /^[0-9]$/.test(k) ? '' : metin, k);
    dokunuldu = true;
    guncelle();
  }
  function guncelle() {
    sigdir(tutar, yazilanTutar(metin));
    tutar.classList.toggle('bos', !Number(metin));
    tamam.setAttribute('aria-disabled', !gecerli());
  }
  guncelle();
  const p = panelAc(t(hedef ? 'hedefler.duzenle' : 'hedefler.yeni'), ad, el('div', { class: 'panel-tutar' }, tutar), tusTakimi(bas), tamam,
    hedef ? onayliDugme(t('hedefler.sil'), t('hedefler.silOnay'), () => { p.close(); silindi(); }) : null);
  p.classList.add('tuslu-panel');
  tuslariDinle(p, bas);
}
