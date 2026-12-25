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

// 2026’da, 2027’de, 2024’te gibi bulunma eki. Sayının okunuşuna göre.
const BIRLER_DE = ['', 'de', 'de', 'te', 'te', 'te', 'da', 'de', 'de', 'da'];
const ONLAR_DE = ['', 'da', 'de', 'da', 'ta', 'de', 'ta', 'te', 'de', 'da'];
export const bulunmaEki = (n) => BIRLER_DE[n % 10] || ONLAR_DE[Math.floor(n / 10) % 10] || 'de';
const AY_DE = ['ta', 'ta', 'ta', 'da', 'ta', 'da', 'da', 'ta', 'de', 'de', 'da', 'ta'];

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

  'secici.yil': 'Yıl seç',
  'secici.ay': 'Ay seç',
  'genel.ayTutar': '{ay} {tutar}',

  'gelir.baslik': 'Gelir',
  'gelir.panel': '{ay} geliri',
  'gelir.kapsam': 'Hangi aylar',
  'gelir.sadece': 'Sadece {ay}',
  'gelir.hep': 'Bundan sonra hep',
  'gelir.gir': 'Gelir tutarını gir',
  'gelir.oran': 'Tasarruf oranı {oran} olur',
  'gelir.asiyor': 'Harcaman bu geliri {tutar} aşıyor',
  'gelir.tekAy': '{ay} {yil} değişecek',
  'gelir.aralik': '{ilk}–{son} {yil} değişecek',
  'gelir.farkliAylar': '{aylar} için farklı gelir girilmiş, üzerine yazılacak',
  'gelir.farkliSayi': '{adet} ayda farklı gelir girilmiş, üzerine yazılacak',
  'gelir.hata': 'Kaydedilemedi, tekrar dene',

  'yil.baslik': 'Yıllık özet',
  'yil.ozeti': '{yil} özeti',
  'yil.don': 'Bu aya dön',
  'yil.biriktirdin': ({ yuzde, oran }) => `biriktirdin, gelirinin ${oran}’${iyelikEki(yuzde)}`,
  'yil.biriktirdinSade': 'biriktirdin',
  'yil.asti': 'gelirinden fazla harcadın',
  'yil.gelirYok': 'harcadın, gelir girilmedi',
  'yil.planlanan': 'planlanan harcama',
  'yil.eksikAy': '{adet} ayın geliri girilmedi, hesaba katılmadı',
  'yil.gelir': 'Gelir',
  'yil.harcama': 'Harcama',
  'yil.birikim': 'Birikim',
  'yil.asan': 'Aşan',
  'yil.gelirAsan': 'Geliri aşan',
  'yil.gelirAsildi': 'Gelir aşıldı',
  'yil.birimBin': 'Bin ₺, toplam boy gelirin',
  'yil.birim': '₺, toplam boy gelirin',
  'yil.tasarruf': 'Tasarruf {oran}',
  'yil.tasarrufPlan': 'Planlanan tasarruf {oran}',
  'yil.ortalama': 'Aylık ortalama harcama',
  'yil.enCok': 'En çok biriktirdiğin ay',
  'yil.enAz': 'En az biriktirdiğin ay',
  'yil.enCokAsan': 'Geliri en çok aşan ay',
  'yil.ayTutar': '{ay}, {tutar}',
  'yil.ses': '{ay}, harcama {harcama}, {durum}',
  'yil.sesBirikim': 'birikim {tutar}',
  'yil.sesAsan': 'geliri aşan {tutar}',

  'kategoriler.asan': 'Bütçeyi aşanlar',
  'kategoriler.butcesiz': 'Bütçesiz',
  'kategoriler.icinde': 'Bütçe içinde',
  'kategoriler.asildi': '{tutar} aşıldı, bütçe {butce}',
  'kategoriler.kaldi': '{tutar} kaldı',
  'kategoriler.ortalama': 'Aylık ortalama {tutar}',
  'kategoriler.bos': 'Bu ayda harcama yok',

  'yaklasan.baslik': 'Yaklaşan ödemeler',
  'yaklasan.son': ({ ay, yil, no, yilli }) => `Son ödeme ${ay}’${yilli ? bulunmaEki(yil) : AY_DE[no - 1]}`,
  'yaklasan.bin': '{n}B',
  'yaklasan.ay': '{ay} ödemeleri',
  'yaklasan.taksit': '{gun}, taksit {no}/{adet}',
  'yaklasan.ayBos': 'Bu ayda ödeme yok',
  'yaklasan.yok': 'Yaklaşan ödeme yok',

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
  'ayarlar.gelir': 'Aylık gelir',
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
  'kisayol.giyim': 'Giyim',

  'odeme.banka': 'Banka Kartı',
  'odeme.kredi': 'Kredi Kartı',
  'odeme.havale': 'Havale',
  'odeme.nakit': 'Nakit',
};
