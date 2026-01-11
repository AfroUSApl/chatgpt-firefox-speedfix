(() => {
  "use strict";

  // ✅ Wrapper: works on Firefox + Chromium APIs
  const api = (typeof browser !== "undefined") ? browser : chrome;

  let settings = { enabled: true, keepExpanded: 40, hideOlder: true };

  // --- tune ---
  const APPLY_DEBOUNCE_MS = 150;
  const PERIODIC_MS = 1500;

  function $(sel, root = document) { return root.querySelector(sel); }
  function $all(sel, root = document) { return Array.from(root.querySelectorAll(sel)); }

  function getTurnNodes() {
    const main = $("main");
    if (!main) return [];

    // Prefer articles for stability
    let turns = $all("article", main);
    if (turns.length >= 6) return turns;

    // fallback heuristic
    turns = $all("section, div", main)
      .filter(el => el instanceof HTMLElement)
      .filter(el => (el.innerText || "").trim().length > 80)
      .filter(el => el.getBoundingClientRect().height > 80);

    // de-nest duplicates
    const pruned = [];
    for (const el of turns) {
      if (pruned.some(p => p.contains(el))) continue;
      pruned.push(el);
    }
    return pruned;
  }

  function ensureTopButton(turnEl) {
    if (!(turnEl instanceof HTMLElement)) return;

    let btn = turnEl.querySelector(":scope > button.cg-speedfix-btn");
    if (btn) return;

    btn = document.createElement("button");
    btn.className = "cg-speedfix-btn";
    btn.type = "button";
    btn.textContent = "Collapse";
    btn.style.cssText = `
      float: right;
      margin: 6px 6px 6px 10px;
      padding: 4px 8px;
      font-size: 12px;
      border-radius: 10px;
      border: 1px solid rgba(127,127,127,0.35);
      background: rgba(127,127,127,0.12);
      cursor: pointer;
      user-select: none;
      display: inline-block;
    `;

    btn.addEventListener("click", () => {
      const isHidden = turnEl.dataset.cgHidden === "1";
      if (isHidden) showTurn(turnEl);
      else hideOrCollapseTurn(turnEl);
    });

    turnEl.prepend(btn);
  }

  function ensurePlaceholder(turnEl) {
    let ph = turnEl.previousElementSibling;
    if (ph && ph.classList && ph.classList.contains("cg-speedfix-ph")) return ph;

    ph = document.createElement("div");
    ph.className = "cg-speedfix-ph";
    ph.style.cssText = `
      display: none;
      padding: 8px 10px;
      margin: 6px 0;
      border-radius: 10px;
      border: 1px dashed rgba(127,127,127,0.35);
      background: rgba(127,127,127,0.08);
      font-size: 12px;
      line-height: 1.2;
      cursor: pointer;
      user-select: none;
    `;
    ph.textContent = "Collapsed message — click to expand";

    ph.addEventListener("click", () => showTurn(turnEl));

    // Insert placeholder immediately before the turn
    turnEl.parentNode.insertBefore(ph, turnEl);
    return ph;
  }

  function setButtonText(turnEl, text) {
    const btn = turnEl.querySelector(":scope > button.cg-speedfix-btn");
    if (btn) btn.textContent = text;
  }

  function hideTurn(turnEl) {
    const ph = ensurePlaceholder(turnEl);
    ph.style.display = "block";
    turnEl.style.display = "none";
    turnEl.dataset.cgHidden = "1";
    setButtonText(turnEl, "Expand");
  }

  function showTurn(turnEl) {
    const ph = ensurePlaceholder(turnEl);
    ph.style.display = "none";
    turnEl.style.display = "";
    turnEl.dataset.cgHidden = "0";
    setButtonText(turnEl, "Collapse");
  }

  // “Collapse” mode (still visible, just shortened)
  function collapseTurn(turnEl) {
    if (!turnEl.dataset.cgOrigMaxH) {
      turnEl.dataset.cgOrigMaxH = turnEl.style.maxHeight || "";
      turnEl.dataset.cgOrigOverflow = turnEl.style.overflow || "";
      turnEl.dataset.cgOrigMask = turnEl.style.maskImage || "";
      turnEl.dataset.cgOrigWebkitMask = turnEl.style.webkitMaskImage || "";
    }
    turnEl.style.maxHeight = "140px";
    turnEl.style.overflow = "hidden";
    turnEl.style.maskImage = "linear-gradient(to bottom, black 75%, transparent 100%)";
    turnEl.style.webkitMaskImage = "linear-gradient(to bottom, black 75%, transparent 100%)";
    turnEl.dataset.cgCollapsed = "1";
    setButtonText(turnEl, "Expand");
  }

  function expandTurn(turnEl) {
    turnEl.style.maxHeight = turnEl.dataset.cgOrigMaxH || "";
    turnEl.style.overflow = turnEl.dataset.cgOrigOverflow || "";
    turnEl.style.maskImage = turnEl.dataset.cgOrigMask || "";
    turnEl.style.webkitMaskImage = turnEl.dataset.cgOrigWebkitMask || "";
    turnEl.dataset.cgCollapsed = "0";
    setButtonText(turnEl, "Collapse");
  }

  function hideOrCollapseTurn(turnEl) {
    if (settings.hideOlder) hideTurn(turnEl);
    else collapseTurn(turnEl);
  }

  async function loadSettings() {
    // ✅ use api wrapper here
    const resp = await api.runtime.sendMessage({ type: "GET_SETTINGS" }).catch(() => null);

    if (resp) {
      settings.enabled = !!resp.enabled;
      settings.keepExpanded = Number(resp.keepExpanded) || 40;
      settings.hideOlder = (resp.hideOlder !== undefined) ? !!resp.hideOlder : true;
      return;
    }

    // If background messaging fails for any reason, fall back to stored values
    const stored = await api.storage.local.get(["enabled", "keepExpanded", "hideOlder"]).catch(() => ({}));
    settings.enabled = (stored.enabled !== false);
    settings.keepExpanded = Number(stored.keepExpanded) || 40;
    settings.hideOlder = (stored.hideOlder !== false);
  }

  let applyTimer = null;

  function apply() {
    if (!settings.enabled) return;

    const turns = getTurnNodes();
    if (!turns.length) return;

    turns.forEach(t => ensureTopButton(t));

    const total = turns.length;
    const keep = Math.max(3, Math.min(200, Number(settings.keepExpanded) || 40));
    const cutoff = Math.max(0, total - keep);

    turns.forEach((t, idx) => {
      ensurePlaceholder(t);

      if (idx < cutoff) {
        if (settings.hideOlder) {
          if (t.dataset.cgHidden !== "1") hideTurn(t);
        } else {
          if (t.dataset.cgHidden === "1") showTurn(t);
          if (t.dataset.cgCollapsed !== "1") collapseTurn(t);
        }
      } else {
        if (t.dataset.cgHidden === "1") showTurn(t);
        expandTurn(t);
      }
    });
  }

  function scheduleApply() {
    if (applyTimer) return;
    applyTimer = setTimeout(() => {
      applyTimer = null;
      apply();
    }, APPLY_DEBOUNCE_MS);
  }

  // ✅ use api wrapper here too
  api.runtime.onMessage.addListener(async (msg) => {
    if (msg && msg.type === "APPLY_SETTINGS") {
      await loadSettings();
      apply();
    }
  });

  (async function init() {
    const style = document.createElement("style");
    style.textContent = `
      html { scroll-behavior: auto !important; }
      * { transition-duration: 0.01ms !important; animation-duration: 0.01ms !important; }
    `;
    document.documentElement.appendChild(style);

    await loadSettings();

    const start = Date.now();
    const wait = setInterval(() => {
      if ($("main")) {
        clearInterval(wait);
        apply();

        const obs = new MutationObserver(() => scheduleApply());
        obs.observe(document.body, { childList: true, subtree: true });

        setInterval(() => apply(), PERIODIC_MS);
      } else if (Date.now() - start > 15000) {
        clearInterval(wait);
      }
    }, 300);
  })();
})();
const keep = Math.max(5, Math.min(200, Number(settings.keepExpanded) || 40));
