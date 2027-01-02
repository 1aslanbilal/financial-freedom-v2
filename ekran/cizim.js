// Uygulamanın çizimleri. Renkler css değişkenlerinden gelir, koyu görünümde kendiliğinden değişir.
import { acilHedefi } from '../lib/acil.js';
import { svg } from './ortak.js';

const cizgi = { fill: 'none', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' };
const yol = (d, fill) => svg('path', { d, fill });

/** Anahtar ekranının üstü: birikimden eve ve zirveye giden yol. */
export function manzara() {
  const para = svg('text', { y: 7, 'text-anchor': 'middle', 'font-size': 19, 'font-weight': 700, fill: '#3B2A00' });
  para.textContent = '₺';
  return svg('svg', { class: 'manzara', viewBox: '0 -100 390 430', preserveAspectRatio: 'xMidYMax slice', 'aria-hidden': 'true' },
    svg('rect', { x: -300, y: -600, width: 990, height: 930, fill: 'var(--g1)' }),
    svg('circle', { cx: 292, cy: 88, r: 34, fill: 'var(--gunes)' }),
    yol('M0 215L92 118l58 62 74-104 166 150v104H0z', 'var(--g2)'),
    yol('M224 76l-27 38 17-5 13 10 16-12 15 2z', 'var(--kar)'),
    svg('path', { ...cizgi, d: 'M224 76V44', stroke: 'var(--ink)', 'stroke-width': 3 }),
    yol('M225 44l26 9-26 10z', 'var(--gf)'),
    yol('M0 232c80-42 150-26 220-4s120 12 170-12v114H0z', 'var(--g3)'),
    yol('M0 282c90-40 210-18 390-34v82H0z', 'var(--g4)'),
    svg('path', { ...cizgi, d: 'M58 330c40-38 128-26 150-54s-44-36-18-62 52-38 34-132', stroke: 'var(--ink)', 'stroke-width': 5, 'stroke-dasharray': '1 13' }),
    svg('g', { transform: 'translate(74 262)' }, svg('circle', { r: 17, fill: 'var(--gunes)' }), para),
    svg('g', { transform: 'translate(300 236)' }, yol('M0 20L22 0l22 20v24H0z', 'var(--sf)'),
      svg('path', { ...cizgi, d: 'M-5 22L22-3l27 25', stroke: 'var(--ink)', 'stroke-width': 4 }), yol('M17 44V28h11v16z', 'var(--gf)')));
}

const SEKILLER = {
  kalkan: [['path', { d: 'M50 4l36 13v26c0 23-15 37-36 46-21-9-36-23-36-46V17z' }]],
  araba: [['path', { d: 'M6 76V54q0-7 7-9l10-2 11-20q3-5 9-5h22q6 0 9 5l9 19 6 2q7 2 7 9v23H84a11 11 0 0 0-22 0H37a11 11 0 0 0-22 0z' }],
    ['circle', { cx: 26, cy: 78, r: 8 }], ['circle', { cx: 73, cy: 78, r: 8 }]],
  ev: [['path', { d: 'M50 6L4 46h11v42h26V62h18v26h26V46h11z' }]],
  bayrak: [['path', { d: 'M22 4h9v84h-9z' }], ['path', { d: 'M36 8h48L70 28l14 20H36z' }]],
};
/** Hedefin adındaki kelimeye göre çizim. Adı kullanıcı yazar, iki dilde de tanınır. */
function sekil(ad) {
  const kelimeler = String(ad).toLocaleLowerCase('tr').split(/[^\p{L}]+/u);
  if (acilHedefi(ad)) return 'kalkan';
  if (kelimeler.some((k) => k.startsWith('araba') || k.startsWith('araç') || k === 'car')) return 'araba';
  return kelimeler.some((k) => k === 'ev' || k === 'evi' || k === 'konut' || k === 'house' || k === 'home') ? 'ev' : 'bayrak';
}

let sira = 0;
/** Alttan pay kadar dolan hedef çizimi. */
export function hedefCizimi(ad, pay, boy = 84) {
  const parcalar = () => SEKILLER[sekil(ad)].map(([tur, o]) => svg(tur, o));
  const id = `dolu-${++sira}`, bos = 92 * (1 - pay);
  return svg('svg', { class: 'hedef-cizim', viewBox: '0 0 100 92', width: boy, height: Math.round(boy * .92), 'aria-hidden': 'true' },
    svg('clipPath', { id }, svg('rect', { x: 0, y: bos, width: 100, height: 92 - bos })),
    svg('g', { fill: 'var(--so)' }, ...parcalar()),
    svg('g', { fill: 'var(--gf)', 'clip-path': `url(#${id})` }, ...parcalar()));
}

// Dağ yolunun üç eğrisi. Son eğri bayrağa çıkar.
const EGRILER = [
  [[14, 120], [74, 116], [84, 94], [122, 98]],
  [[122, 98], [160, 102], [166, 62], [206, 72]],
  [[206, 72], [246, 82], [254, 42], [280, 22]],
];
function yoldakiYer(pay) {
  const x = Math.min(.9999, Math.max(0, pay)) * EGRILER.length, u = x % 1, v = 1 - u;
  const [a, b, c, d] = EGRILER[Math.floor(x)];
  return [0, 1].map((i) => v ** 3 * a[i] + 3 * v * v * u * b[i] + 3 * v * u * u * c[i] + u ** 3 * d[i]);
}

/** Finansal özgürlük yolu; nokta tamamlanan paya göre yerleşir. */
export function ozgurlukYolu(pay) {
  const [cx, cy] = yoldakiYer(pay);
  const d = EGRILER.map(([a, b, c, e], i) => `${i ? '' : `M${a}`}C${b} ${c} ${e}`).join('');
  return svg('svg', { class: 'ozgurluk-yolu', viewBox: '0 0 318 128', 'aria-hidden': 'true' },
    yol('M0 128l70-46 44 22 62-58 46 34 62-66 34 44v70z', 'var(--g2)'),
    svg('path', { ...cizgi, d: 'M284 14V1', stroke: 'var(--ink)', 'stroke-width': 3 }), yol('M285 0l20 7-20 7z', 'var(--gf)'),
    svg('path', { ...cizgi, d, stroke: 'var(--ink)', 'stroke-width': 5, 'stroke-dasharray': '1 11' }),
    svg('circle', { cx, cy, r: 10, fill: 'var(--gf)', stroke: 'var(--sf)', 'stroke-width': 4 }));
}
