(() => {
  function normalize(value) {
    return String(value || "").toLocaleLowerCase("tr-TR").replace(/ı/g, "i")
      .normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, " ").trim();
  }
  function filter(products, category, query) {
    const terms = normalize(query).split(/\s+/).filter(Boolean);
    return products.filter(product => {
      if (category !== "all" && product.category !== category) return false;
      const text = normalize([product.brand, product.name, product.categoryLabel, ...(product.specs || [])].join(" "));
      return terms.every(term => text.includes(term));
    });
  }
  window.PCCatalogView = { normalize, filter };
})();
