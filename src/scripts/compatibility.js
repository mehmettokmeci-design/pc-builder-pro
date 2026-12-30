(() => {
  const valueExists = (value) => value !== undefined && value !== null && value !== "";
  const positive = (value) => Number.isFinite(Number(value)) && Number(value) > 0;
  const numeric = (value) => valueExists(value) && Number.isFinite(Number(value));
  const list = (item, plural, single) => Array.isArray(item?.[plural]) ? item[plural] : valueExists(item?.[single]) ? [item[single]] : [];
  const cpuSupportsMemory = (cpu, type) => !valueExists(type) || !valueExists(cpu?.memoryType) ||
    cpu.memoryType === type || (cpu.socket === "LGA1700" && ["DDR4", "DDR5"].includes(type));

  function checkCompatibility(build, catalog) {
    const selected = build?.parts || {};
    const items = window.PCBuilder.getChosenProducts(build, catalog);
    const by = Object.fromEntries(items.map((item) => [item.category, item]));
    const estimatedPower = items.reduce((sum, item) => sum + (Number(item.watts) || 0), 0);
    const issues = [];
    const powerFor = (parts) => Object.values(parts).reduce((sum, item) => sum + (Number(item?.watts) || 0), 0);

    function linksFit(parts, focusCategory) {
      const checks = (...categories) => !focusCategory || categories.includes(focusCategory);
      const { cpu, motherboard: board, memory, gpu, storage, powerSupply: psu, case: tower, cooler } = parts;
      if (checks("cpu", "motherboard") && cpu && board) {
        if (valueExists(cpu.socket) && valueExists(board.socket) && cpu.socket !== board.socket) return false;
        if (!cpuSupportsMemory(cpu, board.memoryType)) return false;
      }
      if (checks("memory", "motherboard") && memory && board) {
        if (valueExists(memory.memoryType) && valueExists(board.memoryType) && memory.memoryType !== board.memoryType) return false;
        if (numeric(board.memorySlots) && positive(memory.modules) && memory.modules > board.memorySlots) return false;
        if (numeric(board.maxMemoryCapacity) && positive(memory.capacity) && memory.capacity > board.maxMemoryCapacity) return false;
      }
      if (checks("motherboard", "case") && board && tower && valueExists(board.formFactor)) {
        const formats = list(tower, "supportedFormFactors", "formFactor");
        if (formats.length && !formats.includes(board.formFactor)) return false;
      }
      if (checks("gpu", "motherboard") && gpu && board) {
        const interfaces = list(board, "supportedPcieInterfaces", "pcieInterface");
        if (valueExists(gpu.pcieInterface) && interfaces.length && !interfaces.includes(gpu.pcieInterface)) return false;
        if (numeric(board.pcieX16Slots) && board.pcieX16Slots < 1) return false;
      }
      if (checks("gpu", "case") && gpu && tower && positive(gpu.length) && positive(tower.maxGpuLength) && gpu.length > tower.maxGpuLength) return false;
      if (checks("storage", "motherboard") && storage && board) {
        const interfaces = list(board, "supportedStorageInterfaces", "storageInterface");
        if (valueExists(storage.storageInterface) && interfaces.length && !interfaces.includes(storage.storageInterface)) return false;
        if (storage.storageInterface === "M.2 NVMe" && numeric(board.m2Slots) && board.m2Slots < 1) return false;
        if (storage.storageInterface === "SATA" && numeric(board.sataPorts) && board.sataPorts < 1) return false;
      }
      if (checks("storage", "powerSupply") && storage && psu && storage.requiresSataPower && numeric(psu.sataPowerConnectors) && psu.sataPowerConnectors < 1) return false;
      if (checks("cooler", "cpu") && cooler && cpu) {
        const sockets = list(cooler, "supportedSockets", "supportedSocket");
        if (valueExists(cpu.socket) && sockets.length && !sockets.includes(cpu.socket)) return false;
        if (positive(cooler.coolingCapacity) && positive(cpu.watts) && cooler.coolingCapacity < cpu.watts) return false;
      }
      if (checks("cooler", "case") && cooler && tower) {
        if (cooler.kind === "air" && positive(cooler.height) && positive(tower.maxAirCoolerHeight) && cooler.height > tower.maxAirCoolerHeight) return false;
        if (cooler.kind === "liquid" && positive(cooler.radiatorSize)) {
          const sizes = list(tower, "supportedRadiatorSizes", "supportedRadiatorSize");
          if (sizes.length && !sizes.includes(cooler.radiatorSize)) return false;
        }
      }
      if (checks("powerSupply", "cpu", "gpu", "motherboard", "memory", "storage", "cooler") && psu && positive(psu.capacity) && powerFor(parts) > psu.capacity) return false;
      if (checks("powerSupply", "gpu") && psu && gpu && numeric(psu.pcie8PinConnectors)) {
        const pciePins = Number(psu.pcie8PinConnectors) || 0;
        if (gpu.requires12V2x6 && !psu.supports12V2x6 && pciePins < 2) return false;
        if (positive(gpu.requiredPcie8PinConnectors) && pciePins < gpu.requiredPcie8PinConnectors && !(gpu.requires12V2x6 && psu.supports12V2x6)) return false;
      }
      if (checks("powerSupply", "motherboard") && psu && board && numeric(board.requiredCpuPowerConnectors) && numeric(psu.cpuPowerConnectors) && psu.cpuPowerConnectors < board.requiredCpuPowerConnectors) return false;
      if (checks("powerSupply", "motherboard") && psu && board && board.requiresAtx24Pin && !psu.atx24Pin) return false;
      if (checks("powerSupply", "storage") && psu && storage && storage.requiresSataPower && numeric(psu.sataPowerConnectors) && psu.sataPowerConnectors < 1) return false;
      return true;
    }

    function alternatives(category, predicate = () => true) {
      return catalog.products
        .filter((product) => product.category === category && product.id !== selected[category] && predicate(product))
        .filter((product) => linksFit({ ...by, [category]: product }, category))
        .sort((a, b) => a.price - b.price)
        .slice(0, 3)
        .map((product) => ({ category, id: product.id, name: product.name, price: product.price }));
    }
    function addIssue(message, suggestion, options = []) {
      const unique = [...new Map(options.map((option) => [`${option.category}:${option.id}`, option])).values()];
      issues.push({ message, suggestion, recommendations: unique, targetCategory: unique[0]?.category || null, productId: unique[0]?.id || null });
    }
    const motherboardOptions = (predicate = () => true) => alternatives("motherboard", predicate);
    const cpuOptions = (predicate = () => true) => alternatives("cpu", predicate);

    // İşlemci ↔ anakart soketi ve bellek standardı
    if (by.cpu && by.motherboard && valueExists(by.cpu.socket) && valueExists(by.motherboard.socket) && by.cpu.socket !== by.motherboard.socket) {
      const options = [
        ...motherboardOptions((item) => item.socket === by.cpu.socket && cpuSupportsMemory(by.cpu, item.memoryType)),
        ...cpuOptions((item) => item.socket === by.motherboard.socket && cpuSupportsMemory(item, by.motherboard.memoryType))
      ].slice(0, 3);
      addIssue(`${by.cpu.name} ile ${by.motherboard.name} farklı işlemci soketi kullanıyor.`, "Uyumlu işlemci veya anakart önerilerinden birini uygula.", options);
    }
    if (by.cpu && by.motherboard && !cpuSupportsMemory(by.cpu, by.motherboard.memoryType)) {
      addIssue("İşlemci ve anakartın bellek standardı eşleşmiyor.", "İşlemciyle uyumlu bir anakart seç.", motherboardOptions((item) => item.socket === by.cpu.socket && cpuSupportsMemory(by.cpu, item.memoryType)));
    }

    // Bellek ↔ anakart türü, yuva sayısı ve kapasite
    if (by.memory && by.motherboard) {
      const wrongType = valueExists(by.memory.memoryType) && valueExists(by.motherboard.memoryType) && by.memory.memoryType !== by.motherboard.memoryType;
      const tooManyModules = numeric(by.motherboard.memorySlots) && positive(by.memory.modules) && by.memory.modules > by.motherboard.memorySlots;
      const tooMuchMemory = numeric(by.motherboard.maxMemoryCapacity) && positive(by.memory.capacity) && by.memory.capacity > by.motherboard.maxMemoryCapacity;
      if (wrongType || tooManyModules || tooMuchMemory) {
        const options = [
          ...alternatives("memory", (item) => item.memoryType === by.motherboard.memoryType && (!numeric(by.motherboard.memorySlots) || !positive(item.modules) || item.modules <= by.motherboard.memorySlots) && (!numeric(by.motherboard.maxMemoryCapacity) || !positive(item.capacity) || item.capacity <= by.motherboard.maxMemoryCapacity)),
          ...motherboardOptions((item) => item.memoryType === by.memory.memoryType && (!numeric(item.memorySlots) || !positive(by.memory.modules) || by.memory.modules <= item.memorySlots) && (!numeric(item.maxMemoryCapacity) || !positive(by.memory.capacity) || by.memory.capacity <= item.maxMemoryCapacity))
        ].slice(0, 3);
        addIssue(`${by.memory.name}, seçilen anakartın bellek desteğiyle uyuşmuyor.`, "Uyumlu bellek veya anakart önerilerinden birini uygula.", options);
      }
    }

    // Anakart ↔ kasa biçimi
    if (by.case && by.motherboard && valueExists(by.motherboard.formFactor)) {
      const formats = list(by.case, "supportedFormFactors", "formFactor");
      if (formats.length && !formats.includes(by.motherboard.formFactor)) {
        addIssue(`${by.motherboard.formFactor} anakart seçilen kasaya sığmıyor.`, "Anakartı destekleyen bir kasa seç.", alternatives("case", (item) => list(item, "supportedFormFactors", "formFactor").includes(by.motherboard.formFactor)));
      }
    }

    // Ekran kartı ↔ PCIe yuvası, kasa boyu ve güç bağlantısı
    if (by.gpu && by.motherboard) {
      const interfaces = list(by.motherboard, "supportedPcieInterfaces", "pcieInterface");
      if (valueExists(by.gpu.pcieInterface) && interfaces.length && !interfaces.includes(by.gpu.pcieInterface)) {
        addIssue("Ekran kartının bağlantısı anakartta desteklenmiyor.", "Uygun PCIe yuvası olan anakart veya ekran kartı seç.", [
          ...motherboardOptions((item) => list(item, "supportedPcieInterfaces", "pcieInterface").includes(by.gpu.pcieInterface)),
          ...alternatives("gpu", (item) => list(by.motherboard, "supportedPcieInterfaces", "pcieInterface").includes(item.pcieInterface))
        ].slice(0, 3));
      }
    }
    if (by.gpu && by.case && positive(by.gpu.length) && positive(by.case.maxGpuLength) && by.gpu.length > by.case.maxGpuLength) {
      addIssue(`${by.gpu.name} (${by.gpu.length} mm) seçilen kasaya sığmıyor.`, "Ekran kartını destekleyen bir kasa veya daha kısa ekran kartı seç.", [
        ...alternatives("case", (item) => positive(item.maxGpuLength) && item.maxGpuLength >= by.gpu.length),
        ...alternatives("gpu", (item) => positive(item.length) && item.length <= by.case.maxGpuLength)
      ].slice(0, 3));
    }
    if (by.gpu && by.powerSupply && numeric(by.powerSupply.pcie8PinConnectors) &&
        (by.gpu.requires12V2x6 || positive(by.gpu.requiredPcie8PinConnectors))) {
      const pciePins = Number(by.powerSupply.pcie8PinConnectors) || 0;
      const hasPowerPlug = by.gpu.requires12V2x6
        ? by.powerSupply.supports12V2x6 || pciePins >= 2
        : pciePins >= (Number(by.gpu.requiredPcie8PinConnectors) || 0);
      if (!hasPowerPlug) {
        addIssue("Güç kaynağında ekran kartı için gereken güç kablosu yok.", "Ekran kartı bağlantısını destekleyen güç kaynağı veya ekran kartı seç.", [
          ...alternatives("powerSupply", (item) => item.supports12V2x6 || (Number(item.pcie8PinConnectors) || 0) >= (by.gpu.requires12V2x6 ? 2 : Number(by.gpu.requiredPcie8PinConnectors) || 0)),
          ...alternatives("gpu", (item) => item.requires12V2x6 ? by.powerSupply.supports12V2x6 || pciePins >= 2 : pciePins >= (Number(item.requiredPcie8PinConnectors) || 0))
        ].slice(0, 3));
      }
    }

    // Depolama ↔ anakart yuvası/arayüzü
    if (by.storage && by.motherboard) {
      const interfaces = list(by.motherboard, "supportedStorageInterfaces", "storageInterface");
      const interfaceMismatch = valueExists(by.storage.storageInterface) && interfaces.length && !interfaces.includes(by.storage.storageInterface);
      const noSlot = by.storage.storageInterface === "M.2 NVMe" && numeric(by.motherboard.m2Slots) && by.motherboard.m2Slots < 1 || by.storage.storageInterface === "SATA" && numeric(by.motherboard.sataPorts) && by.motherboard.sataPorts < 1;
      if (interfaceMismatch || noSlot) {
        addIssue(`${by.storage.name} depolama arayüzü anakartta desteklenmiyor.`, "Depolama sürücüsüyle aynı arayüzü destekleyen anakart veya sürücü seç.", [
          ...motherboardOptions((item) => list(item, "supportedStorageInterfaces", "storageInterface").includes(by.storage.storageInterface)),
          ...alternatives("storage", (item) => interfaces.includes(item.storageInterface))
        ].slice(0, 3));
      }
    }
    if (by.storage?.requiresSataPower && by.powerSupply && numeric(by.powerSupply.sataPowerConnectors) && by.powerSupply.sataPowerConnectors < 1) {
      addIssue("Güç kaynağında SATA sürücüsü için güç kablosu yok.", "SATA güç bağlantısı olan güç kaynağı veya M.2 NVMe sürücüsü seç.", [
        ...alternatives("powerSupply", (item) => numeric(item.sataPowerConnectors) && item.sataPowerConnectors >= 1),
        ...alternatives("storage", (item) => !item.requiresSataPower)
      ].slice(0, 3));
    }

    // Soğutucu ↔ işlemci soketi/gücü ve kasa boşluğu
    if (by.cooler && by.cpu) {
      const sockets = list(by.cooler, "supportedSockets", "supportedSocket");
      const socketMismatch = valueExists(by.cpu.socket) && sockets.length && !sockets.includes(by.cpu.socket);
      const underCapacity = positive(by.cooler.coolingCapacity) && positive(by.cpu.watts) && by.cooler.coolingCapacity < by.cpu.watts;
      if (socketMismatch || underCapacity) {
        const options = alternatives("cooler", (item) => list(item, "supportedSockets", "supportedSocket").includes(by.cpu.socket) && (!positive(item.coolingCapacity) || item.coolingCapacity >= by.cpu.watts));
        addIssue(`${by.cooler.name}, seçilen işlemciyle soket veya soğutma gücü açısından uyumlu değil.`, "İşlemcinin soketini ve gücünü destekleyen soğutucu seç.", options);
      }
    }
    if (by.cooler && by.case) {
      const tooTall = by.cooler.kind === "air" && positive(by.cooler.height) && positive(by.case.maxAirCoolerHeight) && by.cooler.height > by.case.maxAirCoolerHeight;
      const radiators = list(by.case, "supportedRadiatorSizes", "supportedRadiatorSize");
      const radiatorMismatch = by.cooler.kind === "liquid" && positive(by.cooler.radiatorSize) && radiators.length && !radiators.includes(by.cooler.radiatorSize);
      if (tooTall || radiatorMismatch) {
        addIssue("Seçilen soğutucu kasanın boşluğuna sığmıyor.", "Soğutucunun ölçüsünü destekleyen kasa veya soğutucu seç.", [
          ...alternatives("case", (item) => by.cooler.kind === "air" ? !positive(item.maxAirCoolerHeight) || item.maxAirCoolerHeight >= by.cooler.height : list(item, "supportedRadiatorSizes", "supportedRadiatorSize").includes(by.cooler.radiatorSize)),
          ...alternatives("cooler", (item) => item.kind === "air" ? !positive(by.case.maxAirCoolerHeight) || item.height <= by.case.maxAirCoolerHeight : list(by.case, "supportedRadiatorSizes", "supportedRadiatorSize").includes(item.radiatorSize))
        ].slice(0, 3));
      }
    }

    // Güç kaynağı ↔ toplam tüketim ve anakart CPU güç bağlantısı
    if (by.powerSupply && positive(by.powerSupply.capacity) && estimatedPower > by.powerSupply.capacity) {
      addIssue(`Sistem yaklaşık ${estimatedPower} W tüketiyor; ${by.powerSupply.capacity} W güç kaynağı yetmiyor.`, "Tüm sistem yükünü karşılayan güç kaynağı veya daha az güç tüketen ekran kartı önerilir.", [
        ...alternatives("powerSupply", (item) => item.capacity >= Math.ceil(estimatedPower * 1.1)),
        ...alternatives("gpu", (item) => estimatedPower - (by.gpu?.watts || 0) + item.watts <= by.powerSupply.capacity)
      ].slice(0, 3));
    }
    if (by.powerSupply && by.motherboard && numeric(by.motherboard.requiredCpuPowerConnectors) && numeric(by.powerSupply.cpuPowerConnectors) && by.powerSupply.cpuPowerConnectors < by.motherboard.requiredCpuPowerConnectors) {
      addIssue("Güç kaynağında anakart için gereken CPU güç kablosu yok.", "Uygun CPU güç kablosu bulunan güç kaynağı seç.", alternatives("powerSupply", (item) => item.cpuPowerConnectors >= by.motherboard.requiredCpuPowerConnectors));
    }
    if (by.powerSupply && by.motherboard?.requiresAtx24Pin && !by.powerSupply.atx24Pin) {
      addIssue("Güç kaynağı anakartın 24-pin ana güç bağlantısını sağlamıyor.", "ATX 24-pin bağlantısı bulunan güç kaynağı seç.", alternatives("powerSupply", (item) => item.atx24Pin));
    }

    const requiredCategories = catalog.categories.filter((item) => item.id !== "all");
    return { issues, complete: requiredCategories.every((item) => by[item.id]), estimatedPower,
      needsVerification: items.some(item => item.needsVerification) };
  }
  window.PCCompatibility = { checkCompatibility };
})();
