import test from 'node:test';
import assert from 'node:assert/strict';
import { mockOlustur } from '../data/mock.js';
import { t } from '../i18n/index.js';
import { birikimOzeti, hedefSatirlari } from '../lib/birikim.js';
import { yaklasanlar } from '../lib/yaklasan.js';
import { yilOzeti } from '../lib/yil.js';

const BUGUN = '2026-12-25';
/** Her ay aynı gelir ve harcama; null gelir girilmemiş demektir. */
const yilVer = (yil, gelir, harcama) => ({
  yil,
  gelirler: Array(12).fill(gelir),
  kayitlar: Array.from({ length: 12 }, (_, i) => ({ tarih: `${yil}-${String(i + 1).padStart(2, '0')}-05`, tutar: harcama })),
});
const ozet = (...yillar) => birikimOzeti({ yillar, yil: 2026, hedefOrani: 0.5, bugun: BUGUN });

test('hedefe kaldı', () => {
  const o = ozet(yilVer(2026, 100, 60));
  assert.deepEqual([o.durum, o.birikim, o.hedef, o.fark, o.yuzde, o.ilerleme], ['kaldi', 480, 600, 120, 80, 0.8]);
  assert.equal(ozet(yilVer(2026, 100000, 50001)).yuzde, 99);
});

test('hedef geçildi: çubuk dolu, yüzde gerçek', () => {
  const o = ozet(yilVer(2026, 100, 40));
  assert.deepEqual([o.durum, o.fark, o.yuzde, o.ilerleme], ['gecti', 120, 120, 1]);
  assert.deepEqual([ozet(yilVer(2026, 100, 50)).durum, ozet(yilVer(2026, 100, 50)).fark], ['gecti', 0]);
});

test('harcama geliri aştı: çubuk boş, yüzde yok', () => {
  const o = ozet(yilVer(2026, 100, 110));
  assert.deepEqual([o.durum, o.birikim, o.yuzde, o.ilerleme], ['asti', -120, null, 0]);
});

test('hiç gelir yok: eksi birikim yok, başka yılların toplamı durur', () => {
  assert.deepEqual(ozet(yilVer(2026, null, 40)), { durum: 'gelirYok', toplam: null });
  assert.deepEqual(ozet(yilVer(2026, null, 40), yilVer(2025, 100, 40), yilVer(2024, 100, 40)),
    { durum: 'gelirYok', toplam: { ilkYil: 2024, tutar: 1440 } });
});

test('tek yıl varsa toplam satırı yok, gelecek ve gelirsiz yıl sayılmaz', () => {
  assert.equal(ozet(yilVer(2026, 100, 40)).toplam, null);
  assert.equal(ozet(yilVer(2026, 100, 40), yilVer(2027, 100, 40), yilVer(2025, null, 40)).toplam, null);
  assert.deepEqual(ozet(yilVer(2026, 100, 40), yilVer(2025, 100, 150)).toplam, { ilkYil: 2025, tutar: 120 });
});

test('yalnızca başlamış aylar hedefe girer', () => {
  const o = birikimOzeti({ yillar: [yilVer(2026, 100, 40)], yil: 2026, hedefOrani: 0.5, bugun: '2026-03-10' });
  assert.deepEqual([o.birikim, o.hedef], [180, 150]);
});

test('yaklaşan ödeme yok', () => {
  assert.deepEqual(yaklasanlar(yilVer(2026, 100, 40).kayitlar, BUGUN), { toplam: 0, aylar: [] });
  assert.equal(t('yaklasan.yok'), 'Yaklaşan ödemen yok');
});

test('hedef listesi boş, eksik ve dolu', () => {
  assert.deepEqual(hedefSatirlari([]), []);
  assert.deepEqual(hedefSatirlari(undefined), []);
  assert.deepEqual(hedefSatirlari([{ ad: ' ', hedef: 5, biriken: 1 }, { ad: 'Fon ', hedef: 100, biriken: 150 }, { ad: 'Kurs', hedef: null, biriken: null }]),
    [{ ad: 'Fon', hedef: 100, biriken: 150, pay: 1 }, { ad: 'Kurs', hedef: 0, biriken: 0, pay: null }]);
});

test('örnek veri: 2026 hedefi geçti, 2025 geçmedi, hesap Yıllık özetle aynı', async () => {
  const m = mockOlustur();
  const yillar = await Promise.all([2025, 2026, 2027].map((y) => m.yilVerisi(y)));
  const o = (yil) => birikimOzeti({ yillar, yil, hedefOrani: yillar[0].hedefOrani, bugun: BUGUN });
  assert.deepEqual([o(2026).durum, o(2026).yuzde, o(2026).fark], ['gecti', 105, 31400]);
  assert.deepEqual([o(2025).durum, o(2025).birikim, o(2025).yuzde], ['kaldi', 437700, 86]);
  assert.deepEqual(o(2026).toplam, { ilkYil: 2025, tutar: 1069100 });
  assert.equal(o(2026).birikim, yilOzeti({ ...yillar[1], bugun: BUGUN }).birikim);
  assert.equal(t('birikim.toplam', { yil: 2025, tutar: 'x' }), '2025’ten beri toplam x');
  assert.equal(t('birikim.toplam', { yil: 2026, tutar: 'x' }), '2026’dan beri toplam x');
});
