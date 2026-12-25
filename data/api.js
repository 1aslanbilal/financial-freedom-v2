// Apps Script sağlayıcısı. 3. ve 4. görevde yazılacak, şimdi hiçbir yere istek göndermez.
const hazirDegil = async () => { throw new Error('api sağlayıcısı henüz yok'); };

export const api = { ornek: false, yilVerisi: hazirDegil, kaydet: hazirDegil, gelirKaydet: hazirDegil };
