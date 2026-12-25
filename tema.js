// Klasik betik: sayfa çizilmeden çalışır ki koyu temada beyaz parlama olmasın.
(() => {
  const ANAHTAR = 'tema';
  const RENK = { acik: '#F3F4F6', koyu: '#101217' };
  const koyuMu = matchMedia('(prefers-color-scheme: dark)');
  const oku = () => { try { return localStorage.getItem(ANAHTAR); } catch { return null; } };
  let secim = oku();
  if (secim !== 'acik' && secim !== 'koyu') secim = 'otomatik';

  function uygula() {
    const tema = secim === 'otomatik' ? (koyuMu.matches ? 'koyu' : 'acik') : secim;
    document.documentElement.dataset.tema = tema;
    document.querySelector('meta[name="theme-color"]').content = RENK[tema];
  }
  koyuMu.addEventListener('change', uygula);
  uygula();

  window.tema = {
    get secim() { return secim; },
    sec(yeni) {
      secim = yeni;
      try { localStorage.setItem(ANAHTAR, yeni); } catch { /* depolama kapalıysa oturum boyunca geçerli */ }
      uygula();
    },
  };
})();
