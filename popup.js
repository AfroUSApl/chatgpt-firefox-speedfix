const api = (typeof browser !== "undefined") ? browser : chrome;

async function getActiveTab() {
  const tabs = await api.tabs.query({ active: true, currentWindow: true });
  return tabs[0];
}

async function load() {
  const data = await api.storage.local.get(["enabled", "keepExpanded", "hideOlder"]);

  const enabled = (data.enabled !== false);                 // default true
  const keepExpanded = Number(data.keepExpanded) || 40;     // default 40
  const hideOlder = (data.hideOlder !== false);             // default true

  document.getElementById("enabled").checked = enabled;
  document.getElementById("keepExpanded").value = keepExpanded;
  document.getElementById("hideOlder").checked = hideOlder;
}

async function apply() {
  const enabled = document.getElementById("enabled").checked;
  const keepExpanded = Math.max(3, Math.min(200, Number(document.getElementById("keepExpanded").value || 40)));
  const hideOlder = document.getElementById("hideOlder").checked;

  await api.storage.local.set({ enabled, keepExpanded, hideOlder });

  const tab = await getActiveTab();
  if (tab && tab.id) {
    api.tabs.sendMessage(tab.id, { type: "APPLY_SETTINGS" }).catch(() => {});
  }
  window.close();
}

document.getElementById("apply").addEventListener("click", apply);
load().catch(console.error);

