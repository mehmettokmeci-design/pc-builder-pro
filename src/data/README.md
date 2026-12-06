# Veri dosyaları

`components.json`, katalog verisini ileride JavaScript dosyasından ayırmak için
başlangıç noktasıdır. Uygulama şu anda ürünleri `src/scripts/catalog.js`
içindeki `window.PC_CATALOG` üzerinden okur; JSON dosyası henüz yüklenmez.

Bir ürün kaydında en azından `id`, `category`, `brand`, `name` ve `price`
alanları bulunmalı. Uyumluluk için kategoriye göre `socket`, `memoryType`,
`formFactor`, `supportedFormFactors`, `supportedSockets`, `watts`, `capacity`,
`length` veya `maxGpuLength` gibi alanlar eklenebilir. Değerler katalogdaki
mevcut örneklerle eşleşecek şekilde tutulmalı.

Şema kesinleştiğinde JSON doğrulaması ve katalog yükleme akışı ayrıca eklenir.
