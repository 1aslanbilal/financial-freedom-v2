# Görevler

Her görev ayrı bir dalda yapılır, onaydan sonra `main`'e alınır.

## 1. İskelet ve iki ekran (mock veriyle)
- PWA iskeleti: `index.html`, `manifest.webmanifest`, service worker, ikon, alt gezinme.
- Tema: Otomatik / Açık / Koyu.
- Metinler `i18n/tr.js` içinde, kategori eşlemesi tek dosyada (CLAUDE.md, Dil).
- `data/` katmanı: `mock` ve `api` sağlayıcıları aynı arayüzü kullanır: `yilVerisi(yil)` (kayıtlar, gelirler, bütçeler, yıllar) ve `kaydet(kayit)`. Bu görevde `api` boş kalır.
- Örnek veri 2026 ve 2027'yi içerir: yılı aşan bir taksit ve 2027'de geliri girilmemiş aylar olsun.
- **Ekle** ve **Bu ay** ekranları.
- Bitti sayılması için: testler geçer, 390x844 açık/koyu ekran görüntüleri taslakla uyumlu, canlı Sheet'e hiç istek gitmez.

## 2. Diğer ekranlar
Yıllık özet, Kategoriler, Yaklaşan, Ayarlar (mock veriyle). Yıllık özet ve Kategoriler'de yıl seçici.

## 2b. Birikim ekranı (mock veriyle)
"Yaklaşan" ekranı "Birikim" ekranına dönüşür (`docs/TASARIM.md`). `yilVerisi` yanıtına `hedefler: [{ ad, hedef, biriken }]` ve `hedefOrani` eklenir; `HEDEF_ORANI` sabiti kalkar. Örnek veriye geliri girilmiş bir 2025 yılı eklenir.

## 3. Apps Script okuma uç noktası
Kod bu repoda tutulmaz (Sheet kimliği içerir), kullanıcı yayınlar. Sözleşme aşağıdadır.

`POST { key, action: "veri" }` bütün yılları tek seferde döndürür:
- `success`
- `kayitlar`: `[tarih "YYYY-AA-GG", açıklama, kategori, tutar, ödeme, not]` dizileri
- `atlanan`: tarihi veya tutarı okunamayan Sheet satırlarının numaraları
- `kategoriler`: Harcama Kayıt'taki açılır liste
- `gelirler`: `{ "2026": [12 öğe], ... }`, girilmemiş ay `null`
- `butceler`: `[{ kategori, tutar }]`
- `hedefOrani`: örneğin `0.5`
- `hedefler`: `[{ ad, hedef, biriken }]`

`POST { key, action: "gelir", yil, ay, tutar, sonrakiler }`: `tutar` sayı ya da `null` (hücreyi boşaltır). Yanıt `{ success, adet }`.

Görev 6 ile eklenenler (Apps Script v4):
- `veri` yanıtına `varliklar`: `[tarih "YYYY-AA-GG", fon, hisse, nakit, alim]` dizileri; `alim` o gün birikimle alınan hedeflerin tutarı, yoksa 0. Bu alan varsa uygulama düzenleme düğmelerini açar.
- `{ action: "butce", kategori, tutar }`: `kategori`, `butceler` içindeki ad (orada yoksa Harcama Kayıt'taki ad; ad farkları CLAUDE.md'de). `tutar` 0 veya üstü. Satır yoksa hata.
- `{ action: "varlik", tarih "GG.AA.YYYY", fon, hisse, nakit }`: aynı tarihin satırı varsa üzerine yazar, `alim` sütununa dokunmaz.
- `{ action: "alim", ad, tarih, fon, hisse, nakit, alim }`: aynı satırı `alim` ile yazar ve `ad` adlı hedefi listeden çıkarır. Değerler son halleridir, sunucu çıkarma yapmaz. Hedef zaten yoksa hata vermez.
- `{ action: "hedef", hedefler: [{ ad, hedef }], hedefOrani }`: listenin tamamını öncelik sırasıyla yazar, en çok 6.
- Hepsi `{ success }` veya `{ success: false, hata }` döndürür ve aynı istek iki kez gelirse sonuç değişmez.

`action` yoksa istek harcama kaydıdır (CLAUDE.md, Kayıt isteği). İşlenen `rid` sunucuda 60 gün hatırlanır. Hatalı anahtarda yanıt `{ success: false, hata: "Yetkisiz istek" }`.

## 4. Gerçek veri ve çevrimdışı kayıt
Anahtar ekranı, `api` sağlayıcısı, IndexedDB kuyruğu.
- Son başarılı "veri" yanıtı cihazda saklanır: uygulama hemen onunla açılır, arkadan yenilenir. Ne zaman güncellendiği görünür.
- `atlanan` doluysa kullanıcıya hangi Sheet satırlarının okunamadığı söylenir.
- Harcama önce kuyruğa yazılır, sonra gönderilir. Sıra: önce kuyruk gider, sonra veri yenilenir.
- `success: false` yanıtları (`lib/yanit.js`): "Yetkisiz istek" anahtarı yeniden ister, kuyruk durur. "Geçersiz ..." ve hücre doğrulama hataları kaydı reddeder: toplamlara girmez, düzeltilir veya silinir. Diğer hatalar geçicidir: aynı `rid` ile artan aralıklarla denenir, 5 denemeden sonra hata metniyle gösterilir.
- Bağlantı yokluğu deneme sayılmaz. Yanıtı gelmemiş kayıt 55 günü geçerse sorulmadan gönderilmez (sunucu `rid`'i 60 gün hatırlar).
- Kategori seçimi Sheet'ten gelen listeyle kurulur; `lib/eslesme.js` yalnızca ikon ve etiket verir.

## 5. Gelir düzenleme
Gelir paneli `action: "gelir"` ile gerçek Sheet'e yazar.
- Girilmiş gelir silinebilir: hücre boşalır (0 yazılmaz) ve ay "Gelir girilmedi" durumuna döner.

## 6. Hedefler ve görsel yenileme (02.01.2027'de yayınlandı)
Onaylı taslaklar: `docs/tasarim/Hedefler.html`, `Gorsel.html`, `GorselPaneller.html`. Apps Script v4 yayında (kod repoya konmaz). `💼 Varlıklar` sekmesi yokken yeni eylemler hata verir ve `varliklar` dönmez.

Sheet düzeni canlı Sheet'e işlendi. Bu, "satır, sütun değiştirme" kuralının kullanıcı onaylı istisnasıdır.

Uygulanan yayın sırası:
1. Yedek al ve açıldığını doğrula: canlı Sheet'in o günkü tarihli tam kopyası, yayındaki Apps Script kodu ve sürüm numarası, `main` dalının o anki hali için etiket. Yedek tamamlanmadan sonraki adıma geçilmez.
2. Apps Script'i yedeğin bir kopyasında dene, sonra kullanıcı aynı dağıtıma yeni sürüm olarak yayınlar. Eski ve yeni Sheet düzeninin ikisiyle de çalışmalı.
3. Canlı Sheet'e işle:
   - `💼 Varlıklar` sekmesi: tarih, fon, hisse, nakit ve mevduat, en sağda `HEDEF ALIMI`; toplam, değişim ve tahmini getiri formülleri. Değişim ve getiriye hedef alımı eklenir.
   - `🎯 Hedefler`: öncelik sırasıyla acil fon, araba, tatil, ev. Hedef tutarları sayı olarak durur; biriken, kalan ve tahmini ay formül. Eğitim ve Yatırım Portföyü satırları kalkar.
   - `🛡️ Acil Fonu`: hedef ve mevcut birikim Hedefler'den gelir, ay sayısı hedeften hesaplanır, yılı olmayan aylık tablo kalkar.
   - `📅 Aylık Bütçe`: yalnızca "Ev & Teknoloji" satırının fark ve durum formülü, bütçe girilince de çalışacak biçimde düzelir.
   - Harcama kayıtları, gelirler, bütçeler ve Dashboard değişmez; önce ve sonra toplamları karşılaştırılır.
4. Uygulamayı `main`'e al, v1 formunu ve v2'yi kontrol et.

Geri dönüş: uygulama etiketli hale, Apps Script önceki sürüme, Sheet'te yalnızca değişen üç sekme yedekteki haline döner. Arada girilen harcama kayıtları korunur.

## Sonra
Yeni kategori ekleme (bütçe satırı, formül ve açılır liste birlikte), web bildirimi, İngilizce (`i18n/en.js` ve Ayarlar'da dil seçimi).

Başkalarına açmak ayrı bir iştir: her kullanıcıya ayrı veri alanı ve giriş gerekir. `data/` katmanı bu yüzden ayrı tutulur.
