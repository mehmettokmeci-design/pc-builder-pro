(() => {
  const timers = new WeakMap();
  const api = {
    showToast(message, selector = "#toast") {
      const toast = document.querySelector(selector);
      if (!toast) return;
      toast.textContent = message;
      toast.classList.add("toast--visible");
      clearTimeout(timers.get(toast));
      timers.set(toast, setTimeout(() => toast.classList.remove("toast--visible"), 2400));
    },
    escapeHtml(value) {
      return String(value).replace(/[&<>"']/g, (character) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[character]);
    },
    shortPartName(product, fallback) {
      if (!product) return fallback || "SEÇİLMEDİ";
      return product.name.replace("GeForce ", "").replace("Radeon ", "").replace("Ryzen ", "R").replace("Core Ultra ", "U").slice(0, 18);
    },
    money(value) { return new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 }).format(Number(value) || 0); }
  };
  window.PCUI = api;
})();
