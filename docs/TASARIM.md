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
- **Ekle** (açılış): tutar, Market / Yemek / Ulaşım / Giyim / Tümü kısayolları, açıklama, ödeme yöntemi (varsayılan Banka Kartı). Kredi Kartı seçilince taksit: Peşin, 2, 3, 4, 5, 6, 9, 12. Girilen tutar toplamdır; önizleme aylık tutarı ve son taksit farkını gösterir. Açıklama yazılırken (klavye açık) ekrandaki rakam tuşları, kısayollar ve alt gezinme gizlenir; tutar, açıklama, ödeme ve Kaydet klavyenin üstünde tam görünür. Klavye kapanınca hepsi geri gelir.
- **Bu ay**: toplam ve bütçe farkı, Gelir ve Yıllık özet düğmeleri, biriken harcama grafiği (bütçe aşımı turuncu, ileri tarihli ödemeler noktalı), birikim / hedef, son hareketler, ayı büyüten üç harcama.
- **Gelir**: alttan panel. "Sadece bu ay" veya "Bundan sonra hep" (seçili ay ve o yılın sonraki ayları; önceki aylar değişmez). Hangi ayların değişeceği ve üzerine yazılacak farklı gelirler panelde yazar. Tutar panelin kendi tuş takımıyla girilir.
- **Yıllık özet**: her ay tek sütun, altta harcama üstte birikim. Harcama geliri aşarsa sütun gelire kadar mavi, aşan bölüm turuncu. Yıl toplamına yalnızca başlamış ve geliri girilmiş aylar girer. Aya dokununca gelir, harcama, birikim ve oran. Çizgi grafik istenmiyor.
- **Yıl seçici** (Yıllık özet ve Kategoriler): taslaklarda yok. Sağ üstte "2026 ⌄" düğmesi, alttan panel açar; Kategoriler'de ay düğmesinin solunda. Tek yıl varsa gizli.
- **Geliri girilmemiş ay**: birikim ve oran yerine "Gelir girilmedi" ve Gelir düğmesi. Eksi birikim gösterme.
- **Kategoriler**: aşanlar üstte. Dokununca 12 aylık grafik ve kayıtlar yerinde açılır.
- **Birikim** (alt menüde "Yaklaşan"ın yerini alır; taslak `docs/tasarim/Birikim.html` ve `Birikim.png`). Üç bölüm:
  1. Birikim kartı: solda seçili yılın birikimi, sağda hedefi, arada yüzde rozetli yeşil çubuk, altında "Hedefine … kaldı". Hesap Yıllık özetle aynıdır: yalnızca başlamış ve geliri girilmiş aylar. Hedef = o ayların geliri × birikim hedefi oranı. Hedef geçilirse çubuk dolu kalır, rozet gerçek yüzdeyi (%105), alt satır "Hedefini … geçtin" yazar. Harcama geliri aşarsa çubuk boş, "Aşan …" turuncu. Hiç gelir yoksa "Gelir girilmedi" ve Gelir düğmesi. En alt satır bütün yılların toplamı ("2026'dan beri toplam …"), yalnızca birden çok yıl varsa. Yıl seçici yalnızca başlamış yılları listeler.
  2. Yaklaşan ödemeler: yıl seçiminden bağımsız, bugünden sonraki tarihli bütün kayıtlar, ay ay toplam ve seçili ayın ödemeleri. Taksitlerde "taksit 3/9", tek ödemelerde yalnızca tarih. Ödeme yoksa tek satır: "Yaklaşan ödemen yok".
  3. Hedeflerin: ad, biriken / hedef, çubuk. Salt okunur. Hedef yoksa bölüm gizli.
- **Ayarlar**: Otomatik / Açık / Koyu görünüm, aylık gelir, son güncelleme ve Yenile, okunamayan Sheet satırları, "Bu cihazdan çıkış".
- **Anahtar ekranı** (taslaklarda yok): anahtar yoksa veya geçersizse açılır, alt menü gizlenir. "Örnek veriyle bak" kalıcı değildir.
- **Bekleyen kayıtlar** (taslaklarda yok): Ekle'de üstte satır, dokununca panel. Reddedilen ve gönderilemeyen kayıt Bu ay'da da uyarı olarak çıkar. Listelerde "Bekliyor" işareti.

## Logo
Kaynak `icons/logo.svg` (v1'deki logo). PNG'ler ondan üretilir.
