const assert = require("node:assert/strict");
global.window = {};
for (const file of ["catalog", "catalog-expansion", "catalog-view", "builder", "compatibility"]) {
  require("../src/scripts/" + file + ".js");
}
const { PC_CATALOG: catalog, PCCatalogView: view, PCCompatibility: compatibility } = window;
assert.equal(catalog.products.length, 400);
assert.equal(new Set(catalog.products.map(p => p.id)).size, 400);
for (const category of catalog.categories.slice(1)) {
  assert.equal(view.filter(catalog.products, category.id, "").length, 50, category.id);
}
assert.ok(view.filter(catalog.products, "cpu", "intel").some(p => p.brand === "INTEL"));
assert.ok(view.filter(catalog.products, "gpu", "rtx 5070").length > 0);
assert.equal(view.filter(catalog.products, "cpu", "bulunmayanxyz").length, 0);
const check = parts => compatibility.checkCompatibility({ parts }, catalog);
assert.equal(check({cpu:"cpu-7600", motherboard:"mb-b650"}).issues.length, 0);
assert.ok(check({cpu:"cpu-7600", motherboard:"mb-b760"}).issues.length > 0);
assert.ok(check({memory:"ram-32", motherboard:"mb-a620m"}).issues.length === 0);
const unknownPsu = catalog.products.find(p => p.category === "powerSupply" && p.needsVerification);
if (unknownPsu) {
  const state = check({gpu:"gpu-5070", powerSupply:unknownPsu.id});
  assert.ok(!state.issues.some(i => i.message.includes("gereken güç kablosu yok")));
  assert.equal(state.needsVerification, true);
}
console.log("Katalog, arama ve uyumluluk kontrolleri geçti.");
