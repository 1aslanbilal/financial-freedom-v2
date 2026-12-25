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
- `📅 Aylık Bütçe`: bütçeler B12:C19 ve B23:C31. C7 seçili ayın geliri, I2 seçili ay. Satırları adla bul, sabit adres kullanma.
- Ad farkları: `Ulaşım (Akbil/Benzin)` = `Ulaşım`, `Diğer Zorunlu` = `Diğer`, `Abonelikler (...)` = `Abonelikler`. Adlardaki sondaki boşlukları kırp.
- `📊 Dashboard`: B18:B29 ay adı, C18:C29 elle girilen aylık gelir, D:F formül. Formül hücrelerine yazma.
- Ocak 2027'de 2026 kayıtları arşiv sekmelerine taşınacak. Geçmiş yıl verisi yoksa ekran bunu açıkça söylemeli.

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
