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

- Katalogda 78 örnek ürün vardır. USD fiyatları ABD çevrimiçi pazarını referans alan, 6 Aralık 2026 tarihli tahminlerdir; mağaza stok/fiyat API'si değildir. Fiyatlar zamanla eskir ve vergi/kargoyu içermez. Kaynaklar: `docs/CATALOG_SOURCES.md`.
- Ürün varyantlarının fiziksel boyutu ve güç çekişi mağaza SKU'suna göre farklı olabilir. Uyum denetimi seçilen katalog modelinin kayıtlı ölçülerine göre tahmini sonuç verir; satın almadan önce üretici ürün sayfası/kılavuzu kontrol edilmelidir.
- 3D parçalar, ürünün birebir CAD modeli değil, katalog seçimleri değiştikçe güncellenen temsili montaj geometrileridir.
- Laptop modundaki MSI, Lenovo, HP ve Dell satırları belirli satılabilir konfigürasyonlar değil; fiyatları da tahmini sınıf değerleridir.
- Yayın sunucusu veya mağaza fiyat API'si bu depoya dahil değildir. İnternet ortamında yayınlamak için statik site barındırması ve fiyat kaynağı güncelleme süreci ayrıca kurulmalıdır.

## Geliştirme aşamaları

1. Oyun görevleri ve puanlama tasarımını belirle
2. Ürün SKU'larını ve uyumluluk ölçülerini üretici verileriyle genişlet
3. Fiyat tahminlerini düzenli ve güvenilir bir pazar verisi kaynağıyla güncelle
4. Gerçek ürün 3D modelleri ve montaj adımlarını ekle
5. Üretim sunucusu ve dağıtım iş akışı kur
