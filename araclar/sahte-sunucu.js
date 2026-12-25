// docs/GOREVLER.md'deki sözleşmeye uyan sahte Apps Script. Bütün veriler uydurmadır.
// Testler doğrudan kullanır. Yerelde denemek için: node araclar/sahte-sunucu.js
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { taksitBol, taksitNotu } from '../lib/taksit.js';

export const DENEME_ANAHTARI = 'deneme-anahtari';
const ODEMELER = ['Banka Kartı', 'Kredi Kartı', 'Havale', 'Nakit'];

export function sahteSunucu({ anahtar = DENEME_ANAHTARI, veri = {} } = {}) {
  const s = {
    anahtar,
    kayitlar: [], atlanan: [], kategoriler: ['Market & Gıda', 'Yemek & Kafe', 'Ev & Teknoloji', 'Evcil Hayvan'],
    gelirler: {}, butceler: [], hedefOrani: 0.5, hedefler: [],
    ...veri,
    istekler: [], // gelen gövdeler, anahtarsız
    kopuk: false, // istek hiç ulaşmaz
    yanitKaybolur: 0, // istek işlenir, yanıt yolda kaybolur (kaç kez)
    hatalar: [], // sıradaki harcama kayıtlarına verilecek geçici hatalar; null: HTML hata sayfası
  };
  const islenen = new Map();

  function harcama({ rid, tarih, aciklama = '', kategori, tutar, odeme, not = '', taksit }) {
    if (!rid) return { success: false, hata: 'Geçersiz rid' };
    if (islenen.has(rid)) return { success: true, mesaj: 'Zaten kayıtlı', adet: islenen.get(rid), tekrar: true };
    const t = /^(\d\d)\.(\d\d)\.(\d{4})$/.exec(tarih);
    if (!t) return { success: false, hata: 'Geçersiz tarih' };
    if (typeof tutar !== 'number' || !(tutar > 0)) return { success: false, hata: 'Geçersiz tutar' };
    if (taksit !== undefined && !(odeme === 'Kredi Kartı' && Number.isInteger(taksit) && taksit >= 2 && taksit <= 36)) return { success: false, hata: 'Geçersiz taksit' };
    if (!s.kategoriler.includes(kategori) || !ODEMELER.includes(odeme)) {
      return { success: false, hata: 'Exception: The data you entered in cell D6 violates the data validation rules set on this cell.' };
    }
    const adet = taksit ?? 1;
    for (const p of taksitBol(tutar, adet, `${t[3]}-${t[2]}-${t[1]}`)) {
      s.kayitlar.push([p.tarih, aciklama, kategori, p.tutar, odeme, adet > 1 ? taksitNotu(p.no, adet, 'KOD1') : not]);
    }
    islenen.set(rid, adet);
    return { success: true, mesaj: 'Kaydedildi', adet, tekrar: false };
  }

  function gelir({ yil, ay, tutar, sonrakiler }) {
    if (tutar !== null && !(typeof tutar === 'number' && tutar > 0)) return { success: false, hata: 'Geçersiz tutar' };
    const g = s.gelirler[yil] ??= Array(12).fill(null);
    const son = sonrakiler ? 12 : ay;
    for (let a = ay; a <= son; a++) g[a - 1] = tutar;
    return { success: true, adet: son - ay + 1 };
  }

  /** Yanıt metni. null: HTML hata sayfası. */
  s.isle = (metin) => {
    const { key, ...g } = JSON.parse(metin);
    s.istekler.push(g);
    if (key !== s.anahtar) return { success: false, hata: 'Yetkisiz istek' };
    if (g.action === 'veri') {
      const { kayitlar, atlanan, kategoriler, gelirler, butceler, hedefOrani, hedefler } = s;
      return { success: true, kayitlar, atlanan, kategoriler, gelirler, butceler, hedefOrani, hedefler };
    }
    if (g.action === 'gelir') return gelir(g);
    if (s.hatalar.length) {
      const hata = s.hatalar.shift();
      return hata === null ? null : { success: false, hata };
    }
    return harcama(g);
  };

  /** fetch yerine geçer. */
  s.istek = async (_, { body }) => {
    if (s.kopuk) throw new TypeError('Failed to fetch');
    const y = s.isle(body);
    if (s.yanitKaybolur > 0) { s.yanitKaybolur--; throw new TypeError('Failed to fetch'); }
    return { text: async () => (y === null ? '<!DOCTYPE html><title>Hata</title>' : JSON.stringify(y)) };
  };
  return s;
}

const TURLER = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json' };

/** Siteyi ve "sahte" yolunda servisi birlikte sunar. */
export function siteSunucusu(s) {
  const kok = new URL('../', import.meta.url);
  return createServer(async (istek, yanit) => {
    const yol = new URL(istek.url, 'http://x').pathname;
    if (istek.method === 'POST' && yol === '/sahte') {
      let metin = '';
      for await (const p of istek) metin += p;
      try {
        const y = await s.istek(null, { body: metin });
        yanit.setHeader('Content-Type', 'application/json');
        yanit.end(await y.text());
      } catch { yanit.destroy(); }
      return;
    }
    try {
      const dosya = new URL(`.${yol === '/' ? '/index.html' : yol}`, kok);
      if (!dosya.href.startsWith(kok.href)) throw new Error('dışarıda');
      yanit.setHeader('Content-Type', TURLER[extname(fileURLToPath(dosya))] ?? 'application/octet-stream');
      yanit.end(await readFile(dosya));
    } catch { yanit.writeHead(404).end(); }
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  siteSunucusu(sahteSunucu()).listen(8000, '127.0.0.1', () => console.log(`http://localhost:8000  anahtar: ${DENEME_ANAHTARI}`));
}
