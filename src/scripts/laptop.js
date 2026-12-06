(() => {
  const brands = ["MSI", "Lenovo", "HP", "Dell"];
  const series = [
    { id: "work", label: "İş / Okul", base: 700 },
    { id: "creator", label: "Performans", base: 1050 },
    { id: "gaming", label: "Oyun", base: 1300 }
  ];
  const components = [
    { id: "cpu", label: "İşlemci", choices: [["r5", "Ryzen 5 sınıfı", 0], ["i5", "Core i5 sınıfı", 50], ["r7", "Ryzen 7 sınıfı", 160], ["u7", "Core Ultra 7 sınıfı", 240]] },
    { id: "gpu", label: "Ekran kartı", choices: [["igpu", "Dahili grafik", 0], ["rtx4050", "GeForce RTX 4050 sınıfı", 300], ["rtx4060", "GeForce RTX 4060 sınıfı", 500]] },
    { id: "ram", label: "Bellek", choices: [["16gb", "16 GB", 0], ["32gb", "32 GB", 120]] },
    { id: "ssd", label: "Depolama", choices: [["512gb", "512 GB SSD", 0], ["1tb", "1 TB SSD", 100], ["2tb", "2 TB SSD", 220]] },
    { id: "display", label: "Ekran", choices: [["fhd", "Full HD sınıfı", 0], ["qhd", "QHD yüksek yenileme sınıfı", 170], ["oled", "OLED ekran sınıfı", 300]] }
  ];
  const key = "pc-builder-pro:laptop:v1";
  const state = { brand: "MSI", series: "gaming", parts: { cpu: "r5", gpu: "rtx4050", ram: "16gb", ssd: "512gb", display: "fhd" } };
  try {
    const draft = JSON.parse(localStorage.getItem(key + ":draft") || "null");
    if (draft && brands.includes(draft.brand) && series.some((item) => item.id === draft.series)) {
      state.brand = draft.brand;
      state.series = draft.series;
      components.forEach((component) => {
        if (component.choices.some((choice) => choice[0] === draft.parts?.[component.id])) state.parts[component.id] = draft.parts[component.id];
      });
    }
  } catch { /* Bozuk taslak yerine varsayılan yapılandırmayı kullan. */ }
  const $ = (selector) => document.querySelector(selector);
  const money = (value) => new Intl.NumberFormat("tr-TR").format(value);
  const choiceFor = (component, id) => component.choices.find((choice) => choice[0] === id) || component.choices[0];
  function total() {
    return series.find((item) => item.id === state.series).base + (state.brand === "MSI" ? 50 : 0) + components.reduce((sum, component) => sum + choiceFor(component, state.parts[component.id])[2], 0);
  }
  function renderBrands() {
    const container = $("#laptop-brands");
    container.replaceChildren();
    brands.forEach((brand) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "laptop-brand" + (state.brand === brand ? " laptop-brand--active" : "");
      button.textContent = brand;
      button.setAttribute("aria-pressed", String(state.brand === brand));
      button.addEventListener("click", () => { state.brand = brand; render(); saveDraft(); });
      container.append(button);
    });
  }
  function renderSeries() {
    const select = $("#laptop-series");
    select.replaceChildren(...series.map((item) => {
      const option = document.createElement("option");
      option.value = item.id; option.textContent = item.label;
      option.selected = item.id === state.series;
      return option;
    }));
  }
  function renderOptions() {
    const container = $("#laptop-options");
    container.replaceChildren();
    components.forEach((component) => {
      const label = document.createElement("label");
      label.className = "laptop-option";
      const title = document.createElement("span"); title.textContent = component.label;
      const select = document.createElement("select"); select.setAttribute("aria-label", component.label);
      component.choices.forEach(([id, name, price]) => {
        const option = document.createElement("option");
        option.value = id; option.textContent = name + (price ? " · +$" + money(price) : " · dahil");
        option.selected = state.parts[component.id] === id;
        select.append(option);
      });
      select.addEventListener("change", () => { state.parts[component.id] = select.value; renderTotal(); saveDraft(); });
      label.append(title, select); container.append(label);
    });
  }
  function renderTotal() { $("#laptop-price").textContent = money(total()); }
  function saveDraft() {
    try { localStorage.setItem(key + ":draft", JSON.stringify({ brand: state.brand, series: state.series, parts: state.parts })); }
    catch { window.PCUI.showToast("Laptop taslağı otomatik saklanamadı."); }
  }
  function savedTotal(entry) {
    const savedSeries = series.find((item) => item.id === entry.series || item.label === entry.series);
    if (!savedSeries) return Number(entry.total) || 0;
    return savedSeries.base + (entry.brand === "MSI" ? 50 : 0) + components.reduce((sum, component) => sum + choiceFor(component, entry.parts?.[component.id])[2], 0);
  }
  function listSaved() {
    try { const entries = JSON.parse(localStorage.getItem(key) || "[]"); return Array.isArray(entries) ? entries : []; }
    catch { return []; }
  }
  function loadEntry(entry) {
    const savedSeries = series.find((item) => item.id === entry.series || item.label === entry.series);
    if (!brands.includes(entry.brand) || !savedSeries || !entry.parts || typeof entry.parts !== "object") {
      window.PCUI.showToast("Bu laptop taslağı açılamadı.");
      return;
    }
    state.brand = entry.brand;
    state.series = savedSeries.id;
    components.forEach((component) => {
      const savedId = entry.parts[component.id];
      if (component.choices.some((choice) => choice[0] === savedId)) state.parts[component.id] = savedId;
    });
    render();
    saveDraft();
    window.PCUI.showToast("Laptop taslağı yüklendi.");
  }
  function renderSaved() {
    const container = $("#laptop-saved");
    container.replaceChildren();
    const entries = listSaved();
    if (!entries.length) { const note = document.createElement("p"); note.textContent = "Henüz kayıtlı laptop taslağı yok."; container.append(note); return; }
    entries.forEach((entry) => {
      const row = document.createElement("article"); row.className = "laptop-saved__item";
      const title = document.createElement("strong"); title.textContent = entry.brand + " · " + entry.series;
      const details = document.createElement("span"); details.textContent = "$" + money(savedTotal(entry)) + " · " + entry.partsSummary;
      const load = document.createElement("button"); load.type = "button"; load.textContent = "Taslağı yükle";
      load.addEventListener("click", () => loadEntry(entry));
      const remove = document.createElement("button"); remove.type = "button"; remove.textContent = "Sil";
      remove.addEventListener("click", () => {
        try { localStorage.setItem(key, JSON.stringify(listSaved().filter((saved) => saved.id !== entry.id))); renderSaved(); }
        catch { window.PCUI.showToast("Laptop taslağı silinemedi."); }
      });
      row.append(title, details, load, remove); container.append(row);
    });
  }
  function render() { renderBrands(); renderSeries(); renderOptions(); renderTotal(); }
  $("#laptop-series").addEventListener("change", (event) => { state.series = event.target.value; renderTotal(); saveDraft(); });
  $("#laptop-save").addEventListener("click", () => {
    const entries = listSaved();
    const partsSummary = components.map((component) => choiceFor(component, state.parts[component.id])[1]).join(" · ");
    entries.unshift({ id: String(Date.now()), brand: state.brand, series: series.find((item) => item.id === state.series).label, parts: { ...state.parts }, partsSummary, total: total(), currency: "USD" });
    try { localStorage.setItem(key, JSON.stringify(entries)); renderSaved(); window.PCUI.showToast("Laptop taslağı kaydedildi."); }
    catch { window.PCUI.showToast("Laptop taslağı tarayıcıya kaydedilemedi."); }
  });
  saveDraft();
  render(); renderSaved();
})();
