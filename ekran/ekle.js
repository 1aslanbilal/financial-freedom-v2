import { gunAdi, kategoriEtiketi, ONDALIK, para, t, yazilanTutar } from '../i18n/index.js';
import { veri } from '../data/index.js';
import { acilHarcamasi } from '../lib/acil.js';
import { kategoriBul, KISAYOLLAR, odeme, odemeBul, ODEMELER } from '../lib/eslesme.js';
import { kurus, taksitTutarlari } from '../lib/taksit.js';
import { bugun, tarihOku } from '../lib/tarih.js';
import { tusla } from '../lib/tutar.js';
import { bekleyenSatiri } from './bekleyen.js';
import { klavyeDuzeni } from './klavye.js';
import { durumEtiketi, el, ikon, karo, panelAc, secenekler, sigdir } from './ortak.js';

const TAKSITLER = [1, 2, 3, 4, 5, 6, 9, 12];
const TUSLAR = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '.', '0', 'sil'];

// Sekme değişince yarım kalan kayıt kaybolmasın diye ekranın dışında durur.
// tarih null: bugün. kategori Sheet'teki addır, null: listenin varsayılanı. rid ilk denemede üretilir, yeniden denemede değişmez.
const s = {
  tutar: '', aciklama: '', kategori: null, odeme: 'banka', taksit: 1, tarih: null,
  rid: null, durum: 'yaziliyor', // yaziliyor | kaydediliyor | kaydedildi | hata
  yerine: null, // düzeltilen kaydın rid'i
  son: null, // son kaydedilenin rid'i
};
const BOS = { rid: null, yerine: null, tutar: '', aciklama: '', taksit: 1, tarih: null };

/** Reddedilen veya henüz gönderilmemiş kaydı forma koyar. */
export function kaydiDuzelt({ rid, kayit: k }) {
  Object.assign(s, { ...BOS, yerine: rid, durum: 'yaziliyor', tutar: String(k.tutar), aciklama: k.aciklama, kategori: k.kategori,
    odeme: odemeBul(k.odeme)?.id ?? 'banka', taksit: k.taksit, tarih: k.tarih });
}

const kisayolAdi = (id) => veri.kategoriler().find((k) => kategoriBul(k)?.id === id);
const seciliKategori = () => s.kategori ?? KISAYOLLAR.map(kisayolAdi).find(Boolean) ?? veri.kategoriler()[0];

export function ekleEkrani() {
  if (s.durum === 'kaydedildi') s.durum = 'yaziliyor';

  const baslik = el('h1');
  const serit = el('div', { class: 'serit-alani' });
  const tarihYazi = el('span');
  const tarih = el('input', { type: 'date', 'aria-label': t('ekle.tarih'), min: '2000-01-01', max: '2099-12-31',
    onclick: () => { try { tarih.showPicker(); } catch { /* tarayıcı kendi açar */ } },
    onchange: () => degistir({ tarih: tarih.value && tarih.validity.valid && tarih.value !== bugun() ? tarih.value : null }) });
  const simge = el('div', { class: 'tutar-simge', 'aria-hidden': 'true' });
  const tutar = el('div', { class: 'tutar', 'aria-live': 'polite' });
  const ipucu = el('div', { class: 'ipucu', role: 'status' });

  const kisayollar = [...KISAYOLLAR, 'tumu'].map((id) => el('button', { type: 'button',
    onclick: () => (id === 'tumu' ? kategoriSec() : degistir({ kategori: kisayolAdi(id) })) },
  karo(id), t(id === 'tumu' ? 'ekle.tumu' : `kisayol.${id}`)));

  const aciklama = el('input', { type: 'text', class: 'aciklama', 'aria-label': t('ekle.aciklama'),
    maxlength: 120, autocomplete: 'off', enterkeyhint: 'done',
    oninput: () => degistir({ aciklama: aciklama.value }),
    onkeydown: (e) => { if (e.key === 'Enter') aciklama.blur(); } });
  aciklama.value = s.aciklama;

  const acilNotu = el('small', { class: 'acil-notu', role: 'status' });
  let sonBirikim = null; // son birikim kaydının tarihi; yoksa acil fon düşmez, not da çıkmaz
  async function birikimiOku() {
    try { sonBirikim = (await veri.yilVerisi(tarihOku(bugun()).yil)).varliklar?.at(-1)?.tarih ?? null; } catch { sonBirikim = null; }
    guncelle();
  }
  function acilMetni() {
    if (!sonBirikim || !acilHarcamasi(s.aciklama)) return '';
    const gun = s.tarih ?? bugun();
    if (s.taksit > 1) return t('ekle.acilTaksit');
    return t(gun > bugun() ? 'ekle.acilGelecek' : gun > sonBirikim ? 'ekle.acil' : 'ekle.acilDahil');
  }

  const odemeler = secenekler({ sinif: 'secim odeme', ad: t('ekle.odeme'),
    liste: ODEMELER.map((o) => ({ deger: o.id, etiket: [ikon(o.id, 22), t(`odemeKisa.${o.id}`)], ad: t(o.etiket) })),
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
  const kategoriVar = () => veri.kategoriler().includes(seciliKategori());
  const gecerli = () => kategoriVar() && kurus(Number(s.tutar)) >= s.taksit;

  function kategoriSec() {
    const p = panelAc(t('ekle.kategoriSec'), el('div', { class: 'kategori-izgara' },
      ...veri.kategoriler().map((k) => el('button', { type: 'button', 'aria-pressed': String(k === seciliKategori()),
        onclick: () => { degistir({ kategori: k }); p.close(); } }, kategoriEtiketi(k)))));
  }

  async function kaydet() {
    if (!gecerli() || s.durum === 'kaydediliyor') return;
    s.rid ??= crypto.randomUUID();
    s.durum = 'kaydediliyor';
    guncelle();
    let yanit;
    try {
      yanit = await veri.kaydet({
        rid: s.rid, tarih: s.tarih ?? bugun(), aciklama: s.aciklama.trim(), kategori: seciliKategori(),
        tutar: Number(s.tutar), odeme: odeme(s.odeme).sheet, not: '', taksit: s.taksit,
      }, { yerine: s.yerine });
    } catch {
      yanit = { success: false };
    }
    if (yanit.success) Object.assign(s, { ...BOS, durum: 'kaydedildi', son: s.rid });
    else s.durum = 'hata';
    guncelle();
    if (yanit.success) aciklama.blur(); // klavye kapansın, sonuç görünsün
  }

  function ipucuMetni() {
    if (s.durum === 'hata') return t('ekle.hata');
    if (s.durum === 'kaydedildi') return sonDurum();
    if (!kategoriVar()) return t('ekle.kategoriYok');
    if (s.taksit > 1 && gecerli()) {
      const { aylik, son } = taksitTutarlari(Number(s.tutar), s.taksit);
      return t(aylik === son ? 'ekle.taksitEsit' : 'ekle.taksitFarkli', { adet: s.taksit, aylik: para(aylik), son: para(son) });
    }
    // Kısayolların adı zaten ekranda yazıyor.
    return KISAYOLLAR.some((id) => kisayolAdi(id) === seciliKategori()) ? '' : kategoriEtiketi(seciliKategori());
  }
  /** Son kaydın Sheet'e yazılıp yazılmadığı. */
  function sonDurum() {
    if (veri.ornek) return t('ornek.kayit');
    const b = veri.durum().bekleyen.find((x) => x.rid === s.son);
    if (!b) return t('ekle.sheeteYazildi');
    return t(b.hal === 'red' ? 'ekle.reddedildi' : b.yolda ? 'ekle.gonderiliyor' : 'ekle.bekliyor');
  }

  function seritCiz() {
    const icerik = s.yerine ? el('button', { type: 'button', class: 'serit', onclick: () => { s.yerine = null; degistir({ ...BOS, kategori: null }); } }, t('ekle.vazgec')) : bekleyenSatiri();
    serit.replaceChildren(...(icerik ? [icerik] : []));
    baslik.textContent = t(s.yerine ? 'ekle.duzeltBaslik' : 'ekle.baslik');
  }

  function guncelle() {
    seritCiz();
    const gun = s.tarih ?? bugun();
    tarihYazi.textContent = s.tarih ? gunAdi(gun) : t('gun.bugun');
    if (tarih.value !== gun) tarih.value = gun;
    sigdir(tutar, yazilanTutar(s.tutar));
    tutar.classList.toggle('bos', !Number(s.tutar));
    sigdir(ipucu, ipucuMetni());
    ipucu.hidden = !ipucu.textContent;
    ipucu.classList.toggle('uyari', s.durum === 'hata' || (s.durum !== 'kaydedildi' && !kategoriVar()));
    // Eşlemede olmayan kategori için örnek yok, yalnızca "Açıklama" yazar.
    const id = kategoriBul(seciliKategori())?.id;
    simge.replaceChildren(karo(id, 'buyuk'));
    aciklama.placeholder = id ? t('ekle.aciklamaOrnek', { ornek: t(`ornekAciklama.${id}`) }) : t('ekle.aciklama');
    if (aciklama.value !== s.aciklama) aciklama.value = s.aciklama;
    acilNotu.textContent = acilMetni();
    acilNotu.hidden = !acilNotu.textContent;
    KISAYOLLAR.forEach((id, i) => {
      const k = kisayolAdi(id);
      kisayollar[i].hidden = !k; // Sheet'in listesinde yoksa seçilemez
      kisayollar[i].setAttribute('aria-pressed', Boolean(k) && k === seciliKategori());
    });
    kisayollar.at(-1).classList.toggle('secili', !KISAYOLLAR.some((id) => kisayolAdi(id) === seciliKategori()));
    odemeler.guncelle(s.odeme);
    taksitler.guncelle(s.taksit);
    taksitler.kok.hidden = s.odeme !== 'kredi';
    kaydetDugmesi.textContent = t({ kaydediliyor: 'ekle.kaydediliyor', kaydedildi: 'ekle.kaydedildi' }[s.durum] ?? 'ekle.kaydet');
    kaydetDugmesi.setAttribute('aria-disabled', !(gecerli() || s.durum === 'kaydedildi'));
  }
  guncelle();
  birikimiOku();

  const kok = el('div', { class: 'ekran ekle' },
    el('header', { class: 'bas' },
      el('div', {}, baslik, durumEtiketi()),
      el('label', { class: 'hap' }, tarihYazi, tarih)),
    serit,
    el('div', { class: 'tutar-alani' }, simge, tutar, ipucu),
    el('div', { class: 'kisayollar', role: 'group', 'aria-label': t('ekle.kategori') }, ...kisayollar),
    el('div', { class: 'kart form' }, aciklama, acilNotu, odemeler.kok, taksitler.kok),
    el('div', { class: 'tuslar', role: 'group', 'aria-label': t('ekle.tuslar') }, ...tuslar),
    el('div', { class: 'kaydet-alani' }, kaydetDugmesi));

  return {
    kok,
    kapat: klavyeDuzeni(aciklama, kok),
    uyan: birikimiOku,
    tus(e) {
      if (e.target instanceof HTMLInputElement) return;
      const k = e.key === 'Backspace' ? 'sil' : e.key === ',' ? '.' : e.key;
      if (TUSLAR.includes(k)) { e.preventDefault(); bas(k); }
      // Odak bir düğmedeyken Enter o düğmeye aittir.
      else if (k === 'Enter' && !(e.target instanceof HTMLElement && e.target.closest('button, a'))) kaydet();
    },
  };
}
