// Örnek veri sağlayıcısı. Bütün rakamlar uydurmadır (docs/tasarim taslaklarından).
// Kayıtlar yalnızca bellekte durur, sayfa yenilenince başa döner.
import { hedefCikar } from '../lib/alim.js';
import { butceDegistir, varlikEkle } from '../lib/degisiklik.js';
import { EN_COK_HEDEF } from '../lib/hedef.js';
import { kategori, KATEGORILER, odeme, odemeBul } from '../lib/eslesme.js';
import { EN_COK_TAKSIT, kurus, taksitBol, taksitNotu } from '../lib/taksit.js';
import { tarihOku, tarihYaz } from '../lib/tarih.js';

const BUTCELER = {
  kartborcu: 3000, fatura: 2500, internet: 1500, market: 15000, ulasim: 4000, saglik: 2000,
  sigorta: 3000, diger: 3000, yemek: 6000, eglence: 2000, giyim: 4000, hobi: 3000,
  abonelik: 1500, aile: 0, seyahat: 8000, bakim: 1500, ev: 0,
};

// 2026 Ocak–Kasım kategori toplamları.
const AYLIK = {
  kartborcu: [1900, 1600, 2500, 1500, 2300, 2000, 1500, 2300, 1400, 2100, 1500],
  fatura: [1300, 1800, 2400, 1300, 1500, 2100, 2500, 2000, 1700, 2600, 1200],
  internet: [1400, 900, 800, 800, 1000, 1400, 800, 1200, 1300, 1000, 1200],
  market: [7300, 7300, 8600, 12900, 10600, 9600, 12000, 10800, 9400, 13900, 13000],
  ulasim: [2400, 3200, 3100, 3900, 3600, 2500, 4200, 2100, 2800, 3600, 2200],
  saglik: [1500, 900, 1700, 1800, 1600, 2000, 1300, 1700, 1600, 1600, 1400],
  sigorta: [2900, 3100, 2200, 2500, 1500, 2600, 2500, 3100, 2800, 1900, 0], // Kasım: kasko taksiti
  diger: [2600, 1400, 2200, 1700, 1600, 1500, 2700, 1600, 1800, 2100, 2900],
  yemek: [3000, 4300, 4700, 5900, 5600, 5800, 3700, 4200, 4000, 5900, 6100],
  eglence: [1100, 1100, 1200, 1200, 1500, 1600, 1200, 900, 1400, 1300, 1600],
  giyim: [4100, 3500, 3000, 3300, 3400, 1900, 4000, 3700, 3900, 3700, 2700],
  hobi: [2100, 1500, 2500, 1500, 1500, 1700, 1600, 2000, 1400, 1400, 1600],
  abonelik: [800, 1000, 700, 1500, 1200, 800, 900, 1000, 1000, 800, 1400],
  aile: [2600, 1800, 1900, 1300, 1300, 1600, 1500, 2400, 1400, 1200, 2600],
  seyahat: [0, 0, 1500, 0, 0, 3000, 34000, 2000, 0, 0, 0],
  bakim: [1400, 1200, 1400, 1000, 900, 1400, 1600, 1400, 1400, 1400, 1300],
  ev: [1500, 1900, 1700, 1200, 1200, 1500, 1500, 2200, 2600, 1800, 2500],
};

// Kategori toplamının ay içine dağılımı: açıklama ve günler.
const DAGILIM = {
  kartborcu: ['Kart borcu', 10], fatura: ['Elektrik faturası', 8], internet: ['Ev interneti', 12],
  market: ['Haftalık market', 3, 11, 18, 26], ulasim: ['Akbil', 2, 17], saglik: ['Eczane', 14],
  sigorta: ['Sağlık sigortası', 6], diger: ['Muhtelif', 21], yemek: ['Restoran', 5, 13, 20, 27],
  eglence: ['Sinema', 22], giyim: ['Kıyafet', 16], hobi: ['Spor salonu', 1], abonelik: ['Müzik ve dizi', 4],
  aile: ['Aile yemeği', 24], seyahat: ['Tatil', 9], bakim: ['Berber', 19], ev: ['Ev eşyası', 23],
};

// 2025: her ay aynı kalemler, kalanı ev eşyası. Yıl toplamı 582.300.
const TOPLAM_2025 = [46100, 44300, 47800, 45200, 48900, 47600, 71200, 49500, 44800, 46300, 45100, 45500];
const HER_AY_2025 = { market: 14000, yemek: 6000, giyim: 5000, ulasim: 4000, fatura: 3000, hobi: 3000, saglik: 2000 };
const TATIL_2025 = { ay: 7, tutar: 25000 };

// [gün, açıklama, kategori, tutar, ödeme]
const ARALIK_2026 = [
  [1, 'Haftalık market', 'market', 2400], [1, 'Benzin', 'ulasim', 600],
  [2, 'Dizi platformu', 'abonelik', 800, 'kredi'],
  [3, 'Elektrik faturası', 'fatura', 1400, 'havale'],
  [4, 'Öğle yemeği', 'yemek', 800],
  [5, 'Haftalık market', 'market', 2100],
  [6, 'Akşam yemeği', 'yemek', 1400, 'kredi'],
  [7, 'Spor salonu', 'hobi', 1500, 'kredi'],
  [8, 'Uçak bileti', 'seyahat', 8000, 'kredi'],
  [9, 'Müzik aboneliği', 'abonelik', 400, 'kredi'],
  [10, 'Ev interneti', 'internet', 1000, 'havale'], [10, 'Su faturası', 'fatura', 600, 'havale'],
  [11, 'Dizüstü bilgisayar', 'ev', 17000, 'kredi'],
  [12, 'Kahvaltı', 'yemek', 600],
  [13, 'Haftalık market', 'market', 2400],
  [14, 'Sinema', 'eglence', 500, 'nakit'],
  [15, 'Mont', 'giyim', 3300, 'kredi'], [15, 'Eczane', 'saglik', 2500], [15, 'Doğum günü yemeği', 'yemek', 2500, 'kredi'],
  [15, 'Haftalık market', 'market', 2500], [15, 'Hediye', 'diger', 1700],
  [16, 'Mobilya', 'ev', 7000, 'kredi'],
  [17, 'Akbil', 'ulasim', 500],
  [18, 'Manav', 'market', 500, 'nakit'],
  [19, 'Benzin', 'ulasim', 1800],
  [20, 'Market', 'market', 1400], [20, 'Kargo', 'diger', 300],
  [21, 'Akşam yemeği', 'yemek', 1500, 'kredi'],
  [22, 'Kasap', 'market', 600], [22, 'Berber', 'bakim', 500, 'nakit'], [22, 'Kahve', 'yemek', 200], [22, 'Otopark', 'ulasim', 100, 'nakit'],
  [23, 'Şampuan', 'bakim', 150], [23, 'Çay', 'yemek', 100, 'nakit'], [23, 'Fırın', 'market', 100], [23, 'Kozmetik', 'bakim', 350, 'kredi'],
  [24, 'Restoran', 'yemek', 900],
];

// İleri tarihli tek ödemeler: [ay, gün, açıklama, kategori, tutar, ödeme]
const TEKLER_2027 = [
  [1, 6, 'Elektrik faturası', 'fatura', 1650.5, 'havale'], [1, 20, 'Araç muayenesi', 'ulasim', 3200],
  [2, 10, 'Banyo tadilatı', 'ev', 30000, 'havale'], // Şubat geliri aşar
  [3, 12, 'Uçak bileti', 'seyahat', 6500, 'kredi'],
  [9, 6, 'Kurs kaydı', 'hobi', 8000, 'havale'],
];

const satir = (tarih, aciklama, kat, tutar, od = 'banka', not = '') =>
  ({ tarih, aciklama, kategori: kategori(kat).sheet, tutar, odeme: odeme(od).sheet, not });

const taksitli = (tarih, aciklama, kat, toplam, adet, kod) =>
  taksitBol(toplam, adet, tarih).map((p) => satir(p.tarih, aciklama, kat, p.tutar, 'kredi', taksitNotu(p.no, adet, kod)));

/** Kategorinin ay toplamını DAGILIM günlerine böler. */
function dagit(yil, ay, kat, toplam) {
  const [aciklama, ...gunler] = DAGILIM[kat];
  const pay = Math.floor(toplam / gunler.length);
  return gunler.map((gun, j) => satir(tarihYaz(yil, ay, gun), aciklama, kat, j ? pay : toplam - pay * (gunler.length - 1)));
}

function ornekKayitlar() {
  const liste = [];
  TOPLAM_2025.forEach((toplam, i) => {
    const kalemler = { ...HER_AY_2025, ...(i + 1 === TATIL_2025.ay ? { seyahat: TATIL_2025.tutar } : {}) };
    const ev = toplam - Object.values(kalemler).reduce((a, b) => a + b, 0);
    for (const [kat, tutar] of Object.entries({ ...kalemler, ev })) liste.push(...dagit(2025, i + 1, kat, tutar));
  });
  for (const [kat, aylar] of Object.entries(AYLIK)) {
    aylar.forEach((toplam, i) => { if (toplam) liste.push(...dagit(2026, i + 1, kat, toplam)); });
  }
  // Yılı aşan taksit: 30 Kasım 2026 – 30 Temmuz 2027, Şubat'ta 28'ine düşer.
  liste.push(...taksitli('2026-11-30', 'Kasko', 'sigorta', 18000, 9, 'KSK1'));
  for (const [gun, ...k] of ARALIK_2026) liste.push(satir(tarihYaz(2026, 12, gun), ...k));
  for (const [ay, gun, ...k] of TEKLER_2027) liste.push(satir(tarihYaz(2027, ay, gun), ...k));
  // Kuruş farkı son taksitte: 3.333,33 + 3.333,33 + 3.333,34
  liste.push(...taksitli('2027-01-15', 'Telefon', 'ev', 10000, 3, 'TLF1'));
  return liste;
}

const HEDEF_ORANI = 0.5;
const HEDEFLER = [
  { ad: 'Acil fon', hedef: 250000, biriken: 250000 },
  { ad: 'Araba', hedef: 400000, biriken: 170000 },
  { ad: 'Ev', hedef: 2000000, biriken: 0 },
];
const VARLIKLAR = [
  { tarih: '2026-11-01', fon: 245000, hisse: 97000, nakit: 0 },
  { tarih: '2026-12-01', fon: 270000, hisse: 102000, nakit: 0 },
  { tarih: '2027-01-01', fon: 300000, hisse: 120000, nakit: 0 },
];

const GELIRLER = {
  2025: Array(12).fill(85000),
  2026: Array(12).fill(100000),
  2027: [110000, 30000, 110000, ...Array(9).fill(null)],
};

export function mockOlustur() {
  const kayitlar = ornekKayitlar();
  const gelirler = structuredClone(GELIRLER);
  let butceler = Object.entries(BUTCELER).map(([id, tutar]) => ({ kategori: kategori(id).sheet, tutar }));
  let hedefler = HEDEFLER, hedefOrani = HEDEF_ORANI, varliklar = VARLIKLAR;
  const islenen = new Map();
  return {
    ornek: true,
    kategoriler: () => KATEGORILER.map((k) => k.sheet),
    durum: () => ({ anahtar: true, gecersiz: false, yenileniyor: false, yenilemeHatasi: false, alinma: null, atlanan: [], bekleyen: [] }),

    async yilVerisi(yil) {
      return {
        yil,
        yillar: [...new Set(kayitlar.map((k) => tarihOku(k.tarih).yil))].sort(),
        kayitlar: kayitlar.filter((k) => tarihOku(k.tarih).yil === yil).map((k) => ({ ...k })),
        gelirler: [...(gelirler[yil] ?? Array(12).fill(null))],
        butceler: structuredClone(butceler),
        hedefOrani,
        hedefler: structuredClone(hedefler),
        varliklar: structuredClone(varliklar),
        duzenlenir: true,
      };
    },

    async kaydet({ rid, tarih, aciklama, kategori: kat, tutar, odeme: od, not = '', taksit }) {
      if (islenen.has(rid)) return { success: true, mesaj: 'Zaten kayıtlı', adet: islenen.get(rid), tekrar: true };
      if (!rid || !(kurus(tutar) > 0)) return { success: false, hata: 'Geçersiz kayıt' };
      const adet = taksit > 1 ? taksit : 1;
      if (adet > 1 && (odemeBul(od)?.id !== 'kredi' || adet > EN_COK_TAKSIT || !Number.isInteger(adet))) {
        return { success: false, hata: 'Geçersiz taksit' };
      }
      const kod = rid.replace(/\W/g, '').slice(0, 4).toUpperCase();
      for (const p of taksitBol(tutar, adet, tarih)) {
        const taksitMetni = adet > 1 ? taksitNotu(p.no, adet, kod) : '';
        kayitlar.push({ tarih: p.tarih, aciklama, kategori: kat, tutar: p.tutar, odeme: od,
          not: [not, taksitMetni].filter(Boolean).join(' ') });
      }
      islenen.set(rid, adet);
      return { success: true, mesaj: 'Kaydedildi', adet, tekrar: false };
    },

    async gelirKaydet({ yil, ay, tutar, sonrakiler }) {
      if (!(ay >= 1 && ay <= 12) || !(tutar === null || tutar > 0)) return { success: false, hata: 'Geçersiz gelir' };
      gelirler[yil] ??= Array(12).fill(null);
      const son = sonrakiler ? 12 : ay;
      for (let a = ay; a <= son; a++) gelirler[yil][a - 1] = tutar;
      return { success: true, adet: son - ay + 1 };
    },
    async butceKaydet({ kategori: kat, tutar }) {
      if (!(tutar >= 0)) return { success: false, hata: 'Geçersiz bütçe' };
      butceler = butceDegistir(butceler, kat, tutar);
      return { success: true };
    },
    async varlikKaydet({ tarih, fon, hisse, nakit }) {
      if (![fon, hisse, nakit].every((n) => n >= 0)) return { success: false, hata: 'Geçersiz tutar' };
      varliklar = varlikEkle(varliklar, { tarih, fon, hisse, nakit });
      return { success: true };
    },
    async alimKaydet({ ad, tarih, fon, hisse, nakit, alim }) {
      if (!(alim > 0) || ![fon, hisse, nakit].every((n) => n >= 0)) return { success: false, hata: 'Geçersiz tutar' };
      varliklar = varlikEkle(varliklar, { tarih, fon, hisse, nakit, alim });
      hedefler = hedefCikar(hedefler, ad);
      return { success: true };
    },
    async hedefKaydet({ hedefler: yeni, hedefOrani: oran }) {
      if (yeni.length > EN_COK_HEDEF || !(oran >= 0 && oran <= 1)) return { success: false, hata: 'Geçersiz hedef' };
      hedefler = yeni.map((h) => ({ ...h, biriken: 0 }));
      hedefOrani = oran;
      return { success: true };
    },
  };
}

export const mock = mockOlustur();
