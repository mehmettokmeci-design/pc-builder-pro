(() => {
  const catalog = window.PC_CATALOG;
  if (!catalog) return;
  const icons = { cpu: "▦", motherboard: "▧", memory: "▤", gpu: "▰", storage: "▱", powerSupply: "ϟ", case: "▣", cooler: "❄" };
  const oldIds = { "gpu-9060": "gpu-9060xt", "ssd-990": "ssd-990-1tb", "ssd-sn770": "ssd-sn770-2tb", "case-air": "case-h6" };
  const money = { format: (value) => window.PCUI.money(value) };
  let activeCategory = "all";
  let searchTerm = "";
  const pageSize = 48;
  let visibleCount = pageSize;
  let budget = 1800;
  let threeScene = null;
  let selected = window.PCBuilder.createBuild().parts;
  const savedDraft = window.PCStorage.loadDraft();
  if (savedDraft && typeof savedDraft.parts === "object" && savedDraft.parts) {
    catalog.categories.filter((category) => category.id !== "all").forEach((category) => {
      const id = oldIds[savedDraft.parts[category.id]] || savedDraft.parts[category.id];
      if (catalog.products.find((product) => product.id === id)?.category === category.id) selected[category.id] = id;
    });
    if (Number.isFinite(savedDraft.budget) && savedDraft.budget > 0) budget = Math.round(savedDraft.budget);
  }
  const productImageRequests = new Map();
  let commonsRequestsInFlight = 0;
  const commonsRequestWaiters = [];
  const imageObserver = typeof IntersectionObserver === "function" ? new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      imageObserver.unobserve(entry.target);
      const image = entry.target.querySelector(".product-art__image");
      if (image) loadProductPhoto(image, image.__pcProduct);
    });
  }, { rootMargin: "420px 0px" }) : null;
  const $ = (selector) => document.querySelector(selector);
  const commonsApi = "https://commons.wikimedia.org/w/api.php";
  function plainText(value) {
    const node = document.createElement("textarea");
    node.innerHTML = String(value || "").replace(/<[^>]*>/g, " ");
    return node.value.replace(/\s+/g, " ").trim();
  }
  async function commonsPhoto(query) {
    if (commonsRequestsInFlight >= 4) await new Promise((resolve) => commonsRequestWaiters.push(resolve));
    commonsRequestsInFlight += 1;
    try {
    const params = new URLSearchParams({ action: "query", generator: "search", gsrnamespace: "6", gsrsearch: "filetype:bitmap " + query, gsrlimit: "5", prop: "imageinfo", iiprop: "url|extmetadata", iiurlwidth: "560", format: "json", origin: "*" });
    const response = await fetch(commonsApi + "?" + params.toString());
    if (!response.ok) throw new Error("Wikimedia Commons image search failed");
    const data = await response.json();
    return Object.values(data.query?.pages || {}).map((page) => {
      const info = page.imageinfo?.[0];
      if (!info?.thumburl || !/^https:\/\/[^/]*wikimedia\.org\//i.test(info.thumburl)) return null;
      const meta = info.extmetadata || {};
      return {
        imageUrl: info.thumburl,
        pageUrl: info.descriptionurl,
        title: plainText(page.title.replace(/^File:/, "")),
        author: plainText(meta.Artist?.value) || "Wikimedia Commons katkıcısı",
        license: plainText(meta.LicenseShortName?.value) || "Wikimedia Commons lisansı",
        licenseUrl: /^https:\/\//i.test(meta.LicenseUrl?.value || "") ? meta.LicenseUrl.value : "https://commons.wikimedia.org/",
        pageTitle: page.title
      };
    }).filter(Boolean);
    } finally {
      commonsRequestsInFlight -= 1;
      commonsRequestWaiters.shift()?.();
    }
  }
  async function commonsProductPhoto(product) {
    const queries = [
      '"' + product.brand + ' ' + product.name + '"',
      product.brand + ' "' + product.name + '"',
      '"' + product.name + '"'
    ];
    const nameTokens = (product.brand + " " + product.name).toLocaleLowerCase("en").match(/[a-z0-9]+/g) || [];
    const meaningful = nameTokens.filter((token) => token.length > 2 && !["the", "with", "for", "and", "rgb", "wifi"].includes(token));
    const modelTokens = (product.name.toLocaleLowerCase("en").match(/[a-z0-9]*\d[a-z0-9]*/g) || [])
      .filter((token) => token.length >= 2);
    const candidates = new Map();
    for (const query of queries) {
      const photos = await commonsPhoto(query).catch(() => []);
      photos.forEach((photo) => candidates.set(photo.pageTitle, photo));
      const exact = Array.from(candidates.values()).map((photo) => {
        const title = photo.title.toLocaleLowerCase("en").replace(/[^a-z0-9]+/g, " ").trim();
        const matched = meaningful.filter((token) => (" " + title + " ").includes(" " + token + " "));
        const hasModel = modelTokens.some((token) => (" " + title + " ").includes(" " + token + " "));
        return { photo, score: matched.length, exact: matched.length >= 2 && (modelTokens.length === 0 || hasModel) };
      }).filter((item) => item.exact).sort((a, b) => b.score - a.score);
      if (exact.length) return { ...exact[0].photo, exact: true };
    }
    return null;
  }
  function productPhoto(product) {
    const mappedPhoto = window.PC_PRODUCT_IMAGES_EXTRA?.[product.id] || window.PC_PRODUCT_IMAGES?.[product.id];
    if (mappedPhoto) return Promise.resolve({ ...mappedPhoto, author: "", license: "", licenseUrl: "", exact: true });
    if (!productImageRequests.has(product.id)) productImageRequests.set(product.id, commonsProductPhoto(product));
    return productImageRequests.get(product.id);
  }
  async function loadProductPhoto(image, product) {
    if (!product || !image.isConnected) return;
    try {
      const result = await productPhoto(product);
      const photo = result;
      if (!image.isConnected) return;
      if (!photo) {
        image.closest(".product-art")?.classList.add("product-art--photo-missing");
        return;
      }
      let shownPhoto = photo;
      image.alt = product.brand + " " + product.name + " ürün fotoğrafı";
      image.onload = () => {
        if (!image.isConnected) return;
        const art = image.closest(".product-art");
        art.classList.add("product-art--photo");
        const credit = document.createElement("span");
        credit.className = "product-art__credit";
        const source = document.createElement("a");
        source.className = "product-art__source";
        source.href = shownPhoto.pageUrl;
        source.target = "_blank";
        source.rel = "noreferrer";
        source.textContent = shownPhoto.sourceLabel ? "Fotoğraf kaynağı · " + shownPhoto.sourceLabel : "Ürün fotoğrafı · " + shownPhoto.author;
        source.title = "Fotoğraf kaynağını ve lisansını aç";
        credit.append(source);
        if (shownPhoto.licenseUrl && shownPhoto.license) {
          const license = document.createElement("a");
          license.href = shownPhoto.licenseUrl;
          license.target = "_blank";
          license.rel = "noreferrer";
          license.textContent = shownPhoto.license;
          license.title = "Fotoğraf lisansını aç";
          credit.append(document.createTextNode(" · "), license);
        }
        const oldSource = art.querySelector(".product-art__credit");
        oldSource?.remove();
        art.append(credit);
      };
      image.onerror = async () => {
        const art = image.closest(".product-art");
        if (shownPhoto.exact && !image.dataset.commonsFallbackAttempted) {
          image.dataset.commonsFallbackAttempted = "true";
          const fallback = await commonsProductPhoto(product);
          if (fallback && image.isConnected) {
            shownPhoto = fallback;
            image.alt = product.brand + " " + product.name + " Wikimedia Commons fotoğrafı";
            image.src = fallback.imageUrl;
            if (image.complete && image.naturalWidth) image.onload();
            return;
          }
        }
        art?.classList.remove("product-art--photo");
        art?.classList.add("product-art--photo-missing");
      };
      image.src = photo.imageUrl;
      if (image.complete && image.naturalWidth) image.onload();
    } catch {
      // Keep the component icon visible when an exact model photo is unavailable.
    }
  }
  function observeProductPhoto(image, product) {
    image.__pcProduct = product;
    if (imageObserver) imageObserver.observe(image.closest(".product-art"));
    else loadProductPhoto(image, product);
  }
  const productById = (id) => catalog.products.find((item) => item.id === id);
  function showToast(message) {
    window.PCUI.showToast(message);
  }
  function chosenProducts() {
    return window.PCBuilder.getChosenProducts({ parts: selected }, catalog);
  }
  function compatibility() {
    return window.PCCompatibility.checkCompatibility({ parts: selected }, catalog);
  }
  const desktopNodes = document.querySelectorAll(".desktop-only");
  function setDeviceMode(mode) {
    const laptopMode = mode === "laptop";
    desktopNodes.forEach((node) => { node.hidden = laptopMode; });
    $("#laptop-mode").hidden = !laptopMode;
    $("#mode-desktop").classList.toggle("mode-switch__button--active", !laptopMode);
    $("#mode-laptop").classList.toggle("mode-switch__button--active", laptopMode);
    $("#mode-desktop").setAttribute("aria-pressed", String(!laptopMode));
    $("#mode-laptop").setAttribute("aria-pressed", String(laptopMode));
  }
  $("#mode-desktop").addEventListener("click", () => setDeviceMode("desktop"));
  $("#mode-laptop").addEventListener("click", () => setDeviceMode("laptop"));
  function renderTabs() {
    const tabs = $("#category-tabs");
    tabs.replaceChildren();
    catalog.categories.forEach((category) => {
      const count = category.id === "all" ? catalog.products.length : catalog.products.filter((item) => item.category === category.id).length;
      const button = document.createElement("button");
      button.type = "button";
      button.className = "category-tab" + (activeCategory === category.id ? " category-tab--active" : "");
      button.setAttribute("role", "tab");
      button.setAttribute("aria-selected", String(activeCategory === category.id));
      button.innerHTML = category.label + "<span>" + String(count).padStart(2, "0") + "</span>";
      button.addEventListener("click", () => {
        activeCategory = category.id;
        visibleCount = pageSize;
        renderTabs();
        renderProducts();
      });
      tabs.append(button);
    });
  }
  function productCard(product) {
    const isSelected = selected[product.category] === product.id;
    const card = document.createElement("article");
    card.className = "product-card" + (isSelected ? " product-card--selected" : "");
    const art = document.createElement("div");
    art.className = "product-art product-art--" + product.category;
    art.innerHTML = '<span class="product-art__glyph" aria-hidden="true">' + product.glyph + '</span><span class="product-art__label">' + product.categoryLabel + "</span>";
    const photo = document.createElement("img");
    photo.className = "product-art__image";
    photo.loading = "lazy";
    photo.referrerPolicy = "no-referrer";
    photo.decoding = "async";
    photo.alt = product.brand + " " + product.name + " görseli yükleniyor";
    photo.__pcProduct = product;
    art.append(photo);
    const photoStatus = document.createElement("span");
    photoStatus.className = "product-art__photo-status";
    photoStatus.textContent = "Bu modelin fotoğrafı bulunamadı";
    art.append(photoStatus);
    const body = document.createElement("div");
    body.className = "product-card__body";
    const top = document.createElement("div");
    top.className = "product-card__topline";
    const brand = document.createElement("span");
    brand.className = "product-brand";
    brand.textContent = product.brand;
    const badge = document.createElement("span");
    badge.className = "product-badge" + (product.badge === "POPÜLER" ? " product-badge--popular" : "");
    badge.textContent = product.badge;
    top.append(brand, badge);
    const title = document.createElement("h3");
    title.textContent = product.name;
    const specs = document.createElement("div");
    specs.className = "product-specs";
    product.specs.forEach((spec) => {
      const tag = document.createElement("span");
      tag.textContent = spec;
      specs.append(tag);
    });
    const bottom = document.createElement("div");
    bottom.className = "product-card__bottom";
    const price = document.createElement("span");
    price.className = "product-price";
    price.textContent = "$" + money.format(product.price);
    const add = document.createElement("button");
    add.type = "button";
    add.className = "add-button" + (isSelected ? " add-button--active" : "");
    add.setAttribute("aria-label", product.name + (isSelected ? " seçimini kaldır" : " seç"));
    add.setAttribute("aria-pressed", String(isSelected));
    add.textContent = isSelected ? "✓" : "+";
    add.addEventListener("click", () => {
      if (selected[product.category] === product.id) window.PCBuilder.removePart({ parts: selected }, product.category);
      else window.PCBuilder.setPart({ parts: selected }, product.category, product.id);
      renderAll();
    });
    bottom.append(price, add);
    body.append(top, title, specs, bottom);
    card.append(art, body);
    return card;
  }
  function renderProducts() {
    const grid = $("#product-grid");
    const filtered = window.PCCatalogView.filter(catalog.products, activeCategory, searchTerm);
    grid.replaceChildren(...filtered.slice(0, visibleCount).map(productCard));
    grid.querySelectorAll(".product-art__image").forEach((image) => {
      observeProductPhoto(image, image.__pcProduct);
    });
    $("#empty-results").hidden = filtered.length > 0;
    $("#catalog-more").hidden = filtered.length <= visibleCount;
    $("#catalog-load-more").textContent = "Daha fazla göster (" + Math.min(visibleCount, filtered.length) + " / " + filtered.length + ")";
    $("#catalog-count").textContent = String(filtered.length).padStart(2, "0");
  }
  function renderSelected() {
    const container = $("#selected-parts");
    container.replaceChildren();
    catalog.categories.filter((item) => item.id !== "all").forEach((category) => {
      const product = productById(selected[category.id]);
      const slot = document.createElement("div");
      slot.className = "part-slot" + (product ? " part-slot--filled" : "");
      const icon = document.createElement("span");
      icon.className = "part-slot__icon";
      icon.textContent = icons[category.id];
      const copy = document.createElement("div");
      copy.className = "part-slot__copy";
      const label = document.createElement("div");
      label.className = "part-slot__label";
      label.textContent = category.label.toLocaleUpperCase("tr-TR");
      const name = document.createElement("div");
      name.className = "part-slot__name";
      name.textContent = product ? product.name : "Henüz seçilmedi";
      copy.append(label, name);
      slot.append(icon, copy);
      if (product) {
        const price = document.createElement("span");
        price.className = "part-slot__price";
        price.textContent = "$" + money.format(product.price);
        slot.append(price);
      }
      container.append(slot);
    });
  }
  function escapeHtml(value) {
    return window.PCUI.escapeHtml(value);
  }
  function shortPartName(product, fallback) {
    return window.PCUI.shortPartName(product, fallback);
  }
  function renderPreview() {
    const items = chosenProducts();
    threeScene?.updateScene(items);
    const byCategory = {};
    items.forEach((item) => { byCategory[item.category] = item; });
    const state = compatibility();
    const selectedCase = byCategory.case;
    const gpu = byCategory.gpu;
    const cooler = byCategory.cooler;
    let theme = "";
    if (gpu && /AMD|SAPPHIRE|XFX/i.test(gpu.brand + " " + gpu.name)) theme = " pc-tower--red";
    else if (gpu) theme = " pc-tower--green";
    const style = selectedCase ? (selectedCase.previewStyle || "standard") : "unselected";
    const coolerType = cooler && /liquid|kraken/i.test(cooler.name) ? "liquid" : "air";
    const tower = '<div class="pc-tower pc-tower--' + style + theme + '">' +
      '<div class="pc-tower__top"></div>' +
      '<div class="pc-tower__glass">' +
        '<div class="motherboard-shape' + (byCategory.motherboard ? "" : " motherboard-shape--empty") + '">' +
          '<span class="board-brand">' + escapeHtml(byCategory.motherboard ? byCategory.motherboard.brand : "ANAKART") + '</span>' +
          '<span class="board-chip' + (byCategory.cpu ? "" : " board-chip--empty") + '">' + escapeHtml(shortPartName(byCategory.cpu, "CPU")) + '</span>' +
          '<span class="board-slot board-slot--one' + (byCategory.memory ? "" : " ram-slot--empty") + '"></span>' +
          '<span class="board-slot board-slot--two' + (byCategory.memory ? "" : " ram-slot--empty") + '"></span>' +
          '<span class="board-slot board-slot--three ram-slot--empty"></span>' +
          '<span class="board-line"></span>' +
          '<span class="cooler-visual' + (cooler ? " cooler-visual--" + coolerType : " cooler-visual--empty") + '">' + escapeHtml(cooler ? (coolerType === "liquid" ? "AIO" : "AIR") : "COOL") + '</span>' +
        '</div>' +
        '<div class="fan fan--one"><i></i></div><div class="fan fan--two"><i></i></div><div class="fan fan--three"><i></i></div>' +
        '<div class="gpu-shape' + (gpu ? "" : " gpu-shape--empty") + '"><span>' + escapeHtml(shortPartName(gpu, "GPU")) + '</span></div>' +
      '</div>' +
      '<div class="pc-tower__front"><span class="front-line"></span><span class="front-line"></span><span class="front-line"></span><span class="front-logo">◈</span></div>' +
      '<div class="pc-tower__base"></div>' +
    '</div>';
    const realPhoto = '<figure class="real-build-photo">' +
      '<img class="real-build-photo__image" src="https://thumb.wikimedia.org/wikipedia/commons/thumb/b/bd/2025_Wn%C4%99trze_komputera_PC.jpg/960px-2025_Wn%C4%99trze_komputera_PC.jpg" alt="Cam yan panelli kasanın içindeki gerçek bilgisayar parçaları" loading="lazy" referrerpolicy="no-referrer">' +
      '<figcaption>Gerçek sistem fotoğrafı · <a href="https://commons.wikimedia.org/wiki/File:2025_Wn%C4%99trze_komputera_PC.jpg" target="_blank" rel="noreferrer">Jacek Halicki / Wikimedia Commons</a> · <a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noreferrer">CC BY-SA 4.0</a></figcaption>' +
      '</figure><div class="real-build-photo__fallback" hidden>' + tower + '</div>';
    [$("#case-artwork"), $("#large-case-artwork")].forEach((host) => {
      host.innerHTML = realPhoto;
      const image = host.querySelector(".real-build-photo__image");
      image.addEventListener("error", () => {
        host.querySelector(".real-build-photo").hidden = true;
        host.querySelector(".real-build-photo__fallback").hidden = false;
      }, { once: true });
    });
    const caseName = selectedCase ? selectedCase.name : "Kasa seçilmedi";
    $("#preview-case-name").textContent = caseName;
    let caption = items.length + " / 8 parça görünümde";
    if (state.complete && state.issues.length === 0) caption = state.needsVerification ? "Sistem tamamlandı · Ölçüleri doğrula" : "Sistem tamamlandı · Uyumlu";
    else if (state.issues.length) caption = "Uyumluluk uyarısını kontrol et";
    $("#preview-caption").textContent = caption;
    $("#preview-dialog-title").textContent = selectedCase ? selectedCase.name : "Örnek kasa görünümü";
    $("#preview-dialog-status").textContent = caption + (gpu ? " · " + gpu.name : "");
    const accent = theme.includes("red") ? "#ff866f" : theme.includes("green") ? "#a9ce6a" : "#a9ce6a";
    document.querySelectorAll(".pc-stage, .preview-dialog__scene").forEach((scene) => scene.style.setProperty("--preview-accent", accent));
  }
  function renderAdvice(issues) {
    const panel = $("#compat-advice");
    const list = $("#compat-advice-list");
    panel.hidden = issues.length === 0;
    list.replaceChildren();
    issues.forEach((issue) => {
      const row = document.createElement("article");
      row.className = "compat-advice__item";
      const message = document.createElement("p");
      message.className = "compat-advice__message";
      message.textContent = issue.message;
      const suggestion = document.createElement("p");
      suggestion.className = "compat-advice__suggestion";
      suggestion.textContent = issue.suggestion;
      row.append(message);
      const recommendationList = issue.recommendations?.length
        ? issue.recommendations
        : issue.productId && issue.targetCategory ? [{ category: issue.targetCategory, id: issue.productId, name: "Önerilen parça" }] : [];
      if (recommendationList.length) {
        const actions = document.createElement("div");
        actions.className = "compat-advice__recommendations";
        recommendationList.forEach((recommendation) => {
          const apply = document.createElement("button");
          apply.type = "button";
          apply.className = "compat-advice__apply";
          const categoryLabel = catalog.categories.find((category) => category.id === recommendation.category)?.label || "Parça";
          apply.textContent = `${categoryLabel}: ${recommendation.name}` + (recommendation.price ? ` · $${money.format(recommendation.price)}` : "");
          apply.setAttribute("aria-label", `${categoryLabel}: ${recommendation.name} önerisini uygula`);
          apply.addEventListener("click", () => {
            window.PCBuilder.setPart({ parts: selected }, recommendation.category, recommendation.id);
            activeCategory = recommendation.category;
            renderTabs();
            renderAll();
            showToast("Uyumlu parça önerisi uygulandı.");
          });
          actions.append(apply);
        });
        row.append(suggestion, actions);
      } else {
        row.append(suggestion);
      }
      list.append(row);
    });
  }
  function renderSummary() {
    const buildSummary = window.PCBuilder.getSummary({ parts: selected }, catalog);
    const items = buildSummary.products;
    const state = compatibility();
    const total = buildSummary.total;
    const percent = budget > 0 ? Math.round((total / budget) * 100) : 0;
    const allCount = catalog.categories.length - 1;
    const status = $("#compatibility-status");
    status.classList.toggle("compat-pill--warning", state.issues.length > 0);
    let statusText = "Parçalarını bekliyor";
    let summaryText = "Kontrol bekliyor";
    if (state.issues.length) { statusText = "Eşleşmeyen parçalar"; summaryText = "Öneri var"; }
    else if (state.complete && state.needsVerification) { statusText = "Ek doğrulama gerekli"; summaryText = "Doğrula"; }
    else if (state.complete) { statusText = "Sistem uyumlu"; summaryText = "Uyumlu"; }
    else if (items.length) { statusText = "Parça seçimi sürüyor"; summaryText = "Kısmi kontrol"; }
    $("#compatibility-label").textContent = statusText;
    $("#compat-summary").textContent = state.issues.length ? "SORUN VAR" : state.complete ? (state.needsVerification ? "DOĞRULA" : "UYUMLU") : "BEKLENİYOR";
    $("#summary-compat").textContent = summaryText;
    $("#summary-compat").classList.toggle("summary-compat--warning", state.issues.length > 0);
    renderAdvice(state.issues);
    $("#total-price").textContent = money.format(total);
    $("#parts-count").textContent = items.length + " / " + allCount;
    $("#power-total").innerHTML = items.length ? state.estimatedPower + " <small>W</small>" : "— <small>W</small>";
    $("#summary-power").textContent = items.length ? state.estimatedPower + " W" : "— W";
    $("#progress-label").textContent = items.length + " / " + allCount + " PARÇA";
    $("#progress-bar").style.width = (items.length / allCount * 100) + "%";
    $("#budget-bar").style.width = Math.min(percent, 100) + "%";
    $("#budget-used").textContent = "Bütçenin %" + percent + "'ı kullanıldı";
    $("#budget-button").innerHTML = "$" + money.format(budget) + " <span>✎</span>";
    $("#budget-left").textContent = total > budget ? "$" + money.format(total - budget) + " aşıldı" : "$" + money.format(budget - total) + " kaldı";
  }
  function renderSaved() {
    const saved = window.PCStorage.listBuilds();
    const list = $("#saved-list");
    list.replaceChildren();
    $("#saved-count").textContent = String(saved.length);
    $("#saved-total").textContent = saved.length ? saved.length + " SİSTEM" : "Henüz kayıt yok";
    if (!saved.length) {
      const empty = document.createElement("div");
      empty.className = "saved-empty";
      empty.innerHTML = "<span>＋</span><p>Hazırladığın sistemi kaydettiğinde burada göreceksin.</p>";
      list.append(empty);
      return;
    }
    saved.forEach((entry) => {
      const card = document.createElement("article");
      card.className = "saved-build";
      const top = document.createElement("div");
      top.className = "saved-build__top";
      const title = document.createElement("strong");
      title.textContent = entry.name;
      const price = document.createElement("span");
      price.className = "saved-build__price";
      const normalizedParts = Object.fromEntries(Object.entries(entry.parts || {}).map(([category, id]) => [category, oldIds[id] || id]));
      const currentSummary = window.PCBuilder.getSummary({ parts: normalizedParts }, catalog);
      price.textContent = "$" + money.format(currentSummary.total);
      top.append(title, price);
      const meta = document.createElement("p");
      meta.className = "saved-build__meta";
      meta.textContent = currentSummary.count + " parça · " + new Date(entry.createdAt).toLocaleDateString("tr-TR");
      const actions = document.createElement("div");
      actions.className = "saved-build__actions";
      const load = document.createElement("button");
      load.type = "button";
      load.textContent = "Sistemi yükle";
      load.addEventListener("click", () => {
        const stored = window.PCStorage.loadBuild(entry.id) || entry;
        const validParts = Object.entries(stored.parts || {}).map(([category, id]) => [category, oldIds[id] || id])
          .filter(([category, id]) => productById(id)?.category === category);
        selected = window.PCBuilder.createBuild(Object.fromEntries(validParts)).parts;
        renderAll();
        $("#builder").scrollIntoView({ behavior: "smooth" });
        showToast(entry.name + " yüklendi.");
      });
      const remove = document.createElement("button");
      remove.type = "button";
      remove.textContent = "Sil";
      remove.addEventListener("click", () => {
        if (!window.PCStorage.deleteBuild(entry.id)) { showToast("Kayıt silinemedi."); return; }
        renderSaved();
        showToast("Kayıt silindi.");
      });
      actions.append(load, remove);
      card.append(top, meta, actions);
      list.append(card);
    });
  }
  function renderAll() {
    window.PCStorage.saveDraft({ parts: { ...selected }, budget, updatedAt: new Date().toISOString() });
    renderProducts();
    renderSelected();
    renderSummary();
    renderPreview();
    renderSaved();
  }
  function saveBuild() {
    const buildSummary = window.PCBuilder.getSummary({ parts: selected }, catalog);
    const items = buildSummary.products;
    if (!items.length) { showToast("Önce katalogdan birkaç parça seç."); return; }
    const total = buildSummary.total;
    const nextNumber = Math.max(0, ...window.PCStorage.listBuilds().map(entry =>
      Number(String(entry.name || "").match(/^Sistem (\d+)$/)?.[1]) || 0)) + 1;
    const saved = window.PCStorage.saveBuild({
      name: "Sistem " + String(nextNumber).padStart(2, "0"),
      currency: "USD",
      parts: { ...selected },
      total,
      count: items.length,
      createdAt: new Date().toISOString()
    });
    if (!saved) { showToast("Tarayıcıda kayıt açılamadı."); return; }
    renderSaved();
    showToast("Sistemin bu tarayıcıya kaydedildi.");
  }
  $("#catalog-search").addEventListener("input", (event) => {
    searchTerm = event.target.value.trim();
    visibleCount = pageSize;
    renderProducts();
  });
  $("#catalog-load-more").addEventListener("click", () => {
    visibleCount += pageSize;
    renderProducts();
  });
  $("#save-build").addEventListener("click", saveBuild);
  $("#save-build-secondary").addEventListener("click", saveBuild);
  $("#preview-open").addEventListener("click", () => $("#preview-dialog").showModal());
  $("#preview-close").addEventListener("click", () => $("#preview-dialog").close());
  $("#preview-dialog").addEventListener("click", (event) => {
    if (event.target === event.currentTarget) event.currentTarget.close();
  });
  function setPreviewMode(mode) {
    const is3D = mode === "3d";
    $("#preview-scene-2d").hidden = is3D;
    $("#preview-scene-3d").hidden = !is3D;
    $("#preview-mode-2d").setAttribute("aria-pressed", String(!is3D));
    $("#preview-mode-3d").setAttribute("aria-pressed", String(is3D));
    $("#preview-mode-reset").hidden = !is3D;
    if (is3D) {
      if (!threeScene) {
        try { threeScene = window.PCThreeScene.createScene($("#three-stage")); }
        catch (error) { $("#three-stage").textContent = "3D görünüm başlatılamadı. 2D maketi kullanabilirsin."; }
      }
      threeScene?.updateScene(chosenProducts());
    }
  }
  $("#preview-mode-2d").addEventListener("click", () => setPreviewMode("2d"));
  $("#preview-mode-3d").addEventListener("click", () => setPreviewMode("3d"));
  $("#preview-mode-reset").addEventListener("click", () => threeScene?.reset());
  $("#clear-build").addEventListener("click", () => {
    selected = window.PCBuilder.createBuild().parts;
    renderAll();
    showToast("Sistem taslağı sıfırlandı.");
  });
  $("#budget-button").addEventListener("click", () => {
    const answer = window.prompt("Hedef bütçeni ABD doları olarak yaz:", String(budget));
    if (answer === null) return;
    const nextBudget = Number(answer.replace(/[^0-9]/g, ""));
    if (!Number.isFinite(nextBudget) || nextBudget < 1) { showToast("Geçerli bir bütçe gir."); return; }
    budget = nextBudget;
    window.PCStorage.saveDraft({ parts: { ...selected }, budget, updatedAt: new Date().toISOString() });
    renderSummary();
  });
  $("#menu-toggle").addEventListener("click", (event) => {
    const button = event.currentTarget;
    const open = button.getAttribute("aria-expanded") === "true";
    button.setAttribute("aria-expanded", String(!open));
    $(".topnav").classList.toggle("topnav--open", !open);
  });
  document.querySelectorAll(".topnav a").forEach((link) => link.addEventListener("click", () => {
    $(".topnav").classList.remove("topnav--open");
    $("#menu-toggle").setAttribute("aria-expanded", "false");
  }));
  document.addEventListener("keydown", (event) => {
    if (event.key === "/" && document.activeElement.tagName !== "INPUT") {
      event.preventDefault();
      $("#catalog-search").focus();
    }
    if (event.key === "Escape") $("#catalog-search").blur();
  });
  renderTabs();
  renderAll();
})();
