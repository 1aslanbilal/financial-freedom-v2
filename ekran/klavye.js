// Ekran klavyesi açıkken uygulamayı görünür alana sığdırır.
// iOS'ta 100dvh klavyeyle küçülmez, tarayıcı görünür alanı kaydırır; bu yüzden
// body yükseklik ve konumunu visualViewport'tan alır (css: body.klavye).
const KLAVYE_PAYI = 120; // adres çubuğu değişimini klavye sanmamak için
const BIRAKMA_MS = 250; // odağı bozan dokunuşun tıklaması önce tamamlansın
const EN_UZUN_BEKLEME_MS = 1000;

const ekranKlavyesiVar = () => matchMedia('(hover: none) and (pointer: coarse)').matches;

/** alan odaktayken düzeni değiştirir. Dönen işlev ekran kapanırken çağrılır. */
export function klavyeDuzeni(alan, ekran) {
  const gorunur = window.visualViewport;
  let acik = false, basili = false, klavyeGoruldu = false, konum = null, birakildi = 0, zaman = 0;

  const klavyeAcik = () => document.documentElement.clientHeight - gorunur.height * gorunur.scale > KLAVYE_PAYI;

  function yerles() {
    // Parmak düğmenin üstündeyken düğmenin yeri oynamasın.
    if (!acik || basili) return;
    document.body.style.top = `${gorunur.offsetTop}px`;
    document.body.style.height = `${gorunur.height}px`;
    if (klavyeAcik()) klavyeGoruldu = true;
    // Android'de geri tuşu klavyeyi odağı bırakmadan kapatır.
    else if (klavyeGoruldu && document.activeElement === alan) alan.blur();
  }

  function gir() {
    clearTimeout(zaman);
    if (acik || !gorunur || !ekranKlavyesiVar()) return;
    acik = true;
    klavyeGoruldu = false;
    konum = { sayfa: window.scrollY, ekran: ekran.scrollTop };
    document.body.classList.add('klavye');
    gorunur.addEventListener('resize', yerles);
    gorunur.addEventListener('scroll', yerles);
    yerles();
  }

  function cik() {
    clearTimeout(zaman);
    if (!acik) return;
    acik = false;
    gorunur.removeEventListener('resize', yerles);
    gorunur.removeEventListener('scroll', yerles);
    document.body.classList.remove('klavye');
    document.body.style.top = '';
    document.body.style.height = '';
    ekran.scrollTop = konum.ekran;
    window.scrollTo(0, konum.sayfa);
  }

  function cikmayiDene() {
    const bekle = basili || (klavyeAcik() && Date.now() - birakildi < EN_UZUN_BEKLEME_MS);
    if (bekle) zaman = setTimeout(cikmayiDene, 50);
    else cik();
  }

  const bas = () => { basili = true; };
  const birak = () => { basili = false; setTimeout(yerles, 50); };

  alan.addEventListener('focus', gir);
  alan.addEventListener('blur', () => {
    if (!acik) return;
    birakildi = Date.now();
    clearTimeout(zaman);
    zaman = setTimeout(cikmayiDene, BIRAKMA_MS);
  });
  // Düğmeye dokunmak odağı almasın: klavye açık, düzen aynı kalır ve tıklama yerine ulaşır.
  ekran.addEventListener('mousedown', (e) => { if (acik && e.target.closest('button')) e.preventDefault(); });
  document.addEventListener('pointerdown', bas);
  document.addEventListener('pointerup', birak);
  document.addEventListener('pointercancel', birak);

  return () => {
    cik();
    document.removeEventListener('pointerdown', bas);
    document.removeEventListener('pointerup', birak);
    document.removeEventListener('pointercancel', birak);
  };
}
