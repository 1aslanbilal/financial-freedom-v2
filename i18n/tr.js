// Ekranda görünen bütün metinler. Değer ya {alan} içeren metin ya da
// dilin eklerini hesaplayan bir fonksiyondur.

// 28’i, 30’u, 56’sı gibi iyelik eki.
const BIRLER = ['', 'i', 'si', 'ü', 'ü', 'i', 'sı', 'si', 'i', 'u'];
const ONLAR = ['', 'u', 'si', 'u', 'ı', 'si', 'ı', 'i', 'i', 'ı'];
export function iyelikEki(n) {
  const s = Math.abs(Math.round(n));
  if (s === 0) return 'ı';
  return BIRLER[s % 10] || ONLAR[Math.floor(s / 10) % 10] || 'ü';
}

export const YEREL = 'tr-TR';

export default {
  'uygulama.ad': 'Harcama',
  'ornek.etiket': 'Örnek veri',
  'ornek.kayit': 'Örnek kayıt, Sheet’e yazılmadı',
  'para': '{n} ₺',
  'kapat': 'Kapat',

  'gezinme.ad': 'Ana gezinme',
  'gezinme.ekle': 'Ekle',
  'gezinme.buay': 'Bu ay',
  'gezinme.kategoriler': 'Kategoriler',
  'gezinme.yaklasan': 'Yaklaşan',

  'yakinda.metin': 'Bu ekran henüz hazır değil',
  'gelir.baslik': 'Gelir',
  'yil.baslik': 'Yıllık özet',

  'ekle.baslik': 'Harcama ekle',
  'ekle.tarih': 'Tarih',
  'ekle.kategori': 'Kategori',
  'ekle.tumu': 'Tümü',
  'ekle.kategoriSec': 'Kategori seç',
  'ekle.aciklama': 'Açıklama',
  'ekle.aciklamaOrnek': 'Açıklama, örneğin Migros',
  'ekle.odeme': 'Ödeme yöntemi',
  'ekle.taksit': 'Taksit sayısı',
  'ekle.pesin': 'Peşin',
  'ekle.taksitEsit': '{adet} taksit, ayda {aylik}',
  'ekle.taksitFarkli': '{adet} taksit, ayda {aylik}, son ay {son}',
  'ekle.tuslar': 'Tutar',
  'ekle.sil': 'Sil',
  'ekle.ondalik': 'Virgül',
  'ekle.kaydet': 'Kaydet',
  'ekle.kaydediliyor': 'Kaydediliyor',
  'ekle.kaydedildi': 'Kaydedildi',
  'ekle.hata': 'Kaydedilemedi, tekrar dene',

  'gun.bugun': 'Bugün',
  'gun.dun': 'Dün',
  'gun.bugunTarih': 'Bugün, {tarih}',

  'buay.oncekiAy': 'Önceki ay',
  'buay.sonrakiAy': 'Sonraki ay',
  'buay.butceAsti': 'Bütçeyi {tutar} aştın',
  'buay.butceKaldi': 'Bütçeden {tutar} kaldı',
  'buay.butceTam': 'Bütçenin tamamı kullanıldı',
  'buay.butceYok': 'Bütçe belirlenmedi',
  'buay.hata': 'Veriler yüklenemedi',
  'buay.sonHareketler': 'Son hareketler',
  'buay.ucBuyuk': 'Ayı büyüten üç harcama',
  'buay.onlarsiz': 'Bunlar olmasa ay {tutar} olurdu',

  'birikim.simdi': 'Bu ay biriken',
  'birikim.gecmis': 'Biriken',
  'birikim.gelecek': 'Planlanana göre kalan',
  'birikim.hedef': 'Hedefin',
  'birikim.oran': ({ yuzde, oran, hedef }) => `Gelirin ${oran}’${iyelikEki(yuzde)}, hedef ${hedef}`,
  'birikim.oranEksi': 'Harcama geliri aştı, hedef {hedef}',
  'birikim.cubuk': 'Birikim hedefinin tamamlanan bölümü: {oran}',
  'birikim.gelirYok': 'Gelir girilmedi',
  'birikim.gelirYokNot': 'Birikimi görmek için bu ayın gelirini gir',

  'grafik.bin': '{n} bin',
  'grafik.butce': 'Bütçe {tutar}',
  'grafik.ozet': '{ay} boyunca biriken harcama. Ay toplamı {toplam}.',
  'grafik.asim': '{butce} bütçe {gun} günü aşılıyor.',

  'ayarlar.baslik': 'Ayarlar',
  'ayarlar.gorunum': 'Görünüm',
  'tema.otomatik': 'Otomatik',
  'tema.acik': 'Açık',
  'tema.koyu': 'Koyu',

  'kategori.market': 'Market & Gıda',
  'kategori.yemek': 'Yemek & Kafe',
  'kategori.ulasim': 'Ulaşım',
  'kategori.saglik': 'Sağlık & İlaç',
  'kategori.abonelik': 'Abonelikler',
  'kategori.giyim': 'Giyim & Aksesuar',
  'kategori.fatura': 'Elektrik, Su, Doğalgaz',
  'kategori.hobi': 'Hobi & Spor',
  'kategori.aile': 'Aile',
  'kategori.bakim': 'Kişisel Bakım',
  'kategori.ev': 'Ev & Teknoloji',
  'kategori.internet': 'İnternet & Telefon',
  'kategori.sigorta': 'Sigorta & Vergi',
  'kategori.seyahat': 'Seyahat',
  'kategori.eglence': 'Eğlence & Etkinlik',
  'kategori.kartborcu': 'Kredi Kart Borcu',
  'kategori.diger': 'Diğer',
  'kisayol.market': 'Market',
  'kisayol.yemek': 'Yemek',
  'kisayol.ulasim': 'Ulaşım',
  'kisayol.saglik': 'Sağlık',

  'odeme.banka': 'Banka Kartı',
  'odeme.kredi': 'Kredi Kartı',
  'odeme.havale': 'Havale',
  'odeme.nakit': 'Nakit',
};
