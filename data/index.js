// Sağlayıcı arayüzü (mock ve api):
//   ornek            true ise ekranda "Örnek veri" yazar
//   yilVerisi(yil)   { yil, yillar, kayitlar, gelirler, butceler, hedefOrani, hedefler }
//     kayitlar  [{ tarih: 'YYYY-AA-GG', aciklama, kategori, tutar, odeme, not, bekliyor }]
//     gelirler  12 öğe, girilmemiş ay null
//     butceler  [{ kategori, tutar }]
//     hedefOrani  gelirin birikmesi istenen payı, örneğin 0.5
//     hedefler  [{ ad, hedef, biriken }]
//   kategoriler()    seçilebilen kategorilerin Sheet'teki adları
//   durum()          { anahtar, gecersiz, yenileniyor, yenilemeHatasi, alinma, atlanan, bekleyen }
//   kaydet(kayit, { yerine })   kayit: { rid, tarih, aciklama, kategori, tutar, odeme, not, taksit }
//                    → { success } | { success: false, hata }
//   gelirKaydet({ yil, ay, tutar, sonrakiler })
//                    tutar null ise gelir silinir, sonrakiler true ise o yılın sonraki ayları da değişir
//                    → { success, adet } | { success: false, neden, hata }
//   yalnızca api: basla, uyan, yenile, anahtarGir, duzelt, yenidenGonder, kayitSil, cikis
// kategori ve odeme her yerde Sheet'teki addır.
import { servisAdresi } from './adres.js';
import { apiOlustur } from './api.js';
import { depoOlustur } from './depo.js';
import { mock } from './mock.js';

const api = apiOlustur({ depo: depoOlustur(), adres: servisAdresi(location) });

/** Ekranların kullandığı sağlayıcı: varsayılan gerçek veri, seçilirse örnek. */
export let veri = api;
export const ornekleBak = (ornek) => { veri = ornek ? mock : api; };
export { api };
