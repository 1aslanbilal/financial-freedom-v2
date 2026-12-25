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

## 3. Apps Script okuma uç noktası
`action: "veri"`, `yil` parametresiyle: o yılın kayıtları, gelirleri, bütçeler ve kayıt bulunan yılların listesi. Kayıtlar `📝 Harcama Kayıt`tan, gelirler `💵 Gelirler`den okunur. Eylem gelmezse bugünkü kayıt davranışı aynen sürer. Mevcut kodu kullanıcıdan iste.

Yanıt şunları da döndürür:
- Kategori listesi: `📝 Harcama Kayıt` D sütunundaki açılır liste.
- Birikim hedefi oranı: `📅 Aylık Bütçe` C8.

## 4. Gerçek veri ve çevrimdışı kayıt
Anahtar ekranı, API bağlantısı, IndexedDB kuyruğu. Tekrar kontrolü bugün 6 saatlik önbellekte; işlenen `rid` değerlerini kalıcı sakla ki geç giden kayıt iki kez yazılmasın.

- Kategori seçimi Sheet'ten gelen listeyle kurulur; `lib/eslesme.js` yalnızca ikon ve etiket verir.
- `lib/ozet.js` içindeki `HEDEF_ORANI` sabiti yerine Sheet'teki oran kullanılır.

## 5. Gelir düzenleme
`💵 Gelirler` sekmesinde ilgili yıl ve ayın hücresine yazar. Dashboard ve Aylık Bütçe kendiliğinden güncellenir.

- Girilmiş gelir silinebilir: hücre boşalır (0 yazılmaz) ve ay "Gelir girilmedi" durumuna döner.

## Sonra
Yeni kategori ekleme (bütçe satırı, formül ve açılır liste birlikte), web bildirimi, İngilizce (`i18n/en.js` ve Ayarlar'da dil seçimi).

Başkalarına açmak ayrı bir iştir: her kullanıcıya ayrı veri alanı ve giriş gerekir. `data/` katmanı bu yüzden ayrı tutulur.
