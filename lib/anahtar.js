/** Yapıştırılan metinden anahtar: yalnızca anahtar ya da içinde "#key=" geçen tam adres. Olmazsa null. */
export function anahtarOku(metin) {
  const m = String(metin ?? '').trim();
  const yer = m.indexOf('#key=');
  let a = m;
  if (yer >= 0) {
    a = m.slice(yer + 5).split(/[&\s]/)[0];
    try { a = decodeURIComponent(a); } catch { /* yüzde işareti anahtarın kendisinde */ }
  } else if (/\s|:\/\//.test(m)) return null;
  return a || null;
}
