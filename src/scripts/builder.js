(() => {
  const api = {
    createBuild(parts = {}) { return { parts: { ...parts } }; },
    setPart(build, category, productId) {
      if (!build || !category || !productId) return build;
      build.parts[category] = productId;
      return build;
    },
    removePart(build, category) {
      if (build && category) delete build.parts[category];
      return build;
    },
    getChosenProducts(build, catalog) {
      return Object.values(build?.parts || {}).map((id) => catalog.products.find((item) => item.id === id)).filter(Boolean);
    },
    getSummary(build, catalog) {
      const products = api.getChosenProducts(build, catalog);
      return { products, count: products.length, total: products.reduce((sum, item) => sum + (Number(item.price) || 0), 0), estimatedPower: products.reduce((sum, item) => sum + (Number(item.watts) || 0), 0) };
    }
  };
  window.PCBuilder = api;
})();
