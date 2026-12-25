// Sağlayıcı arayüzü (mock ve api aynı):
//   ornek            true ise ekranda "Örnek veri" yazar
//   yilVerisi(yil)   { yil, yillar, kayitlar, gelirler, butceler }
//     kayitlar  [{ tarih: 'YYYY-AA-GG', aciklama, kategori, tutar, odeme, not }]
//     gelirler  12 öğe, girilmemiş ay null
//     butceler  [{ kategori, tutar }]
//   kaydet(kayit)    { rid, tarih, aciklama, kategori, tutar, odeme, not, taksit }
//                    → { success, mesaj, adet, tekrar } | { success: false, hata }
//   gelirKaydet({ yil, ay, tutar, sonrakiler })
//                    sonrakiler true ise o yılın sonraki ayları da değişir
//                    → { success, adet } | { success: false, hata }
// kategori ve odeme her yerde Sheet'teki addır.
export { mock as veri } from './mock.js';
