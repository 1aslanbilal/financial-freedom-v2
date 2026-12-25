// Cihazdaki depo (IndexedDB). "ayar": anahtar ve son veri. "kuyruk": gönderilecek kayıtlar.
// Arayüzün bellekteki eşi araclar/bellek-depo.js içindedir.
const AD = 'harcama-v2';

export function depoOlustur() {
  let acilan = null;

  const ac = () => (acilan ??= new Promise((tamam, red) => {
    const i = indexedDB.open(AD, 1);
    i.onupgradeneeded = () => {
      i.result.createObjectStore('ayar');
      i.result.createObjectStore('kuyruk', { keyPath: 'rid' });
    };
    i.onsuccess = () => {
      i.result.onclose = () => { acilan = null; };
      i.result.onversionchange = () => { i.result.close(); acilan = null; };
      tamam(i.result);
    };
    i.onerror = () => { acilan = null; red(i.error); };
  }));

  /** is(ayar, kuyruk, ver) tek işlemde çalışır; ver(deger) sonucu belirler. */
  async function islem(kip, is, yeniden = true) {
    const db = await ac();
    let t;
    try {
      t = db.transaction(['ayar', 'kuyruk'], kip, { durability: 'strict' });
    } catch (e) {
      // iOS arka planda bağlantıyı kapatabilir: bir kez yeniden aç.
      acilan = null;
      if (yeniden) return islem(kip, is, false);
      throw e;
    }
    return new Promise((tamam, red) => {
      let sonuc;
      t.oncomplete = () => tamam(sonuc);
      t.onerror = t.onabort = () => red(t.error ?? new Error('depo'));
      is(t.objectStore('ayar'), t.objectStore('kuyruk'), (d) => { sonuc = d; });
    });
  }
  const al = (istek, sonra) => { istek.onsuccess = () => sonra(istek.result); };

  return {
    oku: (ad) => islem('readonly', (ayar, _, ver) => al(ayar.get(ad), ver)),
    yaz: (ad, deger) => islem('readwrite', (ayar) => { ayar.put(deger, ad); }),
    sil: (ad) => islem('readwrite', (ayar) => { ayar.delete(ad); }),
    /** Yeni veriyi yazar ve artık onun içinde olan kayıtları kuyruktan düşer. */
    veriYaz: (veri, ridler) => islem('readwrite', (ayar, kuyruk) => {
      ayar.put(veri, 'veri');
      ridler.forEach((r) => kuyruk.delete(r));
    }),
    kuyruk: () => islem('readonly', (_, kuyruk, ver) => al(kuyruk.getAll(), (l) => ver(l.sort((a, b) => a.sira - b.sira)))),
    /** Aynı rid zaten varsa dokunmaz. yerine: düzeltilen eski kaydın rid'i. */
    kuyrugaEkle: (kayit, yerine) => islem('readwrite', (_, kuyruk) => al(kuyruk.get(kayit.rid), (var_) => {
      if (!var_) kuyruk.put(kayit);
      if (yerine) kuyruk.delete(yerine);
    })),
    /** degis(kayit) yeni kaydı, silmek için null, dokunmamak için undefined döndürür. */
    kuyrukDegistir: (rid, degis) => islem('readwrite', (_, kuyruk, ver) => al(kuyruk.get(rid), (eski) => {
      const yeni = eski && degis(eski);
      if (yeni) kuyruk.put(yeni);
      else if (yeni === null) kuyruk.delete(rid);
      ver(yeni);
    })),
    temizle: () => islem('readwrite', (ayar, kuyruk) => { ayar.clear(); kuyruk.clear(); }),
  };
}
