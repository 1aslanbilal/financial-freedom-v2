# Harcama uygulaması v2

Tek kullanıcılı kişisel harcama uygulaması. iPhone ana ekranına ve Mac Dock'a kurulan bir PWA. Arayüz dili Türkçe, para birimi ₺ (tr-TR biçimi).

## Mimari
- Statik site: HTML, CSS ve ES modülleri. Derleme adımı ve framework yok. GitHub Pages `main` dalından yayınlanır.
- Veri kaynağı Google Sheets. Uygulama ona yalnızca Apps Script web uygulaması üzerinden erişir.
- v1 formu (`financial-freedom` reposu) canlıda kalır ve aynı Apps Script'i kullanır. Değişiklikler v1'i bozmamalı.

## Kesin kurallar
1. Bu repo herkese açık. Gerçek harcama verisi, `API_KEY` veya Sheet kimliği ASLA commit edilmez. Örnekler uydurma olmalı.
2. Geliştirme ve testlerde canlı Sheet'e yazma. Varsayılan `mock` modudur; gerçek yazma testi Sheet'in kopyasında yapılır.
3. Apps Script değişikliklerini kullanıcı elle yayınlar: Dağıt > Dağıtımları yönet > kalem > Yeni sürüm. "Yeni dağıtım" adresi değiştirir ve v1'i bozar.
4. `main`'e almadan önce kullanıcının onayını al. Dal aç, ekran görüntüsü göster.
5. Sheet'te satır, sütun veya sekme adı değiştirme.

## Sheet yapısı
- `📝 Harcama Kayıt`: veri 6. satırdan başlar. A boş, B tarih, C açıklama, D kategori, E tutar, F ödeme, G not.
- D ve F sütunlarında katı açılır liste var. Listede olmayan bir değer yazılırsa Apps Script hata verir.
- Taksit notu: `Taksit k/n · #KOD`. Eski kayıtlarda `(1/9) Taksit` gibi biçimler de var.
- `📅 Aylık Bütçe`: bütçeler B12:C19 ve B23:C31. C7 (seçili ayın geliri) formüldür, yazma. Satırları adla bul, sabit adres kullanma.
- Ad farkları: `Ulaşım (Akbil/Benzin)` = `Ulaşım`, `Diğer Zorunlu` = `Diğer`, `Abonelikler (...)` = `Abonelikler`. Adlardaki sondaki boşlukları kırp.
- `💵 Gelirler`: aylık gelirin tek kaynağı. C4:H4 yıllar, B5:B16 aylar, kesişim gelir. Yılı ve ayı başlıktan bul. Boş hücre "gelir girilmedi" demektir, 0 ₺ diye gösterme.
- `📊 Dashboard`: tamamı formül, seçili yılı gösterir. Hiçbir hücresine yazma.
- Bütün yılların kayıtları `📝 Harcama Kayıt` içinde kalır; taşınmaz, silinmez. Yıl tarihten süzülür. Yıl seçici kayıtlarda bulunan yılları listeler.
- `Aylık Bütçe` I2 kullanıcının Sheet'teki görünüm seçimidir (metin, `AA.YYYY`). Uygulama onu okumaz ve değiştirmez, toplamları kayıtlardan kendisi hesaplar.
- Bütçeler yıla göre ayrılmaz; tek liste bütün yıllar için geçerlidir.
- Apps Script, kayıt sekmesini adında "Harcama" geçen ilk sekme olarak bulur. Bu kelimeyi taşıyan başka sekme açma.

## Kayıt isteği (canlı Apps Script bunu bekler)
`{ key, rid, tarih, aciklama, kategori, tutar, odeme, not, taksit }`
- `tarih` metin, `GG.AA.YYYY`. Başka biçimde taksit ayları yanlış hesaplanır. Uygulama içinde tarih `YYYY-AA-GG` tutulabilir, çevrim yalnızca `api` sağlayıcısında yapılır.
- `tutar` toplam tutardır, sayı. Taksiti sunucu böler: kuruşlar aşağı yuvarlanır, fark son taksite eklenir, ay sonu taşarsa o ayın son günü kullanılır. Ekrandaki önizleme ve `mock` aynı hesabı yapar.
- `taksit` yalnızca Kredi Kartı'nda 2–36 arası geçerlidir.
- `rid` her kayıt için benzersizdir ve yeniden denemede değişmez.
- Yanıt `{ success, mesaj, adet, tekrar }` veya `{ success: false, hata }`. HTTP kodu hatada da 200 olur, `success` alanına bak.

## Dil
Uygulama Türkçe ve İngilizce. Dil Ayarlar'dan seçilir, cihazda saklanır; seçilmemişse Türkçedir. Yeni dil ekranlara dokunmadan eklenebilmeli.
- Ekranda görünen bütün metinler `i18n/tr.js` ve `i18n/en.js` içinde aynı anahtarla durur. Ekran koduna doğrudan metin yazma.
- Sheet'e her dilde aynı veri gider: kategori ve ödeme yöntemi Sheet'teki Türkçe adıyla, tutar sayı olarak, tarih `GG.AA.YYYY` olarak. Çevrilen yalnızca ekrandaki etikettir.
- Kategorilerin kod içinde sabit bir kimliği vardır (örnek: `market`). Kimlik, Sheet adı ve etiket tek dosyada eşlenir. Eşlemede olmayan kategori Sheet'teki adıyla gösterilir.
- Taksit notu `Taksit k/n · #KOD` biçimi çevrilmez.
- Tarih ve tutar gösterimi `Intl` ile, seçili dile göre. Para birimi ₺ kalır.
- Kullanıcının yazdığı metinler (açıklama, hedef adı) ve örnek veri çevrilmez. Apps Script'in hata metinleri `en.js` içinde eşlenir.

## Güvenlik
- Okuma uç noktası finansal veri döndürür: `API_KEY` tanımlı değilse de istek reddedilmeli (varsayılan kapalı).
- Anahtarı adres satırında taşıma. İstekler `POST`, gövde `text/plain` içinde JSON (CORS ön isteği oluşmaz).
- iOS'ta ana ekran uygulamasının depolaması Safari'den ayrıdır ve `start_url` adresteki `#key` kısmını taşımaz. İlk açılışta uygulama içinde "Anahtarını yapıştır" ekranı olmalı; anahtar cihazda saklanır.
- Sheet'ten gelen metni `textContent` ile bas, `innerHTML` kullanma.

## Tasarım
Onaylı taslaklar `docs/tasarim/` içinde (örnek verili). `.dc.html` dosyaları tasarım kaynağıdır, uygulama kodu değildir. Ayrıntılar `docs/TASARIM.md`.

## Test
- Taksit bölme, tarih (ay sonu, yıl geçişi) ve toplam hesapları için `node --test`.
- Ekranları 390x844 ve 1280x800 boyutlarında, açık ve koyu modda kontrol et.
