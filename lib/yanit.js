// Apps Script HTTP kodu hatada da 200 döner; anlam "success" ve "hata" alanlarındadır.
// Geçici Google hataları ve kilit zaman aşımı da success: false ile gelir.
const YETKISIZ = /^yetkisiz istek/iu;
// Kaydın kendisiyle ilgili hatalar: "Geçersiz ..." ve hücre doğrulama kuralı (Sheet'in diline göre).
const KAYIT_HATASI = /^geçersiz|data validation|veri doğrulama|doğrulama kural/iu;

/** 'tamam' | 'yetkisiz' | 'red' (yeniden denemek işe yaramaz) | 'gecici' */
export function yanitTuru(yanit) {
  if (yanit?.success === true) return 'tamam';
  const hata = String(yanit?.hata ?? '').trim().replace(/^(error|exception|hata):\s*/iu, '');
  return YETKISIZ.test(hata) ? 'yetkisiz' : KAYIT_HATASI.test(hata) ? 'red' : 'gecici';
}

/** Ekranda gösterilecek hata metni. Anahtar hiçbir koşulda metinde kalmaz. */
export function hataMetni(yanit, anahtar) {
  const hata = String(yanit?.hata ?? '').trim();
  return (anahtar ? hata.replaceAll(anahtar, '…') : hata).slice(0, 200) || null;
}
