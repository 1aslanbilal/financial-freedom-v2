// Tuş takımının metni. Ondalık ayırıcı içeride her dilde noktadır.
const EN_COK_RAKAM = 8;

export function tusla(metin, tus) {
  if (tus === 'sil') return metin.slice(0, -1);
  if (tus === '.') return metin.includes('.') ? metin : (metin || '0') + '.';
  const [, kesir] = metin.split('.');
  if (kesir !== undefined && kesir.length >= 2) return metin;
  if (metin.replace('.', '').length >= EN_COK_RAKAM) return metin;
  return metin === '0' ? tus : metin + tus;
}
