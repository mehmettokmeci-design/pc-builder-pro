(() => {
  const KEY = "pc-builder-pro:v1";
  const DRAFT_KEY = "pc-builder-pro:draft:v1";
  const api = {
    loadDraft() {
      try {
        const value = JSON.parse(localStorage.getItem(DRAFT_KEY) || "null");
        return value && typeof value === "object" ? value : null;
      } catch { return null; }
    },
    saveDraft(draft) {
      try { localStorage.setItem(DRAFT_KEY, JSON.stringify(draft)); return true; }
      catch { return false; }
    },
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
