import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { bellekDepo } from '../araclar/bellek-depo.js';
import { DENEME_ANAHTARI, sahteSunucu } from '../araclar/sahte-sunucu.js';
import { servisAdresi } from '../data/adres.js';
import { apiOlustur, ARALIKLAR, RID_OMRU } from '../data/api.js';
import { anahtarOku } from '../lib/anahtar.js';
import { hataMetni, yanitTuru } from '../lib/yanit.js';

const kayit = (rid, ek = {}) => ({ rid, tarih: '2026-12-25', aciklama: 'Ekmek', kategori: 'Market & Gıda', tutar: 50, odeme: 'Banka Kartı', not: '', taksit: 1, ...ek });
const GECICI = 'Kilit zaman aşımı: başka bir işlem sürüyor';

/** Aynı cihaz (depo) ve sunucuyla yeni bir uygulama açılışı. */
function ac(o) {
  const api = apiOlustur({ depo: o.depo, adres: 'http://sahte.test', istek: o.sunucu.istek, simdi: () => o.saat, kilit: o.kilit,
    cevrimici: () => o.cevrimici !== false, zamanla: (is, ms) => { o.zaman = { is, ms }; return o.zaman; }, zamaniBirak: () => { o.zaman = null; } });
  return api;
}
async function kur(secenek) {
  const o = { depo: bellekDepo(), sunucu: sahteSunucu(secenek), saat: 1_000_000, zaman: null };
  o.api = ac(o);
  assert.deepEqual(await o.api.anahtarGir(DENEME_ANAHTARI), { success: true });
  return o;
}
const harcamalar = (o) => o.sunucu.istekler.filter((i) => !i.action);
const bekleyen = (o, api = o.api) => api.durum().bekleyen;
const toplam = async (api, yil = 2026) => (await api.yilVerisi(yil)).kayitlar.reduce((t, k) => t + k.tutar, 0);

test('çevrimdışı kayıt cihazda bekler, toplama girer, bağlantı gelince gider', async () => {
  const o = await kur();
  o.sunucu.kopuk = true;
  assert.deepEqual(await o.api.kaydet(kayit('a1')), { success: true });
  await o.api.uyan();
  assert.equal(o.sunucu.kayitlar.length, 0);
  assert.deepEqual(bekleyen(o).map((b) => [b.hal, b.yolda]), [['bekliyor', false]]);
  assert.equal(await toplam(o.api), 50);
  assert.equal((await o.api.yilVerisi(2026)).kayitlar[0].bekliyor, true);

  o.sunucu.kopuk = false;
  await o.api.uyan();
  assert.deepEqual(o.sunucu.kayitlar, [['2026-12-25', 'Ekmek', 'Market & Gıda', 50, 'Banka Kartı', '']]);
  assert.equal(harcamalar(o)[0].tarih, '25.12.2026');
  assert.equal(bekleyen(o).length, 0);
  // Veri yenilenmeden de toplamdan kaybolmaz, yenilenince iki kez sayılmaz.
  assert.equal(await toplam(o.api), 50);
  assert.equal((await o.api.yilVerisi(2026)).kayitlar[0].bekliyor, false);
  await o.api.yenile();
  assert.equal(await toplam(o.api), 50);
  assert.equal((await o.depo.kuyruk()).length, 0);
});

test('bağlantı yokluğu başarısız deneme sayılmaz, aralık uzar', async () => {
  const o = await kur();
  o.sunucu.kopuk = true;
  await o.api.kaydet(kayit('a1'));
  const araliklar = [];
  for (let i = 0; i < 8; i++) { await o.api.uyan(); araliklar.push(o.zaman.ms); }
  assert.ok(araliklar.every((ms, i) => !i || ms >= araliklar[i - 1]));
  assert.equal(bekleyen(o)[0].hal, 'bekliyor');
});

test('yanıtı kaybolan kayıt aynı rid ile yeniden gider, Sheet’e bir kez yazılır', async () => {
  const o = await kur();
  o.sunucu.yanitKaybolur = 1;
  await o.api.kaydet(kayit('a1'));
  await o.api.uyan();
  assert.deepEqual(harcamalar(o).map((i) => i.rid), ['a1', 'a1']);
  assert.equal(o.sunucu.kayitlar.length, 1);
  assert.equal(bekleyen(o).length, 0); // tekrar: true başarıdır
  await o.api.yenile();
  assert.equal(await toplam(o.api), 50);
});

test('iki kayıt aynı anda: ikisi de birer kez, sırayla yazılır', async () => {
  const o = await kur();
  await Promise.all([o.api.kaydet(kayit('a1')), o.api.kaydet(kayit('a2', { tutar: 20 })), o.api.uyan(), o.api.uyan()]);
  await o.api.uyan();
  assert.deepEqual(harcamalar(o).map((i) => i.rid).sort(), ['a1', 'a2']);
  assert.equal(o.sunucu.kayitlar.length, 2);
  assert.equal(await toplam(o.api), 70);
});

test('iki pencere aynı kuyruğu iki kez göndermez', async () => {
  const o = await kur();
  let son = Promise.resolve();
  o.kilit = (is) => { const bu = son.then(is); son = bu.catch(() => {}); return bu; };
  o.sunucu.kopuk = true;
  await o.api.kaydet(kayit('a1'));
  await o.api.uyan();
  o.sunucu.kopuk = false;
  const [a, b] = [ac(o), ac(o)];
  await Promise.all([a.basla(), b.basla()]);
  await Promise.all([a.uyan(), b.uyan()]);
  assert.equal(harcamalar(o).length, 1);
});

test('aynı rid iki kez kaydedilirse kuyrukta tek kalır', async () => {
  const o = await kur();
  o.sunucu.kopuk = true;
  await Promise.all([o.api.kaydet(kayit('a1')), o.api.kaydet(kayit('a1'))]);
  assert.equal(bekleyen(o).length, 1);
});

test('uygulama kapanıp açılınca kuyruk ve son veri durur, sonra gider', async () => {
  const o = await kur({ veri: { kayitlar: [['2026-12-01', 'Kira', 'Ev & Teknoloji', 100, 'Havale', '']] } });
  o.sunucu.kopuk = true;
  await o.api.kaydet(kayit('a1'));
  await o.api.uyan();

  const yeni = ac(o);
  assert.equal(await yeni.basla(), true);
  assert.equal(await toplam(yeni), 150);
  assert.equal(bekleyen(o, yeni).length, 1);
  await yeni.uyan();
  o.sunucu.kopuk = false;
  const sonraki = ac(o);
  await sonraki.basla();
  await sonraki.uyan();
  assert.equal(o.sunucu.kayitlar.length, 2);
  assert.equal(harcamalar(o)[0].rid, 'a1');
  assert.equal(bekleyen(o, sonraki).length, 0);
});

test('geçersiz anahtar: kuyruk ve veri korunur, yeni anahtarla gider', async () => {
  const o = await kur();
  o.sunucu.anahtar = 'yeni-anahtar';
  await o.api.kaydet(kayit('a1'));
  await o.api.uyan();
  let d = o.api.durum();
  assert.deepEqual([d.anahtar, d.gecersiz, d.bekleyen.length, d.bekleyen[0].hal], [false, true, 1, 'bekliyor']);
  assert.equal(await o.depo.oku('anahtar'), undefined);
  assert.ok(await o.depo.oku('veri'));
  assert.equal(await ac(o).basla(), false);

  assert.deepEqual(await o.api.anahtarGir('yanlis'), { success: false, neden: 'yanlis' });
  assert.equal(o.api.durum().anahtar, false);
  await o.api.anahtarGir('yeni-anahtar');
  await o.api.uyan();
  d = o.api.durum();
  assert.deepEqual([d.anahtar, d.gecersiz, d.bekleyen.length, o.sunucu.kayitlar.length], [true, false, 0, 1]);
});

test('sunucu reddi: kayıt silinmez, toplama girmez, düzeltilip gönderilir', async () => {
  const o = await kur();
  await o.api.kaydet(kayit('a1', { kategori: 'Listede Yok' }));
  await o.api.uyan();
  await o.api.uyan();
  assert.equal(harcamalar(o).length, 1); // kendiliğinden yeniden denenmez
  const [b] = bekleyen(o);
  assert.deepEqual([b.hal, b.duzeltilir, b.silinir], ['red', true, true]);
  assert.match(b.hata, /data validation/);
  assert.equal(await toplam(o.api), 0);

  const eski = await o.api.duzelt('a1');
  assert.equal(eski.kategori, 'Listede Yok');
  await o.api.kaydet({ ...eski, rid: 'a2', kategori: 'Evcil Hayvan' }, { yerine: 'a1' });
  await o.api.uyan();
  assert.deepEqual(o.sunucu.kayitlar.map((k) => k[2]), ['Evcil Hayvan']);
  assert.equal(bekleyen(o).length, 0);
});

test('reddedilen kayıt aynen yeniden gönderilebilir veya silinebilir', async () => {
  const o = await kur();
  await o.api.kaydet(kayit('a1', { kategori: 'Yeni Kategori' }));
  await o.api.kaydet(kayit('a2', { kategori: 'Listede Yok' }));
  await o.api.uyan();
  o.sunucu.kategoriler.push('Yeni Kategori');
  await o.api.yenidenGonder('a1');
  assert.deepEqual(harcamalar(o).map((i) => i.rid), ['a1', 'a2', 'a1']);
  await o.api.kayitSil('a2');
  assert.equal(bekleyen(o).length, 0);
  assert.equal(o.sunucu.kayitlar.length, 1);
});

test('geçici hatalar geçince kayıt kendiliğinden aynı rid ile yazılır', async () => {
  const o = await kur();
  o.sunucu.hatalar = [GECICI, null]; // null: Google'ın HTML hata sayfası
  await o.api.kaydet(kayit('a1'));
  await new Promise((r) => setTimeout(r));
  while (o.zaman) { o.saat += o.zaman.ms; await o.zaman.is(); }
  assert.deepEqual(harcamalar(o).map((i) => i.rid), ['a1', 'a1', 'a1']);
  assert.equal(o.sunucu.kayitlar.length, 1);
  assert.equal(bekleyen(o).length, 0);
});

test('5 başarısız denemeden sonra zamanlayıcı durur, hata metni görünür', async () => {
  const o = await kur();
  o.sunucu.hatalar = Array(6).fill(GECICI);
  await o.api.kaydet(kayit('a1'));
  await new Promise((r) => setTimeout(r));
  const araliklar = [];
  while (o.zaman) {
    araliklar.push(o.zaman.ms);
    assert.equal(bekleyen(o)[0].hal, 'bekliyor');
    o.saat += o.zaman.ms - 1;
    await o.zaman.is(); // erken uyanan zamanlayıcı göndermez
    o.saat += 1;
    await o.zaman.is();
  }
  assert.deepEqual(araliklar, ARALIKLAR.slice(0, 4));
  assert.deepEqual(harcamalar(o).map((i) => i.rid), Array(5).fill('a1'));
  const [b] = bekleyen(o);
  assert.deepEqual([b.hal, b.hata, b.silinir, b.duzeltilir, b.belirsiz], ['sorun', GECICI, true, false, true]);
  assert.equal(await toplam(o.api), 50); // toplamda kalır

  // Öne gelince bir kez daha denenir, elle göndermek sayacı sıfırlar.
  await o.api.uyan();
  assert.equal(harcamalar(o).length, 6);
  await o.api.yenidenGonder('a1');
  assert.equal(o.sunucu.kayitlar.length, 1);
  assert.equal(bekleyen(o).length, 0);
});

test('geçici hata alan kayıt sonrakini durdurmaz', async () => {
  const o = await kur();
  o.sunucu.kopuk = true;
  await o.api.kaydet(kayit('a1'));
  await o.api.kaydet(kayit('a2'));
  await o.api.uyan();
  o.sunucu.kopuk = false;
  o.sunucu.hatalar = [GECICI];
  await o.api.uyan();
  assert.deepEqual(bekleyen(o).map((b) => b.rid), ['a1']);
  assert.equal(o.sunucu.kayitlar.length, 1);
});

test('yanıt türleri', () => {
  const tur = (hata) => yanitTuru({ success: false, hata });
  assert.equal(yanitTuru({ success: true, tekrar: true }), 'tamam');
  assert.equal(tur('Yetkisiz istek'), 'yetkisiz');
  for (const h of ['Geçersiz tutar', 'Error: Geçersiz taksit', 'Exception: The data you entered in cell D9 violates the data validation rules set on this cell.',
    'D9 hücresine girdiğiniz veriler bu hücrede ayarlanan veri doğrulama kurallarını ihlal ediyor.']) assert.equal(tur(h), 'red', h);
  for (const h of [GECICI, 'Service Spreadsheets timed out', 'Exception: Service error: Spreadsheets', 'Lock timeout: another process was holding the lock for too long.', '']) assert.equal(tur(h), 'gecici', h);
  assert.equal(yanitTuru({}), 'gecici');
  assert.equal(yanitTuru(null), 'gecici');
  assert.equal(hataMetni({ hata: 'x gizli y' }, 'gizli'), 'x … y');
});

test('taksitli bekleyen kayıt aylara bölünmüş görünür, sunucuya toplam gider', async () => {
  const o = await kur();
  o.sunucu.kopuk = true;
  await o.api.kaydet(kayit('a1', { tarih: '2026-12-31', tutar: 100, odeme: 'Kredi Kartı', taksit: 3 }));
  const oku = async (api) => [...(await api.yilVerisi(2026)).kayitlar, ...(await api.yilVerisi(2027)).kayitlar].map((k) => [k.tarih, k.tutar, k.not.split(' · ')[0], k.bekliyor]);
  assert.deepEqual(await oku(o.api), [['2026-12-31', 33.33, 'Taksit 1/3', true], ['2027-01-31', 33.33, 'Taksit 2/3', true], ['2027-02-28', 33.34, 'Taksit 3/3', true]]);
  assert.deepEqual((await o.api.yilVerisi(2026)).yillar, [2026, 2027]);
  assert.equal(bekleyen(o).length, 1);

  o.sunucu.kopuk = false;
  await o.api.uyan();
  assert.deepEqual([harcamalar(o)[0].tutar, harcamalar(o)[0].taksit], [100, 3]);
  await o.api.yenile();
  assert.deepEqual((await oku(o.api)).map((k) => k.slice(0, 2)), [['2026-12-31', 33.33], ['2027-01-31', 33.33], ['2027-02-28', 33.34]]);
});

test('bağlantı yokken istek yapılmaz, denenmemiş kayıt düzeltilebilir', async () => {
  const o = await kur();
  o.cevrimici = false;
  await o.api.kaydet(kayit('a1'));
  await o.api.yenile();
  assert.equal(harcamalar(o).length, 0);
  assert.deepEqual(bekleyen(o).map((b) => [b.hal, b.yolda, b.duzeltilir, b.belirsiz]), [['bekliyor', false, true, false]]);
  assert.equal(o.api.durum().yenilemeHatasi, true);
  o.cevrimici = true;
  await o.api.uyan();
  assert.equal(o.sunucu.kayitlar.length, 1);
  assert.equal(o.api.durum().yenilemeHatasi, false); // veri de yenilendi
});

test('gönderilmemiş kayıt düzeltilirken gönderilmez', async () => {
  const o = await kur();
  o.sunucu.kopuk = true;
  const depodaki = { rid: 'a1', sira: 1, kayit: kayit('a1'), durum: 'bekliyor', ilkDeneme: null, deneme: 0, sonraki: 0, hata: null };
  await o.depo.kuyrugaEkle(depodaki);
  assert.ok(await o.api.duzelt('a1'));
  o.sunucu.kopuk = false;
  await o.api.uyan();
  assert.equal(harcamalar(o).length, 0);
  // Gönderilmiş olabilecek kayıt düzeltilemez ve silinemez.
  await o.depo.kuyrugaEkle({ ...depodaki, rid: 'a2', ilkDeneme: o.saat });
  assert.equal(await o.api.duzelt('a2'), null);
  await o.api.kayitSil('a2');
  assert.equal((await o.depo.kuyruk()).length, 2);
});

test('55 günden eski, yanıtı gelmemiş kayıt sorulmadan gönderilmez', async () => {
  const o = await kur();
  o.sunucu.kopuk = true;
  await o.api.kaydet(kayit('a1'));
  await o.api.uyan();
  o.sunucu.kopuk = false;
  o.saat += RID_OMRU + 1;
  await o.api.uyan();
  assert.equal(bekleyen(o)[0].hal, 'eski');
  assert.equal(harcamalar(o).length, 0);
  await o.api.yenidenGonder('a1');
  assert.equal(o.sunucu.kayitlar.length, 1);
});

test('gelir: yazılır, silinir, bağlantı yokken kuyruğa girmez', async () => {
  const o = await kur({ veri: { gelirler: { 2026: [10, ...Array(11).fill(null)] } } });
  const gelirler = async () => (await o.api.yilVerisi(2026)).gelirler;
  assert.equal((await o.api.gelirKaydet({ yil: 2026, ay: 11, tutar: 500, sonrakiler: true })).adet, 2);
  assert.deepEqual((await gelirler()).slice(9), [null, 500, 500]);
  await o.api.gelirKaydet({ yil: 2026, ay: 11, tutar: null, sonrakiler: false });
  assert.equal(o.sunucu.istekler.at(-1).tutar, null);
  assert.deepEqual([o.sunucu.gelirler[2026][10], (await gelirler())[10], (await gelirler())[11]], [null, null, 500]);
  o.sunucu.kopuk = true;
  assert.deepEqual(await o.api.gelirKaydet({ yil: 2026, ay: 1, tutar: 99, sonrakiler: false }), { success: false, neden: 'baglanti' });
  assert.equal((await gelirler())[0], 10);
  assert.equal((await o.depo.kuyruk()).length, 0);
});

test('bütçe, birikim ve hedef: Sheet’e gider, cihazdaki veri de değişir, bağlantı yokken yazılmaz', async () => {
  const o = await kur({ veri: { butceler: [{ kategori: 'Ulaşım (Akbil/Benzin)', tutar: 100 }], varliklar: [['2026-11-01', 10, 20, null]] } });
  const v = () => o.api.yilVerisi(2026);
  assert.deepEqual([(await v()).duzenlenir, (await v()).varliklar], [true, [{ tarih: '2026-11-01', fon: 10, hisse: 20, nakit: 0, alim: 0 }]]);
  await o.api.butceKaydet({ kategori: 'Ulaşım (Akbil/Benzin)', tutar: 250 });
  assert.deepEqual([o.sunucu.butceler[0].tutar, (await v()).butceler[0].tutar], [250, 250]);
  assert.match((await o.api.butceKaydet({ kategori: 'Olmayan', tutar: 1 })).hata, /bulunamadı/);
  for (const fon of [30, 40]) await o.api.varlikKaydet({ tarih: '2026-12-01', fon, hisse: 20, nakit: 5 });
  assert.equal(o.sunucu.istekler.at(-1).tarih, '01.12.2026');
  assert.deepEqual((await v()).varliklar.map((x) => x.fon), [10, 40]);
  await o.api.hedefKaydet({ hedefler: [{ ad: 'Ev', hedef: 900 }], hedefOrani: 0.4 });
  assert.deepEqual([o.sunucu.hedefOrani, (await v()).hedefOrani, (await v()).hedefler[0].ad], [0.4, 0.4, 'Ev']);
  const onceki = await v();
  await o.api.yenile();
  assert.deepEqual(await v(), onceki); // cihazdaki değişiklik sunucudakiyle aynı
  o.sunucu.kopuk = true;
  assert.deepEqual(await o.api.butceKaydet({ kategori: 'Ulaşım (Akbil/Benzin)', tutar: 1 }), { success: false, neden: 'baglanti' });
  assert.equal((await v()).butceler[0].tutar, 250);
});

test('hedef alımı: yanıtı kaybolup yinelense de bir kez düşer, sonraki güncelleme alımı silmez', async () => {
  const o = await kur({ veri: { hedefler: [{ ad: 'Araba', hedef: 100 }, { ad: 'Ev', hedef: 900 }], varliklar: [['2026-12-01', 150, 0, 0]] } });
  const alim = { ad: 'Araba', tarih: '2026-12-20', fon: 50, hisse: 0, nakit: 0, alim: 100 };
  o.sunucu.yanitKaybolur = 1;
  assert.equal((await o.api.alimKaydet(alim)).success, false);
  assert.equal((await o.api.alimKaydet(alim)).success, true);
  assert.deepEqual([o.sunucu.varliklar.at(-1), o.sunucu.hedefler.map((h) => h.ad)], [['2026-12-20', 50, 0, 0, 100], ['Ev']]);
  await o.api.varlikKaydet({ tarih: '2026-12-20', fon: 55, hisse: 0, nakit: 0 });
  const v = await o.api.yilVerisi(2026);
  assert.deepEqual([v.varliklar.at(-1).fon, v.varliklar.at(-1).alim, v.hedefler.length, v.kayitlar.length], [55, 100, 1, 0]);
  await o.api.yenile();
  assert.deepEqual((await o.api.yilVerisi(2026)).varliklar, v.varliklar);
});

test('eski Apps Script sürümü: düzenleme kapalı, kalanı çalışır', async () => {
  const o = await kur({ veri: { varliklar: null, hedefler: [{ ad: 'Ev', hedef: 100, biriken: 40 }] } });
  const v = await o.api.yilVerisi(2026);
  assert.deepEqual([v.duzenlenir, v.varliklar, v.hedefler.length], [false, [], 1]);
});

test('çıkış anahtarı, veriyi ve kuyruğu siler; yoldaki yanıt geri yazmaz', async () => {
  const o = await kur({ veri: { atlanan: [14, 27] } });
  assert.deepEqual(o.api.durum().atlanan, [14, 27]);
  const yenileme = o.api.yenile();
  await o.api.cikis();
  await yenileme;
  assert.deepEqual([await o.depo.oku('anahtar'), await o.depo.oku('veri'), o.api.durum().anahtar], [undefined, undefined, false]);
});

test('anahtar okuma', () => {
  assert.equal(anahtarOku('  abc123 '), 'abc123');
  assert.equal(anahtarOku('https://ornek.github.io/form/#key=abc%2B1'), 'abc+1');
  assert.equal(anahtarOku('https://ornek.github.io/form/'), null);
  assert.equal(anahtarOku('iki kelime'), null);
  assert.equal(anahtarOku('https://ornek.github.io/#key='), null);
  assert.equal(anahtarOku(''), null);
});

test('gerçek adres yalnızca yayındaki sitede, CSP ona izin verir', () => {
  assert.match(servisAdresi(new URL('https://ornek.github.io/financial-freedom-v2/')), /^https:\/\/script\.google\.com\//);
  for (const a of ['http://localhost:8000/', 'http://127.0.0.1:8000/#buay', 'http://192.168.1.5:8000/']) assert.equal(new URL(servisAdresi(new URL(a))).origin, new URL(a).origin);
  const csp = /connect-src ([^;"]+)/.exec(readFileSync(new URL('../index.html', import.meta.url), 'utf8'))[1].split(' ');
  assert.deepEqual(csp, ["'self'", 'https://script.google.com', 'https://script.googleusercontent.com']);
});
