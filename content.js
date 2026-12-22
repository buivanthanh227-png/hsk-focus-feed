(() => {
  "use strict";
  if (window.__HSK_FOCUS_FEED_INITIALIZED__) return;
  window.__HSK_FOCUS_FEED_INITIALIZED__ = true;
  const utils = window.HSKFocusUtils;
  const STORAGE_DEFAULTS = { enabled: false, sources: [] };
  const SIDEBAR_ID = "hsk-focus-sidebar";
  const STYLE_ID = "hsk-focus-styles";
  const HIDDEN_ATTR = "data-hsk-focus-hidden";
  const SECTION_HIDDEN_ATTR = "data-hsk-focus-section-hidden";
  const RAIL_HIDDEN_ATTR = "data-hsk-focus-rail-hidden";
  const LABELS = new Set(["sponsored", "được tài trợ", "được quảng cáo", "suggested for you", "gợi ý cho bạn", "bài viết được đề xuất"]);
  const SECTION_LABELS = new Set(["stories", "tin", "reels", "reels và video ngắn", "video ngắn"]);
  let observer = null;
  let currentState = { enabled: false, sources: [] };
  let scheduled = false;
  let lastUrl = location.href;
  let sidebarCollapsed = window.matchMedia("(max-width: 700px)").matches;
  let sidebarSearchQuery = "";
  let sidebarFilter = "all";
  const pendingRoots = new Set();
  const normalize = (value) => String(value || "").replace(/\s+/g, " ").trim().toLocaleLowerCase("vi");

  function ensureStyles() {
    if (document.getElementById(STYLE_ID)) return;
    const link = document.createElement("link");
    link.id = STYLE_ID;
    link.rel = "stylesheet";
    link.href = chrome.runtime.getURL("styles.css");
    (document.head || document.documentElement).appendChild(link);
  }
  function removeStyles() { document.getElementById(STYLE_ID)?.remove(); }
  function clearOwnedMarks() {
    [HIDDEN_ATTR, SECTION_HIDDEN_ATTR, RAIL_HIDDEN_ATTR].forEach((attribute) => {
      document.querySelectorAll("[" + attribute + "]").forEach((element) => element.removeAttribute(attribute));
    });
  }
  function createButton(label, active, onClick, extraClass = "") {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "hsk-nav-btn" + (active ? " is-active" : "") + (extraClass ? " " + extraClass : "");
    button.textContent = label;
    button.addEventListener("click", onClick);
    return button;
  }
  function renderSidebar() {
    document.getElementById(SIDEBAR_ID)?.remove();
    if (!currentState.enabled || !document.body) return;
    const aside = document.createElement("aside");
    aside.id = SIDEBAR_ID;
    aside.setAttribute("aria-label", "HSK Focus Feed");
    aside.classList.toggle("is-collapsed", sidebarCollapsed);
    const header = document.createElement("div");
    header.className = "hsk-sidebar-header";
    const title = document.createElement("div");
    title.className = "hsk-sidebar-heading";
    title.textContent = "HSK Focus Feed";
    const collapse = document.createElement("button");
    collapse.type = "button";
    collapse.className = "hsk-collapse-btn";
    collapse.textContent = sidebarCollapsed ? "Mở" : "Thu gọn";
    collapse.setAttribute("aria-expanded", String(!sidebarCollapsed));
    collapse.setAttribute("aria-label", sidebarCollapsed ? "Mở danh sách nguồn" : "Thu gọn danh sách nguồn");
    collapse.addEventListener("click", () => {
      sidebarCollapsed = !sidebarCollapsed;
      aside.classList.toggle("is-collapsed", sidebarCollapsed);
      collapse.textContent = sidebarCollapsed ? "Mở" : "Thu gọn";
      collapse.setAttribute("aria-expanded", String(!sidebarCollapsed));
      collapse.setAttribute("aria-label", sidebarCollapsed ? "Mở danh sách nguồn" : "Thu gọn danh sách nguồn");
    });
    header.append(title, collapse);
    aside.appendChild(header);
    const body = document.createElement("div");
    body.className = "hsk-sidebar-body";
    const search = document.createElement("input");
    search.className = "hsk-sidebar-search";
    search.type = "search";
    search.placeholder = "Tìm nhóm hoặc Fanpage...";
    search.setAttribute("aria-label", "Tìm nguồn Facebook");
    search.value = sidebarSearchQuery;
    body.appendChild(search);
    const filterBar = document.createElement("div");
    filterBar.className = "hsk-filter-bar";
    const list = document.createElement("div");
    list.className = "hsk-source-list";
    let activeFilter = sidebarFilter;
    const filterButtons = [];
    [["all", "Tất cả"], ["group", "Nhóm"], ["page", "Fanpage"], ["favorite", "★ Yêu thích"]].forEach(([key, label]) => {
      const button = createButton(label, key === activeFilter, () => {
        activeFilter = key;
        filterButtons.forEach(({ key: itemKey, button: itemButton }) => itemButton.classList.toggle("is-active", itemKey === activeFilter));
        renderSources();
      });
      filterButtons.push({ key, button });
      filterBar.appendChild(button);
    });
    body.append(filterBar, list);
    aside.append(body);
    function renderSources() {
      list.replaceChildren();
      const sources = utils.sanitizeSources(currentState.sources);
      const query = normalize(search.value);
      const visible = sources.filter((source) => {
        const matchesSearch = normalize(source.name).includes(query);
        const matchesFilter = activeFilter === "all" || (activeFilter === "favorite" && source.favorite) || source.type === activeFilter;
        return matchesSearch && matchesFilter;
      });
      if (!visible.length) {
        const empty = document.createElement("div");
        empty.className = "hsk-empty";
        empty.textContent = sources.length ? "Không có nguồn phù hợp." : "Thêm nhóm và Fanpage trong Popup của tiện ích.";
        list.appendChild(empty);
        return;
      }
      visible.forEach((source) => {
        const button = createButton((source.favorite ? "★ " : "") + (source.type === "page" ? "Trang: " : "Nhóm: ") + source.name,
          location.href.replace(/\/+$/, "") === source.url.replace(/\/+$/, ""), () => { location.href = source.url; });
        button.title = source.url;
        list.appendChild(button);
      });
    }
    search.addEventListener("input", () => {
      sidebarSearchQuery = search.value;
      renderSources();
    });
    renderSources();
    document.body.appendChild(aside);
  }
  function elementsWithin(root, selector) {
    if (!root || (root.nodeType !== Node.ELEMENT_NODE && root.nodeType !== Node.DOCUMENT_NODE)) return [];
    const elements = [];
    if (root.nodeType === Node.ELEMENT_NODE && root.matches(selector)) elements.push(root);
    if (root.querySelectorAll) elements.push(...root.querySelectorAll(selector));
    return elements;
  }
  function getArticleCandidates(root) {
    const candidates = new Set(elementsWithin(root, '[role="article"]'));
    if (root.nodeType === Node.ELEMENT_NODE) {
      const parentArticle = root.closest('[role="article"]');
      if (parentArticle) candidates.add(parentArticle);
    }
    return [...candidates].filter((article) =>
      !article.closest("#" + SIDEBAR_ID) &&
      (!article.parentElement || article.parentElement.closest('[role="article"]') === null)
    );
  }
  function hasExplicitNoiseLabel(article) {
    // Only inspect the post's own semantic header, never nested comments/body text.
    for (const header of article.querySelectorAll("header, [role='banner']")) {
      if (header.closest('[role="article"]') !== article) continue;
      for (const node of header.querySelectorAll("span, div")) {
        if (node.closest('[role="article"]') !== article || node.children.length > 2) continue;
        const text = normalize(node.textContent);
        if (text && text.length <= 90 && LABELS.has(text)) return true;
      }
    }
    return false;
  }
  function findStandaloneSections(root) {
    const found = new Set();
    for (const heading of elementsWithin(root, "h1, h2, h3, [role='heading']")) {
      if (!SECTION_LABELS.has(normalize(heading.textContent))) continue;
      let section = heading;
      for (let level = 0; level < 4 && section.parentElement; level++) {
        section = section.parentElement;
        if (!section.matches("section, [role='region']")) continue;
        const textLength = (section.textContent || "").length;
        if (textLength > 15000 || section.childElementCount > 50 ||
          section.matches('[role="feed"], main') || section.querySelector('[role="feed"]') ||
          section.closest("#" + SIDEBAR_ID)) break;
        found.add(section);
        break;
      }
    }
    return [...found];
  }
  function applyFocusFilters(root = document) {
    elementsWithin(root, "[" + SECTION_HIDDEN_ATTR + "]").forEach((section) => section.removeAttribute(SECTION_HIDDEN_ATTR));
    elementsWithin(root, "[" + RAIL_HIDDEN_ATTR + "]").forEach((rail) => rail.removeAttribute(RAIL_HIDDEN_ATTR));
    getArticleCandidates(root).forEach((article) => {
      if (hasExplicitNoiseLabel(article)) article.setAttribute(HIDDEN_ATTR, "1");
      else article.removeAttribute(HIDDEN_ATTR);
    });
    findStandaloneSections(root).forEach((section) => section.setAttribute(SECTION_HIDDEN_ATTR, "1"));
    elementsWithin(root, '[data-pagelet="RightRail"], [data-pagelet="FeedRightRail"]')
      .forEach((rail) => rail.setAttribute(RAIL_HIDDEN_ATTR, "1"));
  }
  function scheduleFilters(records) {
    for (const record of records) {
      const target = record.target.nodeType === Node.ELEMENT_NODE ? record.target : record.target.parentElement;
      if (target?.closest("#" + SIDEBAR_ID)) continue;
      const targetArticle = target?.closest('[role="article"]');
      if (targetArticle) pendingRoots.add(targetArticle);
      record.addedNodes.forEach((node) => {
        if (node.nodeType !== Node.ELEMENT_NODE || node.id === SIDEBAR_ID || node.closest("#" + SIDEBAR_ID)) return;
        pendingRoots.add(node);
      });
    }
    if (scheduled || !pendingRoots.size || !currentState.enabled) return;
    scheduled = true;
    requestAnimationFrame(() => {
      scheduled = false;
      if (!currentState.enabled) { pendingRoots.clear(); return; }
      const roots = [...pendingRoots];
      pendingRoots.clear();
      roots.filter((node) => !roots.some((other) => other !== node && other.contains(node)))
        .forEach((root) => applyFocusFilters(root));
    });
  }
  function stopFocus() {
    if (observer) { observer.disconnect(); observer = null; }
    pendingRoots.clear();
    document.documentElement.removeAttribute("data-hsk-focus");
    document.getElementById(SIDEBAR_ID)?.remove();
    clearOwnedMarks();
    removeStyles();
  }
  function startFocus() {
    if (!document.body) return;
    document.documentElement.setAttribute("data-hsk-focus", "on");
    ensureStyles();
    renderSidebar();
    applyFocusFilters(document);
    if (!observer) {
      observer = new MutationObserver((records) => {
        if (location.href !== lastUrl) {
          lastUrl = location.href;
          renderSidebar();
          applyFocusFilters(document);
        } else scheduleFilters(records);
      });
      observer.observe(document.body, { childList: true, subtree: true });
    }
  }
  function applyState(state) {
    currentState = utils.sanitizeState(state);
    if (currentState.enabled) startFocus();
    else stopFocus();
  }
  function syncState() {
    chrome.storage.local.get(STORAGE_DEFAULTS, (state) => {
      if (chrome.runtime.lastError) applyState(STORAGE_DEFAULTS);
      else applyState(state);
    });
  }
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area === "local" && (changes.enabled || changes.sources)) syncState();
  });
  window.addEventListener("pageshow", syncState);
  syncState();
})();