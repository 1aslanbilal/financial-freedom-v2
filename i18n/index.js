import * as tr from './tr.js';
import * as en from './en.js';
import { kategoriBul, odemeBul } from '../lib/eslesme.js';
import { bugun, dun, tarihOku } from '../lib/tarih.js';

const DILLER = { tr, en };
const DIL_ANAHTARI = 'dil';
export const DIL_LISTESI = Object.keys(DILLER);

function kayitliDil() {
  try { return localStorage.getItem(DIL_ANAHTARI); } catch { return null; }
}
/** Seçilmemişse Türkçe. Biçimler açılışta bir kez kurulur, bu yüzden dil değişince sayfa yeniden açılır. */
export const DIL = Object.hasOwn(DILLER, kayitliDil() ?? '') ? kayitliDil() : 'tr';
const { default: metinler, YEREL, KISA_AY_YERELI, SUNUCU_HATALARI } = DILLER[DIL];

export function dilSec(dil) {
  if (dil === DIL) return;
  try { localStorage.setItem(DIL_ANAHTARI, dil); } catch { return; }
  location.reload();
}

/** Apps Script hataları Türkçe gelir. Tanınmayan hata olduğu gibi kalır. */
export function sunucuHatasi(hata) {
  const sade = String(hata ?? '').replace(/^(error|exception|hata):\s*/iu, '');
  return SUNUCU_HATALARI.find(([kalip]) => kalip.test(sade))?.[1] ?? hata;
}

export function t(anahtar, alanlar = {}) {
  const m = metinler[anahtar];
  if (m === undefined) return anahtar;
  if (typeof m === 'function') return m(alanlar);
  return m.replace(/\{(\w+)\}/g, (_, ad) => alanlar[ad]);
}

const tamSayi = new Intl.NumberFormat(YEREL, { maximumFractionDigits: 0 });
const kesirli = new Intl.NumberFormat(YEREL, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const tarihBicimi = (secenek, yerel = YEREL) => {
  const b = new Intl.DateTimeFormat(yerel, { ...secenek, timeZone: 'UTC' });
  return (yil, ay, gun) => b.format(new Date(Date.UTC(yil, ay - 1, gun)));
};
const ayBicimi = tarihBicimi({ month: 'long' });
const ayKisaBicimi = tarihBicimi({ month: 'short' }, KISA_AY_YERELI);
const ayYilBicimi = tarihBicimi({ month: 'long', year: 'numeric' });
const kisaAyYilBicimi = tarihBicimi({ month: 'short', year: 'numeric' });
const gunAyBicimi = tarihBicimi({ day: 'numeric', month: 'long' });
const gunAyYilBicimi = tarihBicimi({ day: 'numeric', month: 'long', year: 'numeric' });

export const ONDALIK = kesirli.formatToParts(1.5).find((p) => p.type === 'decimal').value;
export const sayi = (n) => tamSayi.format(n);
export const sayiKisa = (n) => new Intl.NumberFormat(YEREL, { maximumFractionDigits: 1 }).format(n);
/** "Temmuz ve Eylül" */
export const liste = (ogeler) => new Intl.ListFormat(YEREL, { type: 'conjunction' }).format(ogeler);
export const yuzde = (oran, kesir = 0) => new Intl.NumberFormat(YEREL, { style: 'percent', maximumFractionDigits: kesir }).format(oran);
/** Para birimi yazmadan tutar. */
export const tutarYalin = (n) => (Math.round(n * 100) % 100 ? kesirli : tamSayi).format(n);
/** Kuruş yalnızca varsa gösterilir. */
export const para = (n) => t('para', { n: tutarYalin(n) });

/** Artış ve azalış: "+48.000 ₺" */
export const isaretli = (n) => `${n < 0 ? '−' : '+'}${para(Math.abs(n))}`;

/** Tuş takımı metni: "12.5" → "12,5" */
export function yazilanTutar(metin) {
  const [tam, kesir] = metin.split('.');
  return t('para', { n: sayi(Number(tam) || 0) + (kesir === undefined ? '' : ONDALIK + kesir) });
}

const saatBicimi = new Intl.DateTimeFormat(YEREL, { hour: '2-digit', minute: '2-digit' });
const kisaGunBicimi = new Intl.DateTimeFormat(YEREL, { day: 'numeric', month: 'short' });
/** Bugünse saat, değilse gün: "14:32", "24 Ara" */
export function anAdi(ms) {
  const d = new Date(ms);
  return d.toDateString() === new Date().toDateString() ? saatBicimi.format(d) : kisaGunBicimi.format(d);
}

const buYil = () => tarihOku(bugun()).yil;
export const ayYalin = (ay) => ayBicimi(2000, ay, 1);
export const ayKisa = (ay) => ayKisaBicimi(2000, ay, 1);
export const kisaAyYil = (yil, ay) => kisaAyYilBicimi(yil, ay, 1);
/** "Aralıkta" */
export const aydaAdi = (ay) => t('ay.bulunma', { ay });
/** Birikime eklenmemiş ayların başlığı: "Ocaktan kalan", "Ocak–Mart, eksik" */
export const kalanAdi = ({ ilk, son, tutar }) => {
  const tur = tutar < 0 ? 'eksik' : 'artan';
  return ilk.yil === son.yil && ilk.ay === son.ay ? t(`kalan.${tur}`, { ay: ilk.ay })
    : t(`kalan.${tur}Cok`, { ilk: ayAdi(ilk.yil, ilk.ay), son: ayAdi(son.yil, son.ay) });
};
/** "2 yıl 7 ay" */
export const sureAdi = (ay) => [[Math.floor(ay / 12), 'sure.yil'], [ay % 12, 'sure.ay']]
  .filter(([n]) => n).map(([n, anahtar]) => t(anahtar, { n })).join(' ');
/** Bu yılın ayı yalın, başka yılın ayı yılıyla. */
export const ayAdi = (yil, ay) => (yil === buYil() ? ayBicimi : ayYilBicimi)(yil, ay, 1);
export function gunAdi(iso) {
  const { yil, ay, gun } = tarihOku(iso);
  return (yil === buYil() ? gunAyBicimi : gunAyYilBicimi)(yil, ay, gun);
}
/** Yılı ekranda zaten yazan yerler için: "6 Ocak" */
export function gunYalin(iso) {
  const { yil, ay, gun } = tarihOku(iso);
  return gunAyBicimi(yil, ay, gun);
}
export function yakinGun(iso) {
  const b = bugun();
  return iso === b ? t('gun.bugun') : iso === dun(b) ? t('gun.dun') : gunAdi(iso);
}

/** Eşlemede olmayan kategori Sheet'teki adıyla görünür. */
export const kategoriEtiketi = (sheetAdi) => {
  const k = kategoriBul(sheetAdi);
  return k ? t(k.etiket) : String(sheetAdi).trim();
};
export const odemeEtiketi = (sheetAdi) => {
  const o = odemeBul(sheetAdi);
  return o ? t(o.etiket) : String(sheetAdi).trim();
};
/** Simgelerin altındaki kısa adlar. */
export const kategoriKisa = (sheetAdi) => {
  const k = kategoriBul(sheetAdi);
  return k ? t(`kisayol.${k.id}`) : String(sheetAdi).trim();
};
export const odemeKisa = (sheetAdi) => {
  const o = odemeBul(sheetAdi);
  return o ? t(`odemeKisa.${o.id}`) : String(sheetAdi).trim();
};
