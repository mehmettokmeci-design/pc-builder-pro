const fs = require("fs");
const os = require("os");
const path = require("path");
const cache = path.join(os.tmpdir(), "pcbuilder-parts.jsonl");
const dir = path.join(__dirname, "..", "src", "scripts");
async function load() {
  if (!fs.existsSync(cache)) {
    const r = await fetch("https://huggingface.co/datasets/ThigasFS/pcpartpicker-parts-dataset/resolve/main/pcpartpicker_parts.jsonl");
    if (!r.ok) throw new Error("Dataset HTTP " + r.status);
    fs.writeFileSync(cache, await r.text());
  }
  return fs.readFileSync(cache, "utf8").split("\n").filter(Boolean).map(l => JSON.parse(l));
}
function importRows(rows) {
  global.window = {};
  require(path.join(dir, "catalog.js"));
  const base = window.PC_CATALOG.products;
  const categories = {cpu:"cpu", motherboard:"motherboard", memory:"memory", "video-card":"gpu",
    "internal-hard-drive":"storage", "power-supply":"powerSupply", case:"case", "cpu-cooler":"cooler"};
  const labels = {cpu:"İŞLEMCİ", motherboard:"ANAKART", memory:"BELLEK", gpu:"EKRAN KARTI",
    storage:"DEPOLAMA", powerSupply:"GÜÇ KAYNAĞI", case:"KASA", cooler:"İŞLEMCİ SOĞUTUCU"};
  const glyphs = {cpu:"▦", motherboard:"▧", memory:"▤", gpu:"▰", storage:"▱", powerSupply:"ϟ", case:"▣", cooler:"❄"};
  const number = v => Number(String(v || "").match(/\d+(?:\.\d+)?/)?.[0]) || 0;
  const gpuPower = {"RTX 4090":450,"RTX 4080":320,"RTX 4070":220,"RTX 4060":115,"RTX 3090":350,
    "RTX 3080":320,"RTX 3070":220,"RTX 3060":170,"RTX 3050":130,"RTX 5090":575,
    "RTX 5080":360,"RTX 5070":250,"RTX 5060":145,"RTX 5050":130,"RX 7900":315,
    "RX 7800":263,"RX 7700":245,"RX 7600":165,"RX 9070":304,"RX 9060":160,"RX 6800":300,
    "RX 6700":230,"RX 6600":132,"RX 5700":225,"GTX 1660":120,"GTX 1060":120};
  const norm = s => String(s).toLowerCase().replace(/[^a-z0-9]/g, "");
  const products = [], images = {};
  const used = new Set(base.map(p => norm(p.brand + p.name)));
  const count = Object.fromEntries(Object.values(categories).map(c => [c, base.filter(p => p.category === c).length]));
  for (const row of rows.sort((a,b) => (b.rating_count || 0) - (a.rating_count || 0))) {
    const category = categories[row.category], s = row.specs || {};
    if (!category || count[category] >= 50 || !(row.price_eur > 0) || !/^https:\/\/cdna\.pcpartpicker\.com\//.test(row.image_url || "")) continue;
    let name = row.name.replace(new RegExp("^" + row.brand.replace(/[.*+?^$()|[\]\\]/g, "\\$&") + "\\s+", "i"), "");
    const brand = row.brand.toUpperCase();
    if (category === "gpu") {
      if (!s.Chipset || !s.Memory || !s.Length || /mobile|integrated/i.test(s.Chipset)) continue;
      name = s.Chipset + " " + name + " " + s.Memory;
    }
    if (category === "storage") {
      if (s.Type !== "SSD" || !s.Capacity || !s.Interface || !/M\.2|SATA/i.test(s.Interface)) continue;
      name += " " + s.Capacity;
    }
    if (category === "cpu") {
      if (!/Ryzen [3579] [579]\d{3}|Core (i[3579]-(12|13|14)\d{3}|Ultra [579] \d{3})/i.test(name)) continue;
    }
    if (category === "motherboard" && !/^(AM4|AM5|LGA1700|LGA1851)$/i.test(s["Socket / CPU"] || "")) continue;
    if (category === "memory" && !/^DDR[45]-/i.test(s.Speed || "")) continue;
    if (category === "case" && !/ATX|Micro|Mini|ITX/i.test(s.Type || "")) continue;
    if (category === "powerSupply" && !number(s.Wattage)) continue;
    const key = norm(brand + name);
    if (used.has(key)) continue;
    const p = {id:category + "-p -" + row.source_id, category, categoryLabel:labels[category], brand, name,
      price:Math.round((row.price_eur || 0) * 1.1), currency:"USD", priceBasis:"EUR reference converted at 1.10 USD/EUR; not live",
      glyph:glyphs[category], badge:"SEÇENEK", watts:0, specs:[]};
    p.id = category + "-p-" + row.source_id;
    if (category === "cpu") {
      const socket = /Ultra/i.test(name) ? "LGA1851" : /Intel|Core i/i.test(name) ? "LGA1700" :
        /Ryzen [3579] 5\d{3}/i.test(name) ? "AM4" : "AM5";
      Object.assign(p, {socket, memoryType:socket === "AM4" ? "DDR4" : "DDR5", watts:number(s.TDP),
        specs:[s["Core Count"] + " Çekirdek", s["Performance Core Boost Clock"] || ""]});
    }
    if (category === "motherboard") {
      const socket = s["Socket / CPU"].toUpperCase(), formFactor = (s["Form Factor"] || "").replace(/Micro ATX/i,"mATX").replace(/Mini ITX/i,"ITX");
      if (!["ATX","mATX","ITX","EATX"].includes(formFactor)) continue;
      const memoryType = socket === "AM4" || /DDR4|D4/i.test(name) ? "DDR4" : "DDR5";
      Object.assign(p, {socket, memoryType, formFactor, supportedCpuSockets:[socket], supportedMemoryTypes:[memoryType],
        memorySlots:number(s["Memory Slots"]), maxMemoryCapacity:number(s["Memory Max"]), pcieX16Slots:1,
        supportedPcieInterfaces:["PCIe x16"], supportedStorageInterfaces:["M.2 NVMe","SATA"], sataPorts:4,
        requiredCpuPowerConnectors:1, requiresAtx24Pin:true, specs:[socket, memoryType + " · " + formFactor]});
    }
    if (category === "memory") {
      const memoryType = s.Speed.slice(0,4).toUpperCase(), capacity = number(name.match(/\d+\s*GB/i)?.[0]) || number(s.Modules) * number((s.Modules || "").split("x")[1]);
      if (!capacity) continue;
      Object.assign(p, {memoryType, capacity, modules:number(s.Modules) || 2, watts:8, specs:[capacity + " GB", s.Speed]});
    }
    if (category === "gpu") {
      const powerKey = Object.keys(gpuPower).find(k => s.Chipset.includes(k));
      Object.assign(p, {length:number(s.Length), watts:gpuPower[powerKey] || 0, needsVerification:true,
        specs:[s.Memory + " VRAM", s.Chipset], pcieInterface:"PCIe x16"});
    }
    if (category === "storage") {
      const sata = /SATA/i.test(s.Interface);
      Object.assign(p, {watts:5, storageInterface:sata ? "SATA" : "M.2 NVMe", requiresSataPower:sata,
        specs:[s.Capacity, s.Interface]});
    }
    if (category === "powerSupply") {
      const capacity = number(s.Wattage);
      Object.assign(p, {capacity, atx24Pin:true, needsVerification:true, specs:[s.Wattage, s["Efficiency Rating"] || ""],
        supports12V2x6:/PCIE5|ATX 3/i.test(name), cpuPowerConnectors:1});
    }
    if (category === "case") {
      const type = s.Type || "";
      const factors = /EATX/i.test(type) ? ["EATX","ATX","mATX","ITX"] : /Micro|mATX/i.test(type) ?
        ["mATX","ITX"] : /Mini.?ITX/i.test(type) ? ["ITX"] : ["ATX","mATX","ITX"];
      Object.assign(p, {supportedFormFactors:factors, needsVerification:true, specs:[type, s["Side Panel"] || ""]});
    }
    if (category === "cooler") {
      const radiatorSize = number(s["Radiator Size"]);
      Object.assign(p, {kind:radiatorSize ? "liquid" : "air", radiatorSize:radiatorSize || null, needsVerification:true,
        specs:[radiatorSize ? "Sıvı soğutma · " + radiatorSize + " mm" : "Hava soğutma"]});
    }
    products.push(p);
    images[p.id] = {imageUrl:row.image_url, pageUrl:row.url, sourceLabel:"PCPartPicker"};
    used.add(key);
    count[category]++;
  }
  if (Object.values(count).some(n => n !== 50)) throw new Error("Incomplete categories: " + JSON.stringify(count));
  const replacements = {"cpu-245k":"1e9e70d03e7edd0274691d5f49a34a50",
    "mb-b760":"bc0dae2e2b9ee30cfad6a2b8da8d8da3", "gpu-5050":"4801f8a610ec271e57ce976632af40de",
    "gpu-5070":"7221b486502c1d25055ea2c4178c77c9", "ssd-t500":"3fd5aee2fd8854d15ef3c81dcd9599f5",
    "case-north":"446880"};
  for (const [id, match] of Object.entries(replacements)) {
    const row = rows.find(p => p.source_id === match || p.image_url?.includes(match));
    if (row) images[id] = {imageUrl:row.image_url, pageUrl:row.url, sourceLabel:"PCPartPicker"};
  }
  fs.writeFileSync(path.join(dir, "catalog-expansion.js"), "window.PC_CATALOG.products.push(..." + JSON.stringify(products) + ");\n");
  fs.writeFileSync(path.join(dir, "product-images-extra.js"), "window.PC_PRODUCT_IMAGES_EXTRA = " + JSON.stringify(images) + ";\n");
  console.log(JSON.stringify(count));
}
load().then(rows => {
  if (process.argv.includes("--inspect")) {
    const seen = new Set();
    for (const p of rows) if (!seen.has(p.category)) {
      seen.add(p.category);
      console.log(p.category, p.name, JSON.stringify(p.specs));
    }
    return;
  }
  importRows(rows);
}).catch(e => { console.error(e); process.exitCode = 1; });
