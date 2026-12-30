global.window = {};
require("../src/scripts/catalog.js");
require("../src/scripts/catalog-expansion.js");
require("../src/scripts/product-images.js");
require("../src/scripts/product-images-extra.js");
const images = {...window.PC_PRODUCT_IMAGES, ...window.PC_PRODUCT_IMAGES_EXTRA};
const queue = window.PC_CATALOG.products.slice();
const failed = [];
async function worker() {
  while (queue.length) {
    const p = queue.shift(), image = images[p.id];
    try {
      if (!image) throw new Error("missing");
      const r = await fetch(image.imageUrl, {signal:AbortSignal.timeout(12000)});
      const bytes = new Uint8Array(await r.arrayBuffer());
      const valid = r.ok && ((bytes[0] === 0xff && bytes[1] === 0xd8) ||
        (bytes[0] === 0x89 && bytes[1] === 0x50) || /^image\//i.test(r.headers.get("content-type") || ""));
      if (!valid) failed.push([p.id, r.status]);
    } catch (e) { failed.push([p.id, e.message]); }
  }
}
Promise.all(Array.from({length:16}, worker)).then(() => {
  console.log("Checked", window.PC_CATALOG.products.length, "unavailable from this environment", failed.length);
  console.log(JSON.stringify(failed));
});
