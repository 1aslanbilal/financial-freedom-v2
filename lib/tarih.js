// Uygulama içinde tarih hep YYYY-AA-GG metnidir. Saat dilimi kaymasın diye
// Date yalnızca bugünü okumak ve ay uzunluğunu bulmak için kullanılır.
const iki = (n) => String(n).padStart(2, '0');

export const tarihYaz = (yil, ay, gun) => `${String(yil).padStart(4, '0')}-${iki(ay)}-${iki(gun)}`;

export function tarihOku(iso) {
  const [yil, ay, gun] = iso.split('-').map(Number);
  return { yil, ay, gun };
}

/** Ay 1–12. */
export const gunSayisi = (yil, ay) => new Date(Date.UTC(yil, ay, 0)).getUTCDate();

export function bugun() {
  const d = new Date();
  return tarihYaz(d.getFullYear(), d.getMonth() + 1, d.getDate());
}

export function dun(iso) {
  const { yil, ay, gun } = tarihOku(iso);
  if (gun > 1) return tarihYaz(yil, ay, gun - 1);
  const o = ayKaydir(yil, ay, -1);
  return tarihYaz(o.yil, o.ay, gunSayisi(o.yil, o.ay));
}

export function ayKaydir(yil, ay, fark) {
  const n = yil * 12 + (ay - 1) + fark;
  return { yil: Math.floor(n / 12), ay: (n % 12) + 1 };
}

/** Ay sonu taşarsa o ayın son günü kullanılır (31 Ocak + 1 ay = 28 Şubat). */
export function ayEkle(iso, fark) {
  const { yil, ay, gun } = tarihOku(iso);
  const h = ayKaydir(yil, ay, fark);
  return tarihYaz(h.yil, h.ay, Math.min(gun, gunSayisi(h.yil, h.ay)));
}
