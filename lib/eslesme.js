// Kategori ve ödeme yöntemlerinin tek eşleme yeri:
//   id      kod içindeki sabit kimlik
//   sheet   Sheet'e yazılan ad (her dilde aynı)
//   diger   Sheet'in başka sekmelerindeki yazılışlar
//   etiket  ekrandaki adın i18n anahtarı
const K = (id, sheet, diger = []) => ({ id, sheet, diger, etiket: `kategori.${id}` });

export const KATEGORILER = [
  K('market', 'Market & Gıda'),
  K('yemek', 'Yemek & Kafe'),
  K('ulasim', 'Ulaşım', ['Ulaşım (Akbil/Benzin)']),
  K('saglik', 'Sağlık & İlaç'),
  K('abonelik', 'Abonelikler'), // bütçe sekmesinde parantezli eki var
  K('giyim', 'Giyim & Aksesuar'),
  K('fatura', 'Elektrik, Su, Doğalgaz'),
  K('hobi', 'Hobi & Spor'),
  K('aile', 'Aile'),
  K('bakim', 'Kişisel Bakım'),
  K('ev', 'Ev & Teknoloji'),
  K('internet', 'İnternet & Telefon'),
  K('sigorta', 'Sigorta & Vergi'),
  K('seyahat', 'Seyahat'),
  K('eglence', 'Eğlence & Etkinlik'),
  K('kartborcu', 'Kredi Kart Borcu'),
  K('diger', 'Diğer', ['Diğer Zorunlu']),
];

export const KISAYOLLAR = ['market', 'yemek', 'ulasim', 'saglik'];

export const ODEMELER = [
  { id: 'banka', sheet: 'Banka Kartı', etiket: 'odeme.banka' },
  { id: 'kredi', sheet: 'Kredi Kartı', etiket: 'odeme.kredi' },
  { id: 'havale', sheet: 'Havale', etiket: 'odeme.havale' },
  { id: 'nakit', sheet: 'Nakit', etiket: 'odeme.nakit' },
];

export const kategori = (id) => KATEGORILER.find((k) => k.id === id);
export const odeme = (id) => ODEMELER.find((o) => o.id === id);

/** Sheet'teki addan kategori. Eşlemede yoksa undefined. */
export function kategoriBul(sheetAdi) {
  const ad = String(sheetAdi).trim();
  return KATEGORILER.find((k) => k.sheet === ad || k.diger.includes(ad))
    ?? (ad.startsWith('Abonelikler (') ? kategori('abonelik') : undefined);
}

export const odemeBul = (sheetAdi) => ODEMELER.find((o) => o.sheet === String(sheetAdi).trim());
