# Görevler

Her görev ayrı bir dalda yapılır, onaydan sonra `main`'e alınır.

## 1. İskelet ve iki ekran (mock veriyle)
- PWA iskeleti: `index.html`, `manifest.webmanifest`, service worker, ikon, alt gezinme.
- Tema: Otomatik / Açık / Koyu.
- `data/` katmanı: `mock` ve `api` sağlayıcıları aynı arayüzü kullanır.
- **Ekle** ve **Bu ay** ekranları.
- Bitti sayılması için: testler geçer, 390x844 açık/koyu ekran görüntüleri taslakla uyumlu, canlı Sheet'e hiç istek gitmez.

## 2. Diğer ekranlar
Yıllık özet, Kategoriler, Yaklaşan, Ayarlar (mock veriyle).

## 3. Apps Script okuma uç noktası
`action: "veri"`: kayıtlar, bütçeler, gelirler. Eylem gelmezse bugünkü kayıt davranışı aynen sürer. Mevcut kodu kullanıcıdan iste.

## 4. Gerçek veri ve çevrimdışı kayıt
Anahtar ekranı, API bağlantısı, IndexedDB kuyruğu. Tekrar kontrolü bugün 6 saatlik önbellekte; işlenen `rid` değerlerini kalıcı sakla ki geç giden kayıt iki kez yazılmasın.

## 5. Gelir düzenleme
Dashboard'daki ayın gelir hücresi; o ay seçiliyse Aylık Bütçe C7 de güncellenir.

## Sonra
Yeni kategori ekleme (bütçe satırı, formül ve açılır liste birlikte), web bildirimi.
