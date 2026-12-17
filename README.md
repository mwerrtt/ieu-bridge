<div align="center">

<img src="desktop/icon.png" width="82" alt="Bridge simgesi">

# İEÜ Bridge

**IEULearn ödevlerini, teslim saatlerini ve duyurularını tek bir ajandada takip et.**

[![Masaüstü testleri](https://github.com/mwerrtt/ieu-bridge/actions/workflows/desktop.yml/badge.svg)](https://github.com/mwerrtt/ieu-bridge/actions/workflows/desktop.yml)
[![Node.js](https://img.shields.io/badge/Node.js-24%2B-2446c4)](https://nodejs.org/)
[![Platform](https://img.shields.io/badge/macOS%20%C2%B7%20Windows-17254a)](https://github.com/mwerrtt/ieu-bridge/releases)

[**Uygulamayı indir**](https://github.com/mwerrtt/ieu-bridge/releases) · [İlk giriş](#ilk-giriş) · [Takvim](#takvim) · [Geliştirme](#geliştirme)

</div>

![Bridge açık temada iki haftalık teslim şeridi, kalan süreler ve aylık takvim](docs/agenda.png)

> Görseller örnek verilerle üretildi. Bridge, İzmir Ekonomi Üniversitesi öğrencileri için geliştirilen bağımsız bir projedir. Üniversitenin resmî uygulaması değildir.

## İlk giriş

1. [Sürümlerden](https://github.com/mwerrtt/ieu-bridge/releases) bilgisayarına uygun paketi seç. **Apple Silicon Mac** için DMG’yi açıp uygulamayı Uygulamalar’a taşı. **Windows x64** için EXE’yi çalıştır. Masaüstü paketinde Node.js ve ayrı bir tarayıcı kurulumu gerekmez.
2. Bridge’i aç. Learn penceresinde adresi ve giriş ekranını kontrol et, Türkçe arayüzü seç ve kendi EkoID hesabınla giriş yap.
3. İlk okuma tamamlanınca **Yaklaşan** sekmesi teslim tarihine göre sıralanır. Üst şeritte bir gün seçerek o günün tüm kayıtlarını görebilirsin. Gün seçimini kaldırmak için aynı güne tekrar bas.

**Beta sürümü** · Kurulum dosyaları doğrulanmış bir yayıncı sertifikası taşımıyor. macOS ve Windows güvenlik uyarısı gösterebilir. Kurulum engellenirse aşağıdaki kaynak kod seçeneğini kullanabilirsin.

## Ajanda nasıl çalışıyor?

| Görünüm | Ne gösterir? |
| --- | --- |
| İki haftalık şerit | Bugünden itibaren 14 gün, ders kodları ve geciken ödev sayısı |
| Ödevler | Yaklaşan, geciken, tamamlanan ve tüm kayıtlar. Bugün ve yarın için saat ve dakika cinsinden kalan süre |
| Dersler | Öğrenci hesabında görünen dersler ve Learn bağlantıları |
| Testler | Learn’deki çevrim içi testler. Resmî final takvimi ayrı tutulur |
| Duyurular | Learn akışında görünen duyurular ve ilgili bağlantılar |

Uygulama, kendi oturumunda görünen Türkçe öğrenci sayfalarını okur. Her okumanın bitiminden **15 dakika sonra** tekrar dener. Paneldeki son okuma saatini kontrol et. **Paneli yenile** yalnızca son yerel sonucu gösterir. İnternet kesilirse eski veri görüntülenebilir. Belirsiz ödevleri **Tümü** sekmesinden ve Learn’den kontrol et.

Masaüstü penceresini kapatınca Bridge arka planda kalır. Menü çubuğundaki veya sistem tepsisindeki simgeden tekrar açabilirsin. **Çıkış yap ve kapat** yerel oturumu sonlandırır. Bilgisayar uyurken eşitleme yapılmaz. Learn tekrar giriş isterse Bridge’i yeniden aç.

## Takvim

<table>
<tr>
<td width="58%" valign="top"><img src="docs/today.png" alt="Koyu temada seçilen günün teslimleri"><br><strong>Gün görünümü</strong><br>Ödevin yanındaki takvim simgesi tek etkinlik indirir. Tarihi olmayan bir kayıt için zamanı kendin seçebilirsin.</td>
<td width="42%" valign="top"><img src="docs/calendar.png" alt="Takvime eklenecek ödev grubunu seçme ekranı"><br><strong>Toplu aktarım</strong><br>Takvime ekle menüsünden bir durum grubu veya tüm tarihli ödevleri seç.</td>
</tr>
</table>

- **Tek seferlik aktarım** — İnen `.ics` dosyasını Apple Takvim, Google Takvim veya Outlook’a aktar. Aynı dosyayı tekrar aktarırsan çift kayıt oluşabilir.
- **Yerel abonelik** — **Takvime ekle → Yerel takvim aboneliği** yoluyla kişisel adresi kopyala. Aynı bilgisayarda yerel HTTP aboneliği destekleyen takvim uygulamasına ekle. Takvim uygulaması bağlantıyı yenilediğinde teslim değişikliklerini alır. Yenileme sıklığı takvim istemcisine bağlıdır.
- Adres yalnızca o Bridge oturumunda geçerlidir. Uygulamadan tamamen çıkınca abonelik adresi değişir. Buluttan bağlantı kuran takvim servisleri bilgisayarındaki yerel adrese erişemez. Bunlarda dosya aktarımını kullan.

Ödev saatleri İstanbul saatine göre okunur ve takvim dosyasında UTC olarak saklanır. Örneğin İstanbul’da 23.59 olan teslim saati dosyada 20.59 UTC olarak görünür.

## Gizlilik

- Giriş doğrudan Learn penceresinde yapılır. Bridge şifreni ayar dosyasına yazmaz. Otomatik modda öğrenci listeleri bellekte tutulur.
- Yerel API yalnızca `127.0.0.1` üzerinde dinler. Panel bağlantısını, API anahtarını, takvim aboneliğini ve indirdiğin dosyaları paylaşma.
- Komut satırındaki isteğe bağlı `npm run sync` düz metin olarak `.local/data.json` oluşturur. Bu dosyayı ve terminal çıktısını hata raporlarına ekleme.
- Learn sayfaları değişebilir. Teslimin tamamlandığını ve kritik tarihleri [IEULearn](https://learn.ieu.edu.tr/) üzerinden doğrula.

## Geliştirme

[Node.js 24+](https://nodejs.org/) ve Git ile çalışır.

```sh
git clone https://github.com/mwerrtt/ieu-bridge.git
cd ieu-bridge
npm ci
node node_modules/electron/install.js
npm run desktop
```

| Komut | İşlev |
| --- | --- |
| `npm start` | Tarayıcı modunu açar. İlk kullanımda Playwright Firefox indirir. Terminali ve Learn sekmesini açık bırak |
| `npm test` | Örnek verilerle ayrıştırıcı, HTTP, MCP, panel ve takvim kontrollerini çalıştırır |
| `npm run smoke` | Gerçek hesaba bağlanmadan masaüstü uygulamasını örnek Learn ekranıyla açıp kapatır |
| `npm run dist` | Çalıştığın platformun kurulum paketini `dist/` dizinine yazar |
| `npm run screenshots` | README görsellerini sabit örnek verilerle yeniden üretir |
| `npm run sync` | Tek seferlik veri kopyası oluşturur |
| `npm run api` | Kaydedilmiş kopyayı salt okunur HTTP üzerinden sunar |
| `npm run mcp` | Kaydedilmiş kopyayı standart girdi ve çıktı üzerinden MCP istemcisine sunar |

Tarayıcı modunda `IEU_BROWSER` için `auto`, `firefox`, `edge` veya `chrome` seçilebilir. Mac’te `Odevler.command`, Windows’ta `Odevler.cmd` aynı modu başlatır.

### Yerel API

Komut satırı sürümü her başlangıçta yeni bir anahtar üretir. Terminalde gösterilen anahtarı aşağıdaki istekte kullan. Masaüstü uygulaması kendi geçici portunu kullanır.

```sh
curl -H "Authorization: Bearer ANAHTAR" http://127.0.0.1:8741/v1/pending
```

`GET /v1/status` oturum durumunu verir. `/v1/courses`, `/v1/assignments`, `/v1/pending`, `/v1/tests` ve `/v1/announcements` yanıtlarında `capturedAt`, `scope`, `count` ve `items` alanları bulunur. `stale` son okumanın başarısız olduğunu, `unavailable` ilgili bölümün okunamadığını belirtir. Eksik anahtarda 401, ilk başarılı okuma öncesinde 503 döner.

### Sorun bildirme

[Bir kayıt açarken](https://github.com/mwerrtt/ieu-bridge/issues) işletim sistemini, sürümü ve sorunu tekrar oluşturan adımları ekle. Görsellerde kişisel bilgileri ve erişim anahtarlarını gizle.
