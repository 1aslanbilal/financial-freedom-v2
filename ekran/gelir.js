import { ayAdi, ayYalin, liste, para, t, yazilanTutar, yuzde } from '../i18n/index.js';
import { veri } from '../data/index.js';
import { gelirDegisimi, gelirTusla } from '../lib/gelir.js';
import { ayOzeti } from '../lib/ozet.js';
import { bugun } from '../lib/tarih.js';
import { el, ikon, onayliDugme, panelAc, secenekler, sigdir } from './ortak.js';

const TUSLAR = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '000', '0', 'sil'];
const EN_COK_AY_ADI = 3;

/** Seçili ayın gelir paneli. Kaydedilince kaydedince() çağrılır. */
export async function gelirPaneliAc({ yil, ay, kaydedince }) {
  let v;
  try { v = await veri.yilVerisi(yil); } catch { return; }
  const harcama = ayOzeti({ kayitlar: v.kayitlar, butceler: [], gelir: null, yil, ay, bugun: bugun() }).toplam;
  const s = { metin: v.gelirler[ay - 1] ? String(v.gelirler[ay - 1]) : '', dokunuldu: false, sonrakiler: false, durum: '', hata: '' };
  const girilmis = v.gelirler[ay - 1] !== null;

  const tutar = el('div', { class: 'tutar', 'aria-live': 'polite' });
  const sonuc = el('div', { class: 'ipucu gelir-sonuc' });
  const kapsam = secenekler({ sinif: 'secim ikili-secim', ad: t('gelir.kapsam'),
    liste: [{ deger: false, etiket: t('gelir.sadece', { ay: ayYalin(ay) }) }, { deger: true, etiket: t('gelir.hep') }],
    sec: (sonrakiler) => { Object.assign(s, { sonrakiler, durum: '' }); guncelle(); } });
  const degisecek = el('div');
  const farkli = el('div', { class: 'uyari' });
  const kaydetDugmesi = el('button', { type: 'button', class: 'ana-dugme', autofocus: true, onclick: kaydet });

  const deger = () => Number(s.metin) || 0;

  function bas(k) {
    if (s.durum === 'kaydediliyor') return;
    // Hazır gelen tutarın üstüne yazmaya başlayınca eskisi silinir.
    const taban = !s.dokunuldu && /^[0-9]$/.test(k) ? '' : s.metin;
    Object.assign(s, { metin: gelirTusla(taban, k), dokunuldu: true, durum: '' });
    guncelle();
  }

  function kaydet() { if (deger()) yaz({ tutar: deger(), sonrakiler: s.sonrakiler }); }
  // Yalnızca seçili ayın hücresi boşalır.
  const sil = () => yaz({ tutar: null, sonrakiler: false });

  async function yaz(degisiklik) {
    if (s.durum === 'kaydediliyor') return;
    s.durum = 'kaydediliyor';
    guncelle();
    let yanit;
    try { yanit = await veri.gelirKaydet({ yil, ay, ...degisiklik }); } catch { yanit = { success: false }; }
    if (yanit.success) {
      p.close();
      kaydedince();
      return;
    }
    Object.assign(s, { durum: 'hata', hata: yanit.hata || t(yanit.neden === 'baglanti' ? 'gelir.baglanti' : 'gelir.hata') });
    guncelle();
  }

  function sonucMetni() {
    if (s.durum === 'hata') return s.hata;
    if (!deger()) return t('gelir.gir');
    const kalan = deger() - harcama;
    return kalan >= 0 ? t('gelir.oran', { oran: yuzde(kalan / deger()) }) : t('gelir.asiyor', { tutar: para(-kalan) });
  }

  function guncelle() {
    sigdir(tutar, yazilanTutar(s.metin));
    tutar.classList.toggle('bos', !deger());
    sigdir(sonuc, sonucMetni());
    sonuc.classList.toggle('uyari', s.durum === 'hata');
    kapsam.guncelle(s.sonrakiler);
    const d = gelirDegisimi({ gelirler: v.gelirler, ay, sonrakiler: s.sonrakiler, tutar: deger() });
    degisecek.textContent = d.ilk === d.son
      ? t('gelir.tekAy', { ay: ayYalin(ay), yil })
      : t('gelir.aralik', { ilk: ayYalin(d.ilk), son: ayYalin(d.son), yil });
    farkli.textContent = !d.farkli.length || !deger() ? ''
      : d.farkli.length <= EN_COK_AY_ADI
        ? t('gelir.farkliAylar', { aylar: liste(d.farkli.map(ayYalin)) })
        : t('gelir.farkliSayi', { adet: d.farkli.length });
    kaydetDugmesi.textContent = t(s.durum === 'kaydediliyor' ? 'ekle.kaydediliyor' : 'ekle.kaydet');
    kaydetDugmesi.setAttribute('aria-disabled', !deger());
  }
  guncelle();

  const p = panelAc(t('gelir.panel', { ay: ayAdi(yil, ay) }),
    el('div', { class: 'tutar-alani' }, tutar, sonuc),
    kapsam.kok,
    el('div', { class: 'gelir-not', role: 'status' }, degisecek, farkli),
    el('div', { class: 'tuslar', role: 'group', 'aria-label': t('ekle.tuslar') }, ...TUSLAR.map((k) =>
      el('button', { type: 'button', 'aria-label': k === 'sil' ? t('ekle.sil') : null, onclick: () => bas(k) }, k === 'sil' ? ikon('sil', 26) : k))),
    kaydetDugmesi,
    girilmis ? onayliDugme(t('gelir.sil'), t('gelir.silOnay', { ay: ayYalin(ay) }), sil) : null);
  p.classList.add('gelir-panel');
  p.addEventListener('keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const k = e.key === 'Backspace' ? 'sil' : e.key;
    if (/^[0-9]$/.test(k) || k === 'sil') { e.preventDefault(); bas(k); }
  });
}
