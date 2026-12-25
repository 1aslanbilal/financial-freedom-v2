import { gunAdi, kategoriEtiketi, ONDALIK, para, t, yazilanTutar } from '../i18n/index.js';
import { veri } from '../data/index.js';
import { kategori, KATEGORILER, KISAYOLLAR, odeme, ODEMELER } from '../lib/eslesme.js';
import { kurus, taksitTutarlari } from '../lib/taksit.js';
import { bugun } from '../lib/tarih.js';
import { tusla } from '../lib/tutar.js';
import { klavyeDuzeni } from './klavye.js';
import { el, ikon, ornekEtiketi, panelAc, secenekler } from './ortak.js';

const TAKSITLER = [1, 2, 3, 4, 5, 6, 9, 12];
const TUSLAR = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '.', '0', 'sil'];

// Sekme değişince yarım kalan kayıt kaybolmasın diye ekranın dışında durur.
// tarih null: bugün. rid ilk denemede üretilir, yeniden denemede değişmez.
const s = {
  tutar: '', aciklama: '', kategori: 'market', odeme: 'banka', taksit: 1, tarih: null,
  rid: null, durum: 'yaziliyor', // yaziliyor | kaydediliyor | kaydedildi | hata
};

/** Harf sayısı CSS'e gider, yazı uzadıkça küçülür. */
function sigdir(d, metin) {
  d.textContent = metin;
  d.style.setProperty('--harf', Math.max(1, metin.length));
}

export function ekleEkrani() {
  if (s.durum === 'kaydedildi') s.durum = 'yaziliyor';

  const tarihYazi = el('span');
  const tarih = el('input', { type: 'date', 'aria-label': t('ekle.tarih'), min: '2000-01-01', max: '2099-12-31',
    onclick: () => { try { tarih.showPicker(); } catch { /* tarayıcı kendi açar */ } },
    onchange: () => degistir({ tarih: tarih.value && tarih.validity.valid && tarih.value !== bugun() ? tarih.value : null }) });
  const tutar = el('div', { class: 'tutar', 'aria-live': 'polite' });
  const ipucu = el('div', { class: 'ipucu', role: 'status' });

  const kisayollar = [...KISAYOLLAR, 'tumu'].map((id) => el('button', { type: 'button',
    onclick: () => (id === 'tumu' ? kategoriSec() : degistir({ kategori: id })) },
  el('span', { class: 'daire' }, ikon(id)), t(id === 'tumu' ? 'ekle.tumu' : `kisayol.${id}`)));

  const aciklama = el('input', { type: 'text', class: 'aciklama', 'aria-label': t('ekle.aciklama'),
    placeholder: t('ekle.aciklamaOrnek'), maxlength: 120, autocomplete: 'off', enterkeyhint: 'done',
    oninput: () => degistir({ aciklama: aciklama.value }),
    onkeydown: (e) => { if (e.key === 'Enter') aciklama.blur(); } });
  aciklama.value = s.aciklama;

  const odemeler = secenekler({ sinif: 'secim odeme', ad: t('ekle.odeme'),
    liste: ODEMELER.map((o) => ({ deger: o.id, etiket: t(o.etiket) })),
    sec: (id) => degistir({ odeme: id, taksit: 1 }) });
  const taksitler = secenekler({ sinif: 'taksitler', ad: t('ekle.taksit'),
    liste: TAKSITLER.map((n) => ({ deger: n, etiket: n === 1 ? t('ekle.pesin') : String(n) })),
    sec: (taksit) => degistir({ taksit }) });

  const tuslar = TUSLAR.map((k) => el('button', { type: 'button',
    'aria-label': k === 'sil' ? t('ekle.sil') : k === '.' ? t('ekle.ondalik') : null, onclick: () => bas(k) },
  k === 'sil' ? ikon('sil', 26) : k === '.' ? ONDALIK : k));
  const kaydetDugmesi = el('button', { type: 'button', class: 'ana-dugme', onclick: kaydet });

  function degistir(yeni) {
    if (s.durum === 'kaydediliyor') return guncelle();
    Object.assign(s, yeni, { durum: 'yaziliyor', rid: null });
    guncelle();
  }
  const bas = (k) => degistir({ tutar: tusla(s.tutar, k) });
  // Her taksite en az bir kuruş düşmeli.
  const gecerli = () => kurus(Number(s.tutar)) >= s.taksit;

  function kategoriSec() {
    const p = panelAc(t('ekle.kategoriSec'), el('div', { class: 'kategori-izgara' },
      ...KATEGORILER.map((k) => el('button', { type: 'button', 'aria-pressed': String(k.id === s.kategori),
        onclick: () => { degistir({ kategori: k.id }); p.close(); } }, t(k.etiket)))));
  }

  async function kaydet() {
    if (!gecerli() || s.durum === 'kaydediliyor') return;
    s.rid ??= crypto.randomUUID();
    s.durum = 'kaydediliyor';
    guncelle();
    let yanit;
    try {
      yanit = await veri.kaydet({
        rid: s.rid, tarih: s.tarih ?? bugun(), aciklama: s.aciklama.trim(), kategori: kategori(s.kategori).sheet,
        tutar: Number(s.tutar), odeme: odeme(s.odeme).sheet, not: '', taksit: s.taksit,
      });
    } catch {
      yanit = { success: false };
    }
    if (yanit.success) Object.assign(s, { durum: 'kaydedildi', rid: null, tutar: '', aciklama: '', taksit: 1, tarih: null });
    else s.durum = 'hata';
    guncelle();
    if (yanit.success) aciklama.blur(); // klavye kapansın, sonuç görünsün
  }

  function ipucuMetni() {
    if (s.durum === 'hata') return t('ekle.hata');
    if (s.durum === 'kaydedildi') return veri.ornek ? t('ornek.kayit') : '';
    if (s.taksit > 1 && gecerli()) {
      const { aylik, son } = taksitTutarlari(Number(s.tutar), s.taksit);
      return t(aylik === son ? 'ekle.taksitEsit' : 'ekle.taksitFarkli', { adet: s.taksit, aylik: para(aylik), son: para(son) });
    }
    return kategoriEtiketi(kategori(s.kategori).sheet);
  }

  function guncelle() {
    const gun = s.tarih ?? bugun();
    tarihYazi.textContent = s.tarih ? gunAdi(gun) : t('gun.bugunTarih', { tarih: gunAdi(gun) });
    if (tarih.value !== gun) tarih.value = gun;
    sigdir(tutar, yazilanTutar(s.tutar));
    tutar.classList.toggle('bos', !Number(s.tutar));
    sigdir(ipucu, ipucuMetni());
    ipucu.classList.toggle('uyari', s.durum === 'hata');
    if (aciklama.value !== s.aciklama) aciklama.value = s.aciklama;
    KISAYOLLAR.forEach((id, i) => kisayollar[i].setAttribute('aria-pressed', id === s.kategori));
    kisayollar.at(-1).classList.toggle('secili', !KISAYOLLAR.includes(s.kategori));
    odemeler.guncelle(s.odeme);
    taksitler.guncelle(s.taksit);
    taksitler.kok.hidden = s.odeme !== 'kredi';
    kaydetDugmesi.textContent = t({ kaydediliyor: 'ekle.kaydediliyor', kaydedildi: 'ekle.kaydedildi' }[s.durum] ?? 'ekle.kaydet');
    kaydetDugmesi.setAttribute('aria-disabled', !(gecerli() || s.durum === 'kaydedildi'));
  }
  guncelle();

  const kok = el('div', { class: 'ekran ekle' },
    el('header', { class: 'bas' },
      el('div', {}, el('h1', {}, t('ekle.baslik')), ornekEtiketi()),
      el('label', { class: 'hap' }, tarihYazi, tarih)),
    el('div', { class: 'tutar-alani' }, tutar, ipucu),
    el('div', { class: 'kisayollar', role: 'group', 'aria-label': t('ekle.kategori') }, ...kisayollar),
    el('div', { class: 'kart form' }, aciklama, odemeler.kok, taksitler.kok),
    el('div', { class: 'tuslar', role: 'group', 'aria-label': t('ekle.tuslar') }, ...tuslar),
    el('div', { class: 'kaydet-alani' }, kaydetDugmesi));

  return {
    kok,
    kapat: klavyeDuzeni(aciklama, kok),
    uyan: guncelle,
    tus(e) {
      if (e.target instanceof HTMLInputElement) return;
      const k = e.key === 'Backspace' ? 'sil' : e.key === ',' ? '.' : e.key;
      if (TUSLAR.includes(k)) { e.preventDefault(); bas(k); }
      // Odak bir düğmedeyken Enter o düğmeye aittir.
      else if (k === 'Enter' && !(e.target instanceof HTMLElement && e.target.closest('button, a'))) kaydet();
    },
  };
}
