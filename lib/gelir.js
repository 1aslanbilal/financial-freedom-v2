/** Gelir tuş takımı: yalnızca tam sayı, en çok 8 rakam. */
export function gelirTusla(metin, tus) {
  if (tus === 'sil') return metin.slice(0, -1);
  if (metin.includes('.')) return metin;
  return (metin + tus).replace(/^0+/, '').slice(0, 8);
}

/**
 * Kaydedince değişecek aylar. Seçili aydan öncekiler hiç değişmez.
 * farkli: sonraki aylardan, girilen tutardan başka bir geliri olanlar.
 */
export function gelirDegisimi({ gelirler, ay, sonrakiler, tutar }) {
  const son = sonrakiler ? 12 : ay;
  const farkli = [];
  for (let a = ay + 1; a <= son; a++) {
    const g = gelirler[a - 1];
    if (g !== null && g !== undefined && g !== tutar) farkli.push(a);
  }
  return { ilk: ay, son, farkli };
}
