import { hedefCikar } from '../lib/alim.js';
import { butceDegistir, varlikEkle } from '../lib/degisiklik.js';
import { taksitBol, taksitNotu } from '../lib/taksit.js';
import { tarihOku } from '../lib/tarih.js';
import { hataMetni, yanitTuru } from '../lib/yanit.js';

// Kayıt önce cihazdaki kuyruğa yazılır, sonra gönderilir. Kuyruk kaydı:
//   { rid, sira, kayit, durum, ilkDeneme, deneme, sonraki, hata }
//   durum      bekliyor | red (sen çözene kadar gönderilmez) | yazildi (yeni veri gelince düşer)
//   ilkDeneme  ilk istekten hemen önce yazılır: doluysa kayıt Sheet'e ulaşmış olabilir
//   deneme     sunucunun geçici hatayla yanıtladığı deneme sayısı; bağlantı yokluğu sayılmaz
export const EN_COK_DENEME = 5;
export const ARALIKLAR = [5_000, 15_000, 45_000, 120_000, 300_000];
// Sunucu rid'i 60 gün hatırlar. Yaklaşınca kendiliğinden gönderilmez, sorulur.
export const RID_OMRU = 55 * 86_400_000;
const ZAMAN_ASIMI = 45_000;
const TAZE = 60_000; // öne gelince bundan yeni veri yeniden istenmez
const AYLAR_BOS = () => Array(12).fill(null);

class BaglantiYok extends Error {}

/** Aynı anda tek iş: tarayıcıda açık bütün pencereler için ortak kilit. */
function kilitOlustur() {
  if (globalThis.navigator?.locks) return (is) => navigator.locks.request('harcama-v2', is);
  let son = Promise.resolve();
  return (is) => {
    const bu = son.then(is);
    son = bu.catch(() => {});
    return bu;
  };
}

const sheetTarihi = (iso) => iso.split('-').reverse().join('.');

function veriyiCevir(y, alinma) {
  return {
    alinma,
    kayitlar: y.kayitlar.filter((k) => /^\d{4}-\d\d-\d\d$/.test(k?.[0]) && Number.isFinite(k[3]))
      .map(([tarih, aciklama, kategori, tutar, odeme, not]) => ({ tarih, aciklama: String(aciklama ?? ''), kategori: String(kategori ?? ''), tutar, odeme: String(odeme ?? ''), not: String(not ?? '') })),
    atlanan: y.atlanan ?? [],
    kategoriler: (y.kategoriler ?? []).map(String).filter((k) => k.trim()),
    gelirler: y.gelirler ?? {},
    butceler: y.butceler ?? [],
    hedefOrani: y.hedefOrani || 0,
    hedefler: y.hedefler ?? [],
    // Eski Apps Script sürümü bu alanı göndermez; o zaman düzenleme düğmeleri gizlenir.
    varliklar: Array.isArray(y.varliklar) ? y.varliklar
      .filter((v) => /^\d{4}-\d\d-\d\d$/.test(v?.[0]) && v.slice(1, 5).every((n) => Number.isFinite(n ?? 0)))
      .map(([tarih, fon, hisse, nakit, alim]) => ({ tarih, fon: fon ?? 0, hisse: hisse ?? 0, nakit: nakit ?? 0, alim: alim ?? 0 }))
      .sort((a, b) => a.tarih.localeCompare(b.tarih)) : null,
  };
}

export function apiOlustur({
  depo, adres, istek = (...a) => fetch(...a), simdi = Date.now, kilit = kilitOlustur(),
  cevrimici = () => globalThis.navigator?.onLine !== false,
  zamanla = (is, ms) => setTimeout(is, ms), zamaniBirak = (z) => clearTimeout(z),
}) {
  let anahtar = null, son = null, kuyruk = [];
  let gecersiz = false; // sunucu anahtarı reddetti
  let yenileniyor = false, yenilemeHatasi = false;
  let agHatasi = 0; // art arda bağlantı hatası
  let siradaki = null, zamanlayici = null;
  const dinleyenler = new Set();
  const bildir = () => dinleyenler.forEach((d) => d());

  // ---- istek
  async function gonder(govde, key = anahtar) {
    const iptal = new AbortController();
    const sure = setTimeout(() => iptal.abort(), ZAMAN_ASIMI);
    try {
      let metin;
      try {
        // text/plain: CORS ön isteği oluşmaz. Anahtar yalnızca gövdede.
        const y = await istek(adres, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' },
          body: JSON.stringify({ key, ...govde }), credentials: 'omit', cache: 'no-store', referrerPolicy: 'no-referrer', signal: iptal.signal });
        metin = await y.text();
      } catch {
        throw new BaglantiYok(); // özgün hata adres taşıyabilir, dışarı verilmez
      }
      try { return JSON.parse(metin) ?? {}; } catch { return {}; } // Google'ın HTML hata sayfası
    } finally {
      clearTimeout(sure);
    }
  }

  // ---- cihazdaki durum
  async function kuyruguOku() { kuyruk = await depo.kuyruk(); }
  async function tazele() {
    [anahtar, son, kuyruk] = await Promise.all([depo.oku('anahtar'), depo.oku('veri'), depo.kuyruk()]);
    anahtar ??= null;
    son ??= null;
  }

  async function yetkisiz(key) {
    // Bu arada yeni anahtar girildiyse ona dokunma.
    if (await depo.oku('anahtar') === key) await depo.sil('anahtar');
    gecersiz = true;
    await tazele();
  }

  /** dusecek: veri isteği başlarken Sheet'e yazılmış olan, artık veride bulunan kayıtlar. */
  async function veriyiKaydet(yanit, key, dusecek = []) {
    if (await depo.oku('anahtar') !== key) return; // bu arada çıkış yapıldı
    const yeni = veriyiCevir(yanit, simdi());
    await depo.veriYaz(yeni, dusecek);
    son = yeni;
    await kuyruguOku();
  }

  // ---- gönderim
  const eski = (k) => k.ilkDeneme !== null && simdi() - k.ilkDeneme > RID_OMRU;
  const gonderilir = (k, zorla) => k.durum === 'bekliyor' && !eski(k) && (zorla || (k.deneme < EN_COK_DENEME && k.sonraki <= simdi()));

  /** Kuyruğu sırayla gönderir. Dönen: 'tamam' | 'baglanti' | 'yetkisiz' */
  async function bosalt(zorla) {
    const denenen = new Set();
    for (;;) {
      await kuyruguOku();
      const aday = kuyruk.find((k) => !denenen.has(k.rid) && gonderilir(k, zorla));
      if (!aday) return 'tamam';
      denenen.add(aday.rid);
      const k = await depo.kuyrukDegistir(aday.rid, (x) => (x.durum === 'bekliyor' ? { ...x, ilkDeneme: x.ilkDeneme ?? simdi() } : undefined));
      if (!k) continue; // bu arada düzeltmeye alındı veya silindi
      const key = anahtar;
      const { tarih, aciklama, kategori, tutar, odeme, not, taksit } = k.kayit;
      let yanit;
      try {
        yanit = await gonder({ rid: k.rid, tarih: sheetTarihi(tarih), aciklama, kategori, tutar, odeme, not, ...(taksit > 1 ? { taksit } : {}) });
      } catch (e) {
        if (!(e instanceof BaglantiYok)) throw e;
        return 'baglanti';
      }
      const tur = yanitTuru(yanit); // tekrar: true da success'tir
      if (tur === 'yetkisiz') {
        await yetkisiz(key);
        return 'yetkisiz';
      }
      const hata = hataMetni(yanit, key);
      await depo.kuyrukDegistir(k.rid, (x) => {
        if (tur === 'tamam') return { ...x, durum: 'yazildi', hata: null };
        if (tur === 'red') return { ...x, durum: 'red', hata };
        const deneme = x.deneme + 1;
        return { ...x, deneme, hata, sonraki: simdi() + ARALIKLAR[Math.min(deneme, ARALIKLAR.length) - 1] };
      });
      agHatasi = 0;
      await kuyruguOku();
      bildir();
    }
  }

  async function veriCek() {
    const key = anahtar;
    const dusecek = kuyruk.filter((k) => k.durum === 'yazildi').map((k) => k.rid);
    const yanit = await gonder({ action: 'veri' });
    const tur = yanitTuru(yanit);
    if (tur === 'yetkisiz') return yetkisiz(key);
    yenilemeHatasi = tur !== 'tamam' || !Array.isArray(yanit.kayitlar);
    if (!yenilemeHatasi) await veriyiKaydet(yanit, key, dusecek);
  }

  async function turAt({ zorla, cek }) {
    zamaniBirak(zamanlayici);
    try {
      await tazele();
      if (!anahtar) return;
      cek ||= yenilemeHatasi;
      // Hiç denenmemiş kayıt düzeltilebilir kalsın diye bağlantı yokken istek yapılmaz.
      if (!cevrimici()) throw new BaglantiYok();
      yenileniyor = cek;
      if (cek) bildir();
      const sonuc = await bosalt(zorla);
      if (sonuc === 'baglanti') throw new BaglantiYok();
      if (sonuc === 'tamam' && cek) await veriCek();
      agHatasi = 0;
    } catch (e) {
      if (!(e instanceof BaglantiYok)) throw e;
      agHatasi++;
      if (cek) yenilemeHatasi = true;
    } finally {
      yenileniyor = false;
      planla();
      bildir();
    }
  }

  /** Önce kuyruk gider, sonra veri yenilenir. Henüz başlamamış tur varsa onunla birleşir. */
  function tur({ zorla = false, cek = false } = {}) {
    if (siradaki) {
      siradaki.zorla ||= zorla;
      siradaki.cek ||= cek;
      return siradaki.soz;
    }
    const bu = siradaki = { zorla, cek };
    // Depo hatası ekranı düşürmesin; kayıt cihazda durur, sonraki turda denenir.
    bu.soz = kilit(() => { siradaki = null; return turAt(bu); }).catch(() => { if (siradaki === bu) siradaki = null; });
    return bu.soz;
  }

  function planla() {
    zamaniBirak(zamanlayici);
    if (!anahtar) return;
    const bekleyen = kuyruk.filter((k) => k.durum === 'bekliyor' && k.deneme < EN_COK_DENEME && !eski(k));
    if (!bekleyen.length) return;
    const agBekle = agHatasi ? ARALIKLAR[Math.min(agHatasi, ARALIKLAR.length) - 1] : 0;
    const ms = Math.max(agBekle, Math.min(...bekleyen.map((k) => k.sonraki)) - simdi(), 0);
    zamanlayici = zamanla(() => tur(), ms);
  }

  // ---- ekranlara
  /** Bekleyen kayıt, sunucunun yapacağı gibi aylara bölünmüş görünür. */
  const kuyrukKayitlari = () => kuyruk.filter((k) => k.durum !== 'red').flatMap(({ rid, durum, kayit: { taksit, ...k } }) =>
    taksitBol(k.tutar, taksit, k.tarih).map((p) => ({ ...k, tarih: p.tarih, tutar: p.tutar,
      not: taksit > 1 ? [k.not, taksitNotu(p.no, taksit, rid.replace(/\W/g, '').slice(0, 4).toUpperCase())].filter(Boolean).join(' ') : k.not,
      bekliyor: durum === 'bekliyor' })));

  const hal = (k) => (k.durum === 'red' ? 'red' : eski(k) ? 'eski' : k.deneme >= EN_COK_DENEME ? 'sorun' : 'bekliyor');
  const duzeltilir = (k) => k.durum === 'red' || (k.durum === 'bekliyor' && k.ilkDeneme === null);
  const silinir = (k) => duzeltilir(k) || (k.durum === 'bekliyor' && hal(k) !== 'bekliyor');

  async function degistir(rid, degis) {
    const sonuc = await depo.kuyrukDegistir(rid, degis);
    await kuyruguOku();
    bildir();
    return sonuc;
  }

  /** Kuyruğa girmez: bağlantı yoksa kaydedilmez. isle, cihazdaki veriyi aynı şekilde değiştirir. */
  function dogrudanYaz(govde, isle) {
    if (!cevrimici()) return Promise.resolve({ success: false, neden: 'baglanti' });
    return kilit(async () => {
      const key = anahtar;
      let yanit;
      try { yanit = await gonder(govde); } catch { return { success: false, neden: 'baglanti' }; }
      const t = yanitTuru(yanit);
      if (t === 'yetkisiz') {
        await yetkisiz(key);
        bildir();
        return { success: false, neden: 'yanlis' };
      }
      if (t !== 'tamam') return { success: false, neden: 'sunucu', hata: hataMetni(yanit, key) };
      const v = await depo.oku('veri');
      if (v) {
        isle(v);
        await depo.yaz('veri', v);
        son = v;
      }
      bildir();
      return { success: true, adet: yanit.adet };
    });
  }

  return {
    ornek: false,
    dinle(d) { dinleyenler.add(d); return () => dinleyenler.delete(d); },

    /** Cihazdaki anahtarı ve son veriyi açar, sonra arkadan yeniler. */
    async basla() {
      await tazele();
      if (anahtar) tur({ zorla: true, cek: true });
      return Boolean(anahtar);
    },
    uyan: () => tur({ zorla: true, cek: !son || simdi() - son.alinma > TAZE }),
    yenile: () => tur({ zorla: true, cek: true }),

    /** Dönen: { success } veya { success: false, neden: 'yanlis' | 'baglanti' | 'sunucu', hata } */
    async anahtarGir(key) {
      let yanit;
      try { yanit = await gonder({ action: 'veri' }, key); } catch { return { success: false, neden: 'baglanti' }; }
      const t = yanitTuru(yanit);
      if (t === 'yetkisiz') return { success: false, neden: 'yanlis' };
      if (t !== 'tamam' || !Array.isArray(yanit.kayitlar)) return { success: false, neden: 'sunucu', hata: hataMetni(yanit, key) };
      await depo.yaz('anahtar', key);
      // Tarayıcı yer açmak için bekleyen kayıtları silmesin.
      globalThis.navigator?.storage?.persist?.().catch(() => {});
      await veriyiKaydet(yanit, key);
      await tazele();
      gecersiz = yenilemeHatasi = false;
      agHatasi = 0;
      if (kuyruk.length) tur({ zorla: true, cek: true });
      return { success: true };
    },

    durum: () => ({
      anahtar: Boolean(anahtar), gecersiz, yenileniyor, yenilemeHatasi,
      alinma: son?.alinma ?? null, atlanan: son?.atlanan ?? [],
      bekleyen: kuyruk.filter((k) => k.durum !== 'yazildi').map((k) => ({
        rid: k.rid, kayit: k.kayit, hal: hal(k), hata: k.hata,
        duzeltilir: duzeltilir(k), silinir: silinir(k),
        // Yanıtı gelmemiş kayıt Sheet'e ulaşmış olabilir.
        belirsiz: k.durum === 'bekliyor' && k.ilkDeneme !== null,
        // İlk denemesi sürüyor: henüz bir aksilik yok.
        yolda: k.durum === 'bekliyor' && k.deneme === 0 && !agHatasi && cevrimici(),
      })),
    }),

    kategoriler: () => son?.kategoriler ?? [],

    async yilVerisi(yil) {
      if (!son) throw new Error('veri yok');
      const kayitlar = [...son.kayitlar, ...kuyrukKayitlari()];
      return {
        yil,
        yillar: [...new Set(kayitlar.map((k) => tarihOku(k.tarih).yil))].sort(),
        kayitlar: kayitlar.filter((k) => tarihOku(k.tarih).yil === yil),
        gelirler: [...(son.gelirler[yil] ?? AYLAR_BOS())],
        butceler: son.butceler, hedefOrani: son.hedefOrani, hedefler: son.hedefler,
        varliklar: son.varliklar ?? [], duzenlenir: Array.isArray(son.varliklar),
      };
    },

    /** Kuyruğa yazılınca döner, gönderimi beklemez. */
    async kaydet({ rid, ...kayit }, { yerine = null } = {}) {
      const sira = Math.max(simdi(), ...(await depo.kuyruk()).map((k) => k.sira + 1));
      await depo.kuyrugaEkle({ rid, sira, kayit, durum: 'bekliyor', ilkDeneme: null, deneme: 0, sonraki: 0, hata: null }, yerine);
      await kuyruguOku();
      bildir();
      tur();
      return { success: true };
    },

    /** Kaydı gönderimden çeker ve düzeltmek için döndürür. Artık düzeltilemiyorsa null. */
    async duzelt(rid) {
      const k = await degistir(rid, (x) => (duzeltilir(x) ? { ...x, durum: 'red' } : undefined));
      return k ? k.kayit : null;
    },
    async yenidenGonder(rid) {
      await degistir(rid, (x) => (x.durum === 'yazildi' ? undefined
        : { ...x, durum: 'bekliyor', deneme: 0, sonraki: 0, hata: null, ilkDeneme: eski(x) ? null : x.ilkDeneme }));
      return tur();
    },
    kayitSil: (rid) => degistir(rid, (x) => (silinir(x) ? null : undefined)),

    /** tutar null ise hücre boşalır. */
    gelirKaydet: ({ yil, ay, tutar, sonrakiler }) => dogrudanYaz({ action: 'gelir', yil, ay, tutar, sonrakiler }, (v) => {
      const g = v.gelirler[yil] ??= AYLAR_BOS();
      for (let a = ay; a <= (sonrakiler ? 12 : ay); a++) g[a - 1] = tutar;
    }),
    butceKaydet: ({ kategori, tutar }) => dogrudanYaz({ action: 'butce', kategori, tutar }, (v) => {
      v.butceler = butceDegistir(v.butceler, kategori, tutar);
    }),
    varlikKaydet: ({ tarih, fon, hisse, nakit }) => dogrudanYaz({ action: 'varlik', tarih: sheetTarihi(tarih), fon, hisse, nakit }, (v) => {
      v.varliklar = varlikEkle(v.varliklar, { tarih, fon, hisse, nakit });
    }),
    alimKaydet: ({ ad, tarih, fon, hisse, nakit, alim }) => dogrudanYaz({ action: 'alim', ad, tarih: sheetTarihi(tarih), fon, hisse, nakit, alim }, (v) => {
      v.varliklar = varlikEkle(v.varliklar, { tarih, fon, hisse, nakit, alim });
      v.hedefler = hedefCikar(v.hedefler, ad);
    }),
    hedefKaydet: ({ hedefler, hedefOrani }) => dogrudanYaz({ action: 'hedef', hedefler, hedefOrani }, (v) => {
      Object.assign(v, { hedefler: hedefler.map((h) => ({ ...h, biriken: 0 })), hedefOrani });
    }),

    /** Anahtarı, kayıtlı veriyi ve kuyruğu bu cihazdan siler. Sheet'e dokunmaz. */
    async cikis() {
      await depo.temizle();
      gecersiz = yenilemeHatasi = false;
      zamaniBirak(zamanlayici);
      await tazele();
      bildir();
    },
  };
}
