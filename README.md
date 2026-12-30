# PC Builder Pro

Tarayıcıda çalışan PC toplama simülatörü. Katalog ve fiyatları örnek/oyun referansıdır; mağazadan alışveriş veya canlı fiyat takibi yapmaz.

## Amaç

Masaüstü sistem kurma ve laptop yapılandırma; parça uyumluluk denetimi, alternatif önerileri, bütçe özeti, tarayıcıda yerel kayıt ve etkileşimli WebGL montaj görünümü sunar.

## Kullanılabilir akışlar

- Masaüstü PC toplama ve ayrı laptop yapılandırma modları
- Parça kataloğu ve parça detayları
- Soket, RAM türü, kasa boyutu ve güç tüketimi gibi uyumluluk kontrolleri
- Sorun olduğunda uyumlu alternatif parça önerileri ve tek tıkla değiştirme
- İşlemci soğutucu seçenekleri ve temel soket/güç kontrolü
- Tahmini sistem fiyatı ve güç gereksinimi
- 2D kasa maketi ve etkileşimli 3D montaj görünümü
- Kaydedilmiş masaüstü ve laptop taslaklarını yükleme/silme

## Proje yapısı

- `docs/`: oyun tasarımı, kaynak notları ve geliştirme planı
- `index.html`: uygulamanın başlangıç sayfası
- `src/data/`: katalog ve kayıt verileri için şema notları
- `src/scripts/catalog.js`: örnek parça kataloğu
- `src/scripts/main.js`: şu an çalışan arayüz ve prototip mantığı
- `src/scripts/laptop.js`: MSI, Lenovo, HP ve Dell için laptop yapılandırma ekranı
- `src/scripts/builder.js`: sistem seçimi ve toplam özeti
- `src/scripts/compatibility.js`: bağlantı/ölçü uyumluluğu ve alternatif önerileri
- `src/scripts/storage.js`: yerel kayıt işlemleri
- `src/scripts/ui.js`: ortak arayüz yardımcıları
- `src/scripts/three-scene.js`: harici paket kullanmayan WebGL 3D montaj görünümü
- `src/styles/`: uygulama stilleri
- `src/assets/images/` ve `src/assets/models/`: görsel ve model dosyaları
- `public/`: henüz kullanılmıyor; dağıtım düzeni belirlendiğinde değerlendirilecek

## Arayüzü açma

`index.html` dosyasını güncel bir WebGL destekli tarayıcıda aç. Katalog, arama, bütçe, uyumluluk, kayıtlar, laptop modu ve 3D montaj bu tek sayfada çalışır. Aktif masaüstü ve laptop taslakları ile kayıtlı sistemler yalnızca bu tarayıcının yerel depolamasında tutulur; başka cihaza eşitlenmez. 3D görünümde fareyle sürükleyerek döndür, kaydırma tekerleğiyle yakınlaştır.

## GitHub Pages yayını

`.github/workflows/pages.yml`, `main` dalına her gönderimde statik siteyi yayımlar. İlk dağıtımı etkinleştirmek için depo ayarlarında **Settings → Pages → Build and deployment → Source → GitHub Actions** seçilmelidir. Dağıtım tamamlanınca adres `https://mehmettokmeci-design.github.io/pc-builder-pro/` olur.

## Şu anki sınırlar

- Fiyatlar tahminidir ve mağaza stok API'sine bağlı değildir. Vergi ve kargo dahil değildir. Kaynaklar için `docs/CATALOG_SOURCES.md` ve aşağıdaki katalog açıklamasına bakın.
- Ürün varyantlarının fiziksel boyutu ve güç çekişi mağaza SKU'suna göre farklı olabilir. Uyum denetimi seçilen katalog modelinin kayıtlı ölçülerine göre tahmini sonuç verir; satın almadan önce üretici ürün sayfası/kılavuzu kontrol edilmelidir.
- 3D parçalar, ürünün birebir CAD modeli değil, katalog seçimleri değiştikçe güncellenen temsili montaj geometrileridir.
- Laptop modundaki MSI, Lenovo, HP ve Dell satırları belirli satılabilir konfigürasyonlar değil; fiyatları da tahmini sınıf değerleridir.
- Yayın sunucusu veya mağaza fiyat API'si bu depoya dahil değildir. İnternet ortamında yayınlamak için statik site barındırması ve fiyat kaynağı güncelleme süreci ayrıca kurulmalıdır.

## Genişletilmiş katalog

Katalogda sekiz kategoride 50'şer ürün bulunur. Yeni ürünlerin adları ve görsel bağlantıları [PCPartPicker Parts Dataset](https://huggingface.co/datasets/ThigasFS/pcpartpicker-parts-dataset) veri setinden alınmıştır. Veri seti MIT olarak yayımlanır. Ürün fotoğrafları kaynak sunuculardan yüklenir ve kendi kullanım koşullarına tabidir. Ürün kartlarında kaynak bağlantısı bulunur.

Yeni kayıtların EUR fiyatları sabit 1,10 USD/EUR ile çevrilmiştir. Fiyatlar canlı teklif değildir. Eksik kasa ölçüleri, soğutucu montaj bilgileri ve güç bağlantıları üreticiden doğrulanmalıdır. Güç değerlerinin bir bölümü model ailesi tahminidir.

Kataloğu yeniden oluşturmak için `node scripts/import-catalog.cjs` çalıştırılır. Görsel bağlantıları `node scripts/check-image-links.cjs` ile kontrol edilebilir.

## Claude ile geliştirme desteği

Yerel geliştirme aracı, seçtiğin kaynak dosyalarını Claude Messages API'ye gönderip öneri alır. Site bu aracı çalıştırmaz. Yanıtlar terminalde görünür ve dosyalar otomatik değiştirilmez. API kullanımı ücret doğurabilir.

Node.js 18 veya üzeri gerekir. Anthropic API anahtarını yerel ortamda `ANTHROPIC_API_KEY` değişkenine tanımla. İstersen `ANTHROPIC_MODEL` ile modeli seçebilirsin. Varsayılan model `claude-sonnet-4-6`.

```powershell
node scripts/claude-collab.cjs "Katalog aramasını iyileştirmek için öneri üret" src/scripts/main.js
```

Yalnızca komutta belirttiğin dosyalar gönderilir. Claude önerilerini inceleyip projeye uygulayabilirsin. API bağlantısı bu ortamda anahtar bulunmadığı için canlı olarak doğrulanmamıştır. [Claude Messages API](https://platform.claude.com/docs/en/api/messages/create)

## Geliştirme aşamaları

1. Oyun görevleri ve puanlama tasarımını belirle
2. Ürün SKU'larını ve uyumluluk ölçülerini üretici verileriyle genişlet
3. Fiyat tahminlerini düzenli ve güvenilir bir pazar verisi kaynağıyla güncelle
4. Gerçek ürün 3D modelleri ve montaj adımlarını ekle
5. Üretim sunucusu ve dağıtım iş akışı kur
