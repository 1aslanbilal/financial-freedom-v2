// v1 ile aynı Apps Script. Yalnızca yayındaki sitede kullanılır; localhost'ta
// istekler araclar/sahte-sunucu.js'e gider, canlı Sheet'e hiç ulaşmaz.
const SERVIS = 'https://script.google.com/macros/s/AKfycbyp-7sxaEbUgS-vbSTHCq5gG9fCPzcrVAN7veHpRCtAo5NTDij5bTi37iw8nfR52hM5OQ/exec';

export const servisAdresi = ({ hostname, href }) => (hostname.endsWith('.github.io') ? SERVIS : new URL('sahte', href).href);
