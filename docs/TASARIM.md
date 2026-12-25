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
- **Ekle** (açılış): ekranda rakam tuşu yok, tutar telefonun kendi sayı klavyesiyle yazılır (taslaktaki tuş takımı kullanılmıyor). Tutar, kısayollar, form ve Kaydet tek grup olarak dikeyde ortalanır. Klavye açıkken tutar ve Kaydet görünür kalır, alt gezinme gizlenir. İçerik: tutar, Market / Yemek / Ulaşım / Giyim / Tümü kısayolları, açıklama, ödeme yöntemi (varsayılan Banka Kartı). Kredi Kartı seçilince taksit: Peşin, 2, 3, 4, 5, 6, 9, 12. Girilen tutar toplamdır; önizleme aylık tutarı ve son taksit farkını gösterir.
- **Bu ay**: toplam ve bütçe farkı, Gelir ve Yıllık özet düğmeleri, biriken harcama grafiği (bütçe aşımı turuncu, ileri tarihli ödemeler noktalı), birikim / hedef, son hareketler, ayı büyüten üç harcama.
- **Gelir**: alttan panel. "Sadece bu ay" veya "Bundan sonra hep" (yıl sonuna kadar).
- **Yıllık özet**: her ay tek sütun, altta harcama üstte birikim. Aya dokununca gelir, harcama, birikim ve oran. Çizgi grafik istenmiyor.
- **Yıl seçici** (Yıllık özet ve Kategoriler): taslaklarda yok. Başlığın yanında, tek yıl varsa gizli. Kodlamadan önce ekran görüntüsüyle onay al.
- **Geliri girilmemiş ay**: birikim ve oran yerine "Gelir girilmedi" ve Gelir düğmesi. Eksi birikim gösterme.
- **Kategoriler**: aşanlar üstte. Dokununca 12 aylık grafik ve kayıtlar yerinde açılır.
- **Yaklaşan**: ay ay ödenecek toplam, seçili ayın taksitleri.
- **Ayarlar**: Otomatik / Açık / Koyu görünüm, aylık gelir.

## Logo
Kaynak `icons/logo.svg` (v1'deki logo). PNG'ler ondan üretilir.
