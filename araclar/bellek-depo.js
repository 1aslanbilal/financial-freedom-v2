/** data/depo.js ile aynı arayüz, bellekte. Yalnızca node --test için: Node'da IndexedDB yok. */
export function bellekDepo() {
  const ayar = new Map(), kuyruk = new Map();
  const kopya = (d) => (d === undefined ? undefined : structuredClone(d));
  return {
    oku: async (ad) => kopya(ayar.get(ad)),
    yaz: async (ad, deger) => { ayar.set(ad, kopya(deger)); },
    sil: async (ad) => { ayar.delete(ad); },
    veriYaz: async (veri, ridler) => { ayar.set('veri', kopya(veri)); ridler.forEach((r) => kuyruk.delete(r)); },
    kuyruk: async () => [...kuyruk.values()].map(kopya).sort((a, b) => a.sira - b.sira),
    kuyrugaEkle: async (kayit, yerine) => {
      if (!kuyruk.has(kayit.rid)) kuyruk.set(kayit.rid, kopya(kayit));
      if (yerine) kuyruk.delete(yerine);
    },
    kuyrukDegistir: async (rid, degis) => {
      const eski = kopya(kuyruk.get(rid));
      const yeni = eski && degis(eski);
      if (yeni) kuyruk.set(rid, kopya(yeni));
      else if (yeni === null) kuyruk.delete(rid);
      return yeni;
    },
    temizle: async () => { ayar.clear(); kuyruk.clear(); },
  };
}
