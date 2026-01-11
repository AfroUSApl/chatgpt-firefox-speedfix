const api = (typeof browser !== "undefined") ? browser : chrome;

async function ensureDefaults() {
  const defaults = { enabled: true, keepExpanded: 40, hideOlder: true };
  const current = await api.storage.local.get(Object.keys(defaults));

  // Only fill missing values, do not overwrite user preferences
  const merged = { ...defaults, ...current };
  await api.storage.local.set(merged);
}

api.runtime.onInstalled.addListener(() => {
  ensureDefaults().catch(() => {});
});

// Some Firefox builds won’t fire onInstalled reliably for temporary reloads,
// so also do it on startup.
if (api.runtime.onStartup) {
  api.runtime.onStartup.addListener(() => {
    ensureDefaults().catch(() => {});
  });
}

// And do it immediately when background loads
ensureDefaults().catch(() => {});

api.runtime.onMessage.addListener((msg) => {
  if (msg && msg.type === "GET_SETTINGS") {
    // Return a promise (supported in Firefox MV2)
    return api.storage.local.get(["enabled", "keepExpanded", "hideOlder"]).then((s) => ({
      enabled: s.enabled !== false,
      keepExpanded: Number(s.keepExpanded) || 40,
      hideOlder: s.hideOlder !== false
    }));
  }
});

