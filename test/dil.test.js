import test from 'node:test';
import assert from 'node:assert/strict';
import tr from '../i18n/tr.js';
import en, { SUNUCU_HATALARI } from '../i18n/en.js';
import { acilHarcamasi, acilHedefi } from '../lib/acil.js';

// Dil, modül yüklenirken okunur; bu dosya kendi sürecinde İngilizce açılır.
Object.defineProperty(globalThis, 'localStorage', { value: { getItem: (k) => (k === 'dil' ? 'en' : null) }, configurable: true });
const i = await import('../i18n/index.js');

test('iki dilde aynı anahtarlar ve aynı alanlar var', () => {
  assert.deepEqual(Object.keys(en).sort(), Object.keys(tr).sort());
  const alanlar = (m) => [...new Set([...m.matchAll(/\{(\w+)\}/g)].map((x) => x[1]))].sort();
  for (const k of Object.keys(tr)) {
    if (typeof tr[k] === 'string' && typeof en[k] === 'string') assert.deepEqual(alanlar(en[k]), alanlar(tr[k]), k);
  }
});

test('İngilizce metinlerde Türkçe kalmadı', () => {
  const ornek = { n: 2, ay: 1, adet: 2, hata: 'x', oran: '5%', yuzde: 5, hedef: '5%', satirlar: '6' };
  for (const [k, m] of Object.entries(en)) {
    const metin = typeof m === 'function' ? m(ornek) : m;
    assert.doesNotMatch(metin, /undefined|NaN/, k);
    if (k !== 'dil.tr') assert.doesNotMatch(metin, /[çğışöüÇĞİŞÖÜ]/, k);
  }
});

test('İngilizce biçimler ve çoğullar', () => {
  assert.deepEqual([i.DIL, i.ONDALIK, i.para(1250.5), i.para(-20), i.isaretli(-1500), i.yazilanTutar('1234.5')], ['en', '.', '₺1,250.50', '-₺20', '−₺1,500', '₺1,234.5']);
  assert.deepEqual([i.yuzde(0.28), i.gunAdi('2020-02-05'), i.aydaAdi(12), i.sureAdi(13), i.sureAdi(26), i.ayKisa(9)], ['28%', '5 February 2020', 'in December', '1 year 1 month', '2 years 2 months', 'Sep']);
  assert.deepEqual([i.kategoriEtiketi('Market & Gıda'), i.kategoriEtiketi('Yeni Tür '), i.odemeEtiketi('Kredi Kartı')], ['Groceries', 'Yeni Tür', 'Credit card']);
  assert.deepEqual([i.t('bekleyen.sayi', { adet: 1 }), i.t('bekleyen.sayi', { adet: 3 })], ['1 entry waiting', '3 entries waiting']);
});

test('Apps Script hataları çevrilir, tanınmayan olduğu gibi kalır', () => {
  assert.deepEqual(['Error: Geçersiz tutar', 'Gelirler sekmesinde 2032 sütunu yok', 'Başka bir şey', null].map(i.sunucuHatasi),
    ['Invalid amount', 'The Sheet doesn’t have the expected layout', 'Başka bir şey', null]);
  assert.ok(SUNUCU_HATALARI.length);
});

test('acil fon İngilizce de tanınır', () => {
  assert.ok(acilHarcamasi('Emergency fund, car repair') && acilHarcamasi('EMERGENCY FUND') && acilHedefi('Emergency fund'));
  assert.ok(!acilHarcamasi('emergency room'));
});
