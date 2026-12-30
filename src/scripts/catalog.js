// USD değerleri ABD çevrimiçi pazarına dayalı referans tahminleridir; canlı teklif değildir.
const MARKET_USD_PRICES = {
  "cpu-7500f":115,"cpu-7600":200,"cpu-7600x":210,"cpu-9600x":220,"cpu-7700":270,"cpu-9700x":320,"cpu-7800x3d":380,"cpu-9800x3d":480,"cpu-9900x":420,"cpu-9950x":570,"cpu-14600k":290,"cpu-245k":320,"cpu-250kplus":350,"cpu-265k":400,"cpu-270kplus":430,"cpu-285k":520,
  "mb-a620m":90,"mb-b650m":170,"mb-b650":190,"mb-b650e":220,"mb-b850":210,"mb-x870":250,"mb-x870e":300,"mb-x870ehero":650,"mb-b760":160,"mb-z790":260,"mb-b860":250,"mb-z890":300,"mb-z890tomahawk":350,
  "ram-16":180,"ram-32":420,"ram-32expo":420,"ram-32rgb":470,"ram-48":590,"ram-64":740,"ram-64dom":820,"ram-96":1100,
  "gpu-5050":399,"gpu-5060":440,"gpu-5060ti":780,"gpu-5070":900,"gpu-5070ti":1400,"gpu-5080":2120,"gpu-5090":6500,"gpu-9060xt":700,"gpu-9070":850,"gpu-9070xt":1000,"gpu-9070gre":800,
  "ssd-nv2":70,"ssd-sn770":150,"ssd-990-1tb":240,"ssd-sn770-2tb":270,"ssd-t500":300,"ssd-990-4tb":650,"ssd-sata":130,"ssd-firecuda":400,
  "psu-550":65,"psu-650":80,"psu-750":120,"psu-850":150,"psu-focus850":180,"psu-1000":220,"psu-1200":380,"psu-1600":500,
  "case-4000":110,"case-h5":130,"case-h6":150,"case-lancool":160,"case-north":170,"case-pop":120,"case-ap201":100,"case-d31":120,
  "cooler-ag400":35,"cooler-peerless":45,"cooler-ak620":80,"cooler-liquid240":110,"cooler-kraken280":180,"cooler-liquid360":150
};
const MARKET_PRICE_AS_OF = "2026-12-06";
window.PC_CATALOG = {
  categories: [
    { id: "all", label: "Tümü" },
    { id: "cpu", label: "İşlemci" },
    { id: "motherboard", label: "Anakart" },
    { id: "memory", label: "Bellek" },
    { id: "gpu", label: "Ekran kartı" },
    { id: "storage", label: "Depolama" },
    { id: "powerSupply", label: "Güç kaynağı" },
    { id: "case", label: "Kasa" },
    { id: "cooler", label: "İşlemci soğutucu" }
  ],
  products: []
};

function addParts(category, categoryLabel, glyph, rows) {
  rows.forEach((part) => {
    const details = part.details || {};
    const compatibility = {};
    if (category === "motherboard") Object.assign(compatibility, {
      supportedCpuSockets: [part.socket], supportedMemoryTypes: [part.memoryType],
      memorySlots: 4, maxMemoryCapacity: 192, m2Slots: 3, sataPorts: 4,
      pcieX16Slots: 1, supportedPcieInterfaces: ["PCIe x16"],
      supportedStorageInterfaces: ["M.2 NVMe", "SATA"], requiredCpuPowerConnectors: 1,
      requiresAtx24Pin: true
    });
    if (category === "memory") {
      const capacity = Number((part.specs || []).join(" ").match(/(\d+)\s*GB/i)?.[1]) || 0;
      const modules = Number(part.name.match(/(\d+)\s*[×x]/i)?.[1]) || 1;
      Object.assign(compatibility, { capacity, modules });
    }
    if (category === "gpu") Object.assign(compatibility, {
      pcieInterface: "PCIe x16",
      requiredPcie8PinConnectors: ["gpu-5050", "gpu-5060", "gpu-5060ti", "gpu-9060xt"].includes(part.id) ? 1 :
        ["gpu-9070", "gpu-9070xt", "gpu-9070gre"].includes(part.id) ? 2 : 0,
      requires12V2x6: ["gpu-5070", "gpu-5070ti", "gpu-5080", "gpu-5090"].includes(part.id)
    });
    if (category === "storage") Object.assign(compatibility, {
      storageInterface: (part.specs || []).some((spec) => /SATA/i.test(spec)) ? "SATA" : "M.2 NVMe",
      requiresSataPower: (part.specs || []).some((spec) => /SATA/i.test(spec))
    });
    if (category === "powerSupply") Object.assign(compatibility, {
      pcie8PinConnectors: part.capacity >= 750 ? 4 : 2,
      cpuPowerConnectors: 2,
      atx24Pin: true,
      sataPowerConnectors: 4,
      supports12V2x6: ["psu-850", "psu-focus850", "psu-1000", "psu-1200", "psu-1600"].includes(part.id)
    });
    if (category === "cooler") Object.assign(compatibility, {
      kind: /liquid|kraken/i.test(part.name) ? "liquid" : "air",
      radiatorSize: Number(part.name.match(/(240|280|360)/)?.[1]) || null,
      height: /liquid|kraken/i.test(part.name) ? null : 155
    });
    if (category === "case") Object.assign(compatibility, {
      supportedFormFactors: details.supportedFormFactors || (details.formFactor ? [details.formFactor] : []),
      maxAirCoolerHeight: details.maxAirCoolerHeight || 160,
      supportedRadiatorSizes: details.supportedRadiatorSizes || [240, 280, 360]
    });
    window.PC_CATALOG.products.push({
      ...part,
      id: part.id,
      category,
      categoryLabel,
      brand: part.brand,
      name: part.name,
      price: MARKET_USD_PRICES[part.id],
      currency: "USD",
      priceAsOf: MARKET_PRICE_AS_OF,
      priceBasis: "US online retail reference estimate",
      watts: part.watts || 0,
      specs: part.specs,
      glyph,
      badge: part.badge || "SEÇENEK",
      ...details,
      ...compatibility
    });
  });
}

addParts("cpu", "İŞLEMCİ", "▦", [
  { id: "cpu-7500f", brand: "AMD", name: "Ryzen 5 7500F", watts: 65, socket: "AM5", memoryType: "DDR5", specs: ["6 Çekirdek", "5.0 GHz"], badge: "F/P" },
  { id: "cpu-7600", brand: "AMD", name: "Ryzen 5 7600", watts: 65, socket: "AM5", memoryType: "DDR5", specs: ["6 Çekirdek", "5.1 GHz"], badge: "POPÜLER" },
  { id: "cpu-7600x", brand: "AMD", name: "Ryzen 5 7600X", watts: 105, socket: "AM5", memoryType: "DDR5", specs: ["6 Çekirdek", "5.3 GHz"] },
  { id: "cpu-9600x", brand: "AMD", name: "Ryzen 5 9600X", watts: 65, socket: "AM5", memoryType: "DDR5", specs: ["6 Çekirdek", "5.4 GHz"] },
  { id: "cpu-7700", brand: "AMD", name: "Ryzen 7 7700", watts: 65, socket: "AM5", memoryType: "DDR5", specs: ["8 Çekirdek", "5.3 GHz"] },
  { id: "cpu-9700x", brand: "AMD", name: "Ryzen 7 9700X", watts: 65, socket: "AM5", memoryType: "DDR5", specs: ["8 Çekirdek", "5.5 GHz"], badge: "YENİ NESİL" },
  { id: "cpu-7800x3d", brand: "AMD", name: "Ryzen 7 7800X3D", watts: 120, socket: "AM5", memoryType: "DDR5", specs: ["8 Çekirdek", "3D V-Cache"], badge: "OYUNCU" },
  { id: "cpu-9800x3d", brand: "AMD", name: "Ryzen 7 9800X3D", watts: 120, socket: "AM5", memoryType: "DDR5", specs: ["8 Çekirdek", "3D V-Cache"], badge: "OYUNCU" },
  { id: "cpu-9900x", brand: "AMD", name: "Ryzen 9 9900X", watts: 120, socket: "AM5", memoryType: "DDR5", specs: ["12 Çekirdek", "5.6 GHz"], badge: "ÜRETİM" },
  { id: "cpu-9950x", brand: "AMD", name: "Ryzen 9 9950X", watts: 170, socket: "AM5", memoryType: "DDR5", specs: ["16 Çekirdek", "5.7 GHz"], badge: "ÜRETİM" },
  { id: "cpu-14600k", brand: "INTEL", name: "Core i5-14600K", watts: 125, socket: "LGA1700", memoryType: "DDR5", specs: ["14 Çekirdek", "5.3 GHz"] },
  { id: "cpu-245k", brand: "INTEL", name: "Core Ultra 5 245K", watts: 125, socket: "LGA1851", memoryType: "DDR5", specs: ["14 Çekirdek", "5.2 GHz"] },
  { id: "cpu-250kplus", brand: "INTEL", name: "Core Ultra 5 250K Plus", watts: 125, socket: "LGA1851", memoryType: "DDR5", specs: ["18 Çekirdek", "5.3 GHz"], badge: "YENİ NESİL" },
  { id: "cpu-265k", brand: "INTEL", name: "Core Ultra 7 265K", watts: 125, socket: "LGA1851", memoryType: "DDR5", specs: ["20 Çekirdek", "5.5 GHz"] },
  { id: "cpu-270kplus", brand: "INTEL", name: "Core Ultra 7 270K Plus", watts: 125, socket: "LGA1851", memoryType: "DDR5", specs: ["24 Çekirdek", "5.5 GHz"], badge: "YENİ NESİL" },
  { id: "cpu-285k", brand: "INTEL", name: "Core Ultra 9 285K", watts: 125, socket: "LGA1851", memoryType: "DDR5", specs: ["24 Çekirdek", "5.7 GHz"], badge: "ÜRETİM" }
]);

addParts("motherboard", "ANAKART", "▧", [
  { id: "mb-a620m", brand: "ASUS", name: "Prime A620M-K", watts: 45, socket: "AM5", memoryType: "DDR5", formFactor: "mATX", specs: ["AM5", "DDR5 · mATX"], badge: "F/P" },
  { id: "mb-b650m", brand: "MSI", name: "MAG B650M Mortar WiFi", watts: 50, socket: "AM5", memoryType: "DDR5", formFactor: "mATX", specs: ["AM5", "DDR5 · mATX"] },
  { id: "mb-b650", brand: "MSI", name: "MAG B650 Tomahawk WiFi", watts: 55, socket: "AM5", memoryType: "DDR5", formFactor: "ATX", specs: ["AM5", "DDR5 · ATX"], badge: "POPÜLER" },
  { id: "mb-b650e", brand: "ASROCK", name: "B650E Steel Legend WiFi", watts: 55, socket: "AM5", memoryType: "DDR5", formFactor: "ATX", specs: ["AM5", "PCIe 5.0"] },
  { id: "mb-b850", brand: "GIGABYTE", name: "B850 Gaming X WiFi6E", watts: 55, socket: "AM5", memoryType: "DDR5", formFactor: "ATX", specs: ["AM5", "DDR5 · ATX"], badge: "YENİ NESİL" },
  { id: "mb-x870", brand: "ASROCK", name: "X870 Pro RS WiFi", watts: 60, socket: "AM5", memoryType: "DDR5", formFactor: "ATX", specs: ["AM5", "Wi-Fi 7"] },
  { id: "mb-x870e", brand: "MSI", name: "MAG X870E Tomahawk WiFi", watts: 60, socket: "AM5", memoryType: "DDR5", formFactor: "ATX", specs: ["AM5", "X870E"], badge: "ÜST SEVİYE" },
  { id: "mb-x870ehero", brand: "ASUS", name: "ROG Crosshair X870E Hero", watts: 65, socket: "AM5", memoryType: "DDR5", formFactor: "ATX", specs: ["AM5", "X870E"], badge: "ÜST SEVİYE" },
  { id: "mb-b760", brand: "ASUS", name: "TUF Gaming B760-Plus WiFi", watts: 55, socket: "LGA1700", memoryType: "DDR5", formFactor: "ATX", specs: ["LGA1700", "DDR5 · ATX"] },
  { id: "mb-z790", brand: "MSI", name: "MAG Z790 Tomahawk WiFi", watts: 60, socket: "LGA1700", memoryType: "DDR5", formFactor: "ATX", specs: ["LGA1700", "DDR5 · ATX"] },
  { id: "mb-b860", brand: "GIGABYTE", name: "B860 AORUS Elite WiFi7 ICE", watts: 55, socket: "LGA1851", memoryType: "DDR5", formFactor: "ATX", specs: ["LGA1851", "DDR5 · ATX"], badge: "YENİ NESİL" },
  { id: "mb-z890", brand: "ASUS", name: "TUF Gaming Z890-Plus WiFi", watts: 60, socket: "LGA1851", memoryType: "DDR5", formFactor: "ATX", specs: ["LGA1851", "DDR5 · ATX"] },
  { id: "mb-z890tomahawk", brand: "MSI", name: "MAG Z890 Tomahawk WiFi", watts: 60, socket: "LGA1851", memoryType: "DDR5", formFactor: "ATX", specs: ["LGA1851", "DDR5 · ATX"], badge: "POPÜLER" }
]);

addParts("memory", "BELLEK", "▤", [
  { id: "ram-16", brand: "KINGSTON", name: "Fury Beast 16 GB (2×8)", watts: 6, memoryType: "DDR5", specs: ["16 GB", "DDR5 · 5200"] },
  { id: "ram-32", brand: "CORSAIR", name: "Vengeance 32 GB (2×16)", watts: 8, memoryType: "DDR5", specs: ["32 GB", "DDR5 · 6000"], badge: "POPÜLER" },
  { id: "ram-32expo", brand: "G.SKILL", name: "Flare X5 32 GB (2×16)", watts: 8, memoryType: "DDR5", specs: ["32 GB", "DDR5 · 6000"] },
  { id: "ram-32rgb", brand: "CORSAIR", name: "Vengeance RGB 32 GB", watts: 8, memoryType: "DDR5", specs: ["32 GB", "DDR5 · RGB"] },
  { id: "ram-48", brand: "KINGSTON", name: "Fury Beast 48 GB (2×24)", watts: 9, memoryType: "DDR5", specs: ["48 GB", "DDR5 · 6000"] },
  { id: "ram-64", brand: "G.SKILL", name: "Trident Z5 Neo 64 GB", watts: 10, memoryType: "DDR5", specs: ["64 GB", "DDR5 · 6000"], badge: "YÜKSEK KAPASİTE" },
  { id: "ram-64dom", brand: "CORSAIR", name: "Dominator Titanium 64 GB", watts: 10, memoryType: "DDR5", specs: ["64 GB", "DDR5 · RGB"] },
  { id: "ram-96", brand: "G.SKILL", name: "Trident Z5 96 GB (2×48)", watts: 12, memoryType: "DDR5", specs: ["96 GB", "DDR5 · 6400"], badge: "ÜRETİM" }
]);

addParts("gpu", "EKRAN KARTI", "▰", [
  { id: "gpu-5050", brand: "GIGABYTE", name: "GeForce RTX 5050 WINDFORCE OC 8 GB", watts: 130, length: 240, specs: ["8 GB VRAM", "GDDR7"], badge: "GİRİŞ" },
  { id: "gpu-5060", brand: "MSI", name: "GeForce RTX 5060 8G", watts: 145, length: 250, specs: ["8 GB VRAM", "GDDR7"] },
  { id: "gpu-5060ti", brand: "GIGABYTE", name: "GeForce RTX 5060 Ti 16G", watts: 180, length: 300, specs: ["16 GB VRAM", "GDDR7"], badge: "POPÜLER" },
  { id: "gpu-5070", brand: "MSI", name: "GeForce RTX 5070 SHADOW 3X OC 12G", watts: 250, length: 303, specs: ["12 GB VRAM", "GDDR7"], badge: "POPÜLER" },
  { id: "gpu-5070ti", brand: "ASUS", name: "GeForce RTX 5070 Ti 16G", watts: 300, length: 330, specs: ["16 GB VRAM", "GDDR7"] },
  { id: "gpu-5080", brand: "GIGABYTE", name: "GeForce RTX 5080 16G", watts: 360, length: 342, specs: ["16 GB VRAM", "GDDR7"], badge: "ÜST SEVİYE" },
  { id: "gpu-5090", brand: "MSI", name: "GeForce RTX 5090 32G", watts: 575, length: 359, specs: ["32 GB VRAM", "GDDR7"], badge: "AMİRAL GEMİSİ" },
  { id: "gpu-9060xt", brand: "SAPPHIRE", name: "Radeon RX 9060 XT 16G", watts: 160, length: 310, specs: ["16 GB VRAM", "GDDR6"], badge: "F/P" },
  { id: "gpu-9070", brand: "ASUS", name: "Radeon RX 9070 16G", watts: 220, length: 330, specs: ["16 GB VRAM", "GDDR6"] },
  { id: "gpu-9070xt", brand: "SAPPHIRE", name: "Radeon RX 9070 XT 16G", watts: 304, length: 320, specs: ["16 GB VRAM", "GDDR6"], badge: "POPÜLER" },
  { id: "gpu-9070gre", brand: "XFX", name: "Radeon RX 9070 GRE 12G", watts: 220, length: 330, specs: ["12 GB VRAM", "GDDR6"] }
]);

addParts("storage", "DEPOLAMA", "▱", [
  { id: "ssd-nv2", brand: "KINGSTON", name: "NV2 NVMe 500 GB", watts: 4, specs: ["500 GB", "NVMe · Gen 4"], badge: "GİRİŞ" },
  { id: "ssd-sn770", brand: "WD_BLACK", name: "SN770 NVMe 1 TB", watts: 5, specs: ["1 TB", "NVMe · Gen 4"], badge: "F/P" },
  { id: "ssd-990-1tb", brand: "SAMSUNG", name: "990 PRO NVMe 1 TB", watts: 8, specs: ["1 TB", "NVMe · Gen 4"], badge: "HIZLI" },
  { id: "ssd-sn770-2tb", brand: "WD_BLACK", name: "SN770 NVMe 2 TB", watts: 7, specs: ["2 TB", "NVMe · Gen 4"], badge: "POPÜLER" },
  { id: "ssd-t500", brand: "CRUCIAL", name: "T500 NVMe 2 TB", watts: 8, specs: ["2 TB", "NVMe · Gen 4"] },
  { id: "ssd-990-4tb", brand: "SAMSUNG", name: "990 PRO NVMe 4 TB", watts: 9, specs: ["4 TB", "NVMe · Gen 4"], badge: "YÜKSEK KAPASİTE" },
  { id: "ssd-sata", brand: "CRUCIAL", name: "MX500 SATA 1 TB", watts: 3, specs: ["1 TB", "SATA · 2.5 inç"] },
  { id: "ssd-firecuda", brand: "SEAGATE", name: "FireCuda 540 2 TB", watts: 10, specs: ["2 TB", "NVMe · Gen 5"], badge: "GEN 5" }
]);

addParts("powerSupply", "GÜÇ KAYNAĞI", "ϟ", [
  { id: "psu-550", brand: "BE QUIET!", name: "System Power 10 550 W", capacity: 550, specs: ["550 W", "80+ Bronze"], badge: "GİRİŞ" },
  { id: "psu-650", brand: "CORSAIR", name: "CX650 650 W Bronze", capacity: 650, specs: ["650 W", "80+ Bronze"] },
  { id: "psu-750", brand: "FSP", name: "Hydro G Pro 750 W", capacity: 750, specs: ["750 W", "80+ Gold"] },
  { id: "psu-850", brand: "CORSAIR", name: "RM850e 850 W Gold", capacity: 850, specs: ["850 W", "80+ Gold"], badge: "POPÜLER" },
  { id: "psu-focus850", brand: "SEASONIC", name: "Focus GX-850 ATX 3.0", capacity: 850, specs: ["850 W", "ATX 3.0"] },
  { id: "psu-1000", brand: "MSI", name: "MPG A1000G PCIE5", capacity: 1000, specs: ["1000 W", "80+ Gold"] },
  { id: "psu-1200", brand: "ASUS", name: "ROG Thor 1200 W Platinum", capacity: 1200, specs: ["1200 W", "80+ Platinum"], badge: "ÜST SEVİYE" },
  { id: "psu-1600", brand: "CORSAIR", name: "HX1500i 1500 W Platinum", capacity: 1500, specs: ["1500 W", "80+ Platinum"], badge: "İŞ İSTASYONU" }
]);

addParts("case", "KASA", "▣", [
  { id: "case-4000", brand: "CORSAIR", name: "4000D Airflow", specs: ["ATX", "Airflow"], details: { supportedFormFactors: ["ATX", "mATX", "ITX"], maxGpuLength: 360, maxAirCoolerHeight: 170, supportedRadiatorSizes: [120, 240, 280, 360], previewStyle: "mesh" }, badge: "F/P" },
  { id: "case-h5", brand: "NZXT", name: "H5 Flow RGB", specs: ["ATX", "2× RGB Fan"], details: { supportedFormFactors: ["ATX", "mATX", "ITX"], maxGpuLength: 410, maxAirCoolerHeight: 170, supportedRadiatorSizes: [120, 240, 280, 360], previewStyle: "mesh" } },
  { id: "case-h6", brand: "NZXT", name: "H6 Flow RGB", specs: ["ATX", "Panoramik cam"], details: { supportedFormFactors: ["ATX", "mATX", "ITX"], maxGpuLength: 365, maxAirCoolerHeight: 163, supportedRadiatorSizes: [120, 240, 280, 360], previewStyle: "panoramic" }, badge: "POPÜLER" },
  { id: "case-lancool", brand: "LIAN LI", name: "LANCOOL 216 RGB", specs: ["ATX", "Airflow"], details: { supportedFormFactors: ["ATX", "mATX", "ITX"], maxGpuLength: 392, maxAirCoolerHeight: 180, supportedRadiatorSizes: [120, 240, 280, 360], previewStyle: "mesh" } },
  { id: "case-north", brand: "FRACTAL", name: "North Charcoal", specs: ["ATX", "Ahşap ön panel"], details: { supportedFormFactors: ["ATX", "mATX", "ITX"], maxGpuLength: 355, maxAirCoolerHeight: 170, supportedRadiatorSizes: [240, 360], previewStyle: "wood" }, badge: "TASARIM" },
  { id: "case-pop", brand: "FRACTAL", name: "Pop Air RGB", specs: ["ATX", "3× RGB Fan"], details: { supportedFormFactors: ["ATX", "mATX", "ITX"], maxGpuLength: 405, maxAirCoolerHeight: 170, supportedRadiatorSizes: [120, 240, 280], previewStyle: "standard" } },
  { id: "case-ap201", brand: "ASUS", name: "Prime AP201 Mesh", specs: ["mATX", "Kompakt"], details: { supportedFormFactors: ["mATX", "ITX"], maxGpuLength: 338, maxAirCoolerHeight: 170, supportedRadiatorSizes: [120, 240, 280, 360], previewStyle: "compact" } },
  { id: "case-d31", brand: "JONSBO", name: "D31 Mesh Screen", specs: ["mATX", "Ekranlı"], details: { supportedFormFactors: ["mATX", "ITX"], maxGpuLength: 400, maxAirCoolerHeight: 168, supportedRadiatorSizes: [120, 240, 280, 360], previewStyle: "compact" } }
]);

addParts("cooler", "İŞLEMCİ SOĞUTUCU", "❄", [
  { id: "cooler-ag400", brand: "DEEPCOOL", name: "AG400 hava soğutucu", specs: ["Tek kule", "120 mm"], details: { coolingCapacity: 150, supportedSockets: ["AM5", "LGA1700", "LGA1851"] }, badge: "GİRİŞ" },
  { id: "cooler-peerless", brand: "THERMALRIGHT", name: "Peerless Assassin 120 SE", specs: ["Çift kule", "120 mm"], details: { coolingCapacity: 220, supportedSockets: ["AM5", "LGA1700", "LGA1851"] }, badge: "F/P" },
  { id: "cooler-ak620", brand: "DEEPCOOL", name: "AK620 Digital", specs: ["Çift kule", "Dijital ekran"], details: { coolingCapacity: 260, supportedSockets: ["AM5", "LGA1700", "LGA1851"] } },
  { id: "cooler-liquid240", brand: "ARCTIC", name: "Liquid Freezer III 240", specs: ["Sıvı soğutma", "240 mm"], details: { coolingCapacity: 250, supportedSockets: ["AM5", "LGA1700", "LGA1851"] } },
  { id: "cooler-kraken280", brand: "NZXT", name: "Kraken 280 RGB", specs: ["Sıvı soğutma", "280 mm"], details: { coolingCapacity: 300, supportedSockets: ["AM5", "LGA1700", "LGA1851"] }, badge: "POPÜLER" },
  { id: "cooler-liquid360", brand: "ARCTIC", name: "Liquid Freezer III 360", specs: ["Sıvı soğutma", "360 mm"], details: { coolingCapacity: 350, supportedSockets: ["AM5", "LGA1700", "LGA1851"] }, badge: "ÜST SEVİYE" }
]);
