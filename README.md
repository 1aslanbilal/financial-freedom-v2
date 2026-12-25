# Harcama uygulaması v2

Google Sheets'e bağlı kişisel harcama uygulaması. Kurallar `CLAUDE.md`, sıradaki işler `docs/GOREVLER.md` içinde.

## Yerelde çalıştırma
Derleme adımı yok. Bu komut siteyi ve uydurma verili sahte bir sunucuyu birlikte açar; ekrana yazdığı deneme anahtarıyla girilir. `localhost`'ta gerçek servis adresi hiç kullanılmaz.

```bash
node araclar/sahte-sunucu.js
```

Testler: `node --test`
