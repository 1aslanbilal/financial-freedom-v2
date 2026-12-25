// Biriken harcama grafiğinin geometrisi (390x180'lik alan, DOM yok).
export const SOL = 58, SAG = 370, TABAN = 158;
const YUKSEKLIK = 148;

/** En çok enCok aralık verecek yuvarlak adım. */
export function izgaraAdimi(tavan, enCok = 4, katlar = [1, 2, 5, 10]) {
  const us = 10 ** Math.floor(Math.log10(tavan / enCok));
  return katlar.map((k) => k * us).find((a) => tavan / a <= enCok);
}

/** Çizgiyi bütçeyi ilk aştığı noktadan ikiye böler. */
export function butcedenBol(noktalar, butceY) {
  const i = butceY === null ? -1 : noktalar.findIndex((n) => n[1] < butceY);
  if (i < 0) return { alt: noktalar, ust: [] };
  if (i === 0) return { alt: [], ust: noktalar };
  const [x1, y1] = noktalar[i - 1], [x2, y2] = noktalar[i];
  const kesisim = [x1 + ((x2 - x1) * (butceY - y1)) / (y2 - y1), butceY];
  return { alt: [...noktalar.slice(0, i), kesisim], ust: [kesisim, ...noktalar.slice(i)] };
}

export function grafikHesapla({ biriken, butce, gecenGun, gunler }) {
  const enCok = Math.max(...biriken, butce, 1);
  const tavan = (enCok * 76) / 72;
  const x = (gun) => SOL + ((gun - 1) * (SAG - SOL)) / (gunler - 1);
  const y = (v) => TABAN - (Math.max(0, v) * YUKSEKLIK) / tavan;
  const noktalar = biriken.map((v, i) => [x(i + 1), y(v)]);
  const butceY = butce > 0 ? y(butce) : null;

  const adim = izgaraAdimi(tavan);
  const izgara = [];
  for (let v = 0; v < tavan; v += adim) {
    if (butceY === null || Math.abs(y(v) - butceY) > 20) izgara.push({ v, y: y(v) });
  }

  const planVar = gecenGun < gunler && biriken[gunler - 1] !== (gecenGun ? biriken[gecenGun - 1] : 0);
  const gercek = butcedenBol(noktalar.slice(0, gecenGun), butceY);
  const plan = planVar ? butcedenBol(noktalar.slice(Math.max(0, gecenGun - 1)), butceY) : { alt: [], ust: [] };
  // Aşım, gerçek ya da planlanan bölümde ilk kez olduğu yerde işaretlenir.
  const asim = gercek.ust[0] ?? plan.ust[0] ?? null;
  return { izgara, butceY, gercek, plan, asimX: asim && asim[0], uc: noktalar[gecenGun - 1] ?? null };
}
