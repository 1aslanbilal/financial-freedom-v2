# Tasarım kuralları

Yazı tipi Onest, rakamlar `tabular-nums`. Dokunma alanı en az 44 px. Üst ve altta `env(safe-area-inset-*)`, yükseklik `100dvh`; ekranda boş bant kalmaz.

## Renk: her rengin tek anlamı var
| Anlam | Açık | Koyu |
|---|---|---|
| Zemin | `#F3F4F6` | `#101217` |
| Kart | `#FFFFFF` | `#1C1F27` |
| Metin, düğme, seçili | `#15181F` | `#F2F3F6` |
| İkincil metin | `#565C69` | `#A8AEBC` |
| Çizgi | `#E3E5EA` | `#30343F` |
| Harcama (mavi) | `#2F4BE0` | `#94A5FF` |
| Birikim (yeşil) | `#12875A` | `#38B881` |
| Uyarı (turuncu) | `#B23C08` | `#FF9A6B` |

## Ekranlar
- **Ekle** (açılış): kategori simgesi ve tutar, renkli Market / Yemek / Ulaşım / Giyim / Tümü kısayolları, açıklama, simgeli ödeme yöntemi (varsayılan Banka Kartı). Kredi Kartı seçilince taksit: Peşin, 2, 3, 4, 5, 6, 9, 12. Girilen tutar toplamdır; önizleme aylık tutarı ve son taksit farkını gösterir. Açıklama yazılırken (klavye açık) ekrandaki rakam tuşları, kısayollar ve alt gezinme gizlenir; tutar, açıklama, ödeme ve Kaydet klavyenin üstünde tam görünür. Klavye kapanınca hepsi geri gelir.
- **Bu ay**: toplam ve bütçe farkı, Gelir ve Yıllık özet düğmeleri, biriken harcama grafiği (bütçe aşımı turuncu, ileri tarihli ödemeler noktalı), birikim / hedef, son hareketler, ayı büyüten üç harcama.
- **Gelir**: alttan panel. "Sadece bu ay" veya "Bundan sonra hep" (seçili ay ve o yılın sonraki ayları; önceki aylar değişmez). Hangi ayların değişeceği ve üzerine yazılacak farklı gelirler panelde yazar. Tutar panelin kendi tuş takımıyla girilir.
- **Yıllık özet**: her ay tek sütun, altta harcama üstte birikim. Harcama geliri aşarsa sütun gelire kadar mavi, aşan bölüm turuncu. Yıl toplamına yalnızca başlamış ve geliri girilmiş aylar girer. Aya dokununca gelir, harcama, birikim ve oran. Çizgi grafik istenmiyor.
- **Yıl seçici** (Yıllık özet ve Kategoriler): taslaklarda yok. Sağ üstte "2026 ⌄" düğmesi, alttan panel açar; Kategoriler'de ay düğmesinin solunda. Tek yıl varsa gizli.
- **Geliri girilmemiş ay**: birikim ve oran yerine "Gelir girilmedi" ve Gelir düğmesi. Eksi birikim gösterme.
- **Kategoriler** (`docs/tasarim/Gorsel.html`, `GorselPaneller.html`): üstte Kategori / Ödeme geçişi.
  - Kategori: ayın toplamı ve pay çubuğu, her kategori bir halka (bütçenin dolan bölümü; aşan turuncu ve üstte). Dokununca panelde 12 aylık grafik, kayıtlar ve Bütçe düğmesi.
  - Ödeme: seçili ayın ödeme yöntemi payları ve son altı ay. Simgelerin altında tutar tam liraya yuvarlanır.
- **Bütçeler** (`#butceler`; Kategoriler ve Ayarlar'dan açılır): son girilen gelirin bütçe, birikim ve boşta kalan payı. Bütçesi olmayan kategoride "Ekle". Panelde önceki altı tam ayın harcaması, bütçe çizgisi ve "Ortalama" düğmesi.
- **Birikim** (`docs/tasarim/Hedefler.html` ve `Gorsel.html`):
  1. Toplam birikim: fon, hisse, nakit. Artı düğmesi "Birikimini güncelle" panelini açar; aynı günün kaydının üzerine yazar. Yeni ayın ilk güncellemesinde "Aralık kapandı" paneli çıkar.
     - Son güncellemeden beri biten ay varsa "Ocaktan kalan" kartı çıkar (`lib/kalan.js`): gelir − gider, "acil fon" harcamaları hariç. "Birikime ekle" güncelleme panelini nakde eklenmiş tutarla açar; kaydedilmeden hiçbir şey değişmez, kaydedilince kart kalkar. Eksiyse önce nakitten düşer. Atlanan aylar toplanır, geliri eksik ay varsa önce o istenir. "Aldım" kaydı ayı kapatmış sayılmaz.
  2. Hedefler: toplam, öncelik sırasıyla dağıtılır; çizim alttan dolar. Tarih = kalan ÷ (son gelir × birikim oranı). Sağ üstteki düğme sırayı, tutarları ve oranı düzenler; en çok 6 hedef. Hedefe dokununca ayrıntısı ve "Aldım" düğmesi açılır (acil fonda yok): ödenen tutar seçilen varlıktan, yetmezse diğerlerinden düşer, hedef listeden kalkar, harcama kaydı oluşmaz. Dolu bir hedef eksiliyorsa uyarır. Hedef dışındaki her çekim normal harcama olarak girilir.
  - Açıklamasında "acil fon" geçen harcama birikimden de düşer (`lib/acil.js`). Sheet'e ayrıca yazılmaz: son birikim kaydından sonraki, günü gelmiş kayıtlar ekranda düşülür (önce nakit, sonra fon, hisse) ve yalnızca acil fon hedefini eksiltir. Yeni birikim kaydı girilince hesap oradan başlar. Birikim kaydıyla aynı günün harcaması o kayda dahil sayılır. Ekle, yazarken açıklamanın altında bunu söyler.
  3. Özgürlük: gereken tutar son 12 tam ayın giderinin 25 katı; yıl, enflasyon üstü %5 getiriyle ve hedef alışverişleri hariç. Altında gereken birikim, ulaşılan pay, yıllık gider, birikimin yettiği ay, yaklaşan ödemeler ve ödenince kalan. "Ya şöyle olsaydı?" hiçbir şey kaydetmez; gider azalınca fark birikime eklenir.
  4. Yaklaşan ödemeler: bugünden sonraki tarihli bütün kayıtlar, ay ay toplam. Ayın ödemeleri kapalı başlar, aya dokununca açılır.
  - Getiri = birikimdeki değişim + alınan hedefler − (dönemin geliri − gideri). Dönem, önceki kaydın ayından son kaydın ayına kadar olan tam aylardır. Gelir eksikse getiri gösterilmez.
  - Apps Script `varliklar` göndermiyorsa (eski sürüm) düzenleme düğmeleri gizlenir.
- **Ayarlar**: Otomatik / Açık / Koyu görünüm, Türkçe / English dil seçimi (sayfa yeniden açılır), aylık gelir, Bütçeler, son güncelleme ve Yenile, okunamayan Sheet satırları, "Bu cihazdan çıkış".
- **Anahtar ekranı** (`docs/tasarim/Gorsel.html`): üstte dağ yolu çizimi, açıklama soru işaretiyle açılır. Anahtar yoksa veya geçersizse açılır, alt menü gizlenir. "Örnek veriyle bak" kalıcı değildir.
- **Bekleyen kayıtlar** (taslaklarda yok): Ekle'de üstte satır, dokununca panel. Reddedilen ve gönderilemeyen kayıt Bu ay'da da uyarı olarak çıkar. Listelerde "Bekliyor" işareti.

## Görsel dil
Her kategori ve ödeme yönteminin sabit bir renk tonu vardır (`ekran/ortak.js`, `TONLAR`); açıklık koyu görünümde kendiliğinden değişir. Bu tonlar yalnızca simge, pay çubuğu ve ödeme grafiğinde kullanılır, yukarıdaki anlam renklerinin yerine geçmez. Çizimler `ekran/cizim.js` içinde, bu proje için yazıldı; dış görsel veya kütüphane yok. "Bu ay" ekranı eski düzeninde kalır.

## Logo
Kaynak `icons/logo.svg` (v1'deki logo). PNG'ler ondan üretilir.
