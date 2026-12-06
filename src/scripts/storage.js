(() => {
  const KEY = "pc-builder-pro:v1";
  const api = {
    listBuilds() {
      try {
        const value = JSON.parse(localStorage.getItem(KEY) || "[]");
        return Array.isArray(value) ? value.filter((item) => item && typeof item === "object") : [];
      } catch { return []; }
    },
    writeBuilds(builds) {
      try { localStorage.setItem(KEY, JSON.stringify(builds)); return true; }
      catch { return false; }
    },
    saveBuild(build) {
      const builds = api.listBuilds();
      const entry = { id: String(Date.now()), createdAt: new Date().toISOString(), ...build };
      builds.unshift(entry);
      return api.writeBuilds(builds) ? entry : null;
    },
    loadBuild(id) { return api.listBuilds().find((item) => item.id === id) || null; },
    deleteBuild(id) { return api.writeBuilds(api.listBuilds().filter((item) => item.id !== id)); }
  };
  window.PCStorage = api;
})();
