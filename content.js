(() => {
  "use strict";
  const utils = window.HSKFocusUtils;
  const filterRules = window.HSKFocusFilterRules;
  if (!utils || !filterRules) {
    console.error("[HSK Focus Feed] Required scripts did not load; focus mode was not started.");
    return;
  }
  if (window.__HSK_FOCUS_FEED_INITIALIZED__) return;
  window.__HSK_FOCUS_FEED_INITIALIZED__ = true;
  const STORAGE_DEFAULTS = { enabled: false, sources: [] };
  const SIDEBAR_ID = "hsk-focus-sidebar";
  const HIDDEN_ATTR = "data-hsk-focus-hidden";
  const SECTION_HIDDEN_ATTR = "data-hsk-focus-section-hidden";
  const RAIL_HIDDEN_ATTR = "data-hsk-focus-rail-hidden";
  const SOURCE_HIDDEN_ATTR = "data-hsk-focus-source-hidden";
  let observer = null;
  let currentState = { enabled: false, sources: [] };
  let scheduled = false;
  let lastUrl = location.href;
  let sidebarCollapsed = window.matchMedia("(max-width: 700px)").matches;
  let sidebarSearchQuery = "";
  let sidebarFilter = "all";
  const pendingRoots = new Set();
  const normalize = (value) => String(value || "").replace(/\s+/g, " ").trim().toLocaleLowerCase("vi");

  function clearOwnedMarks() {
    [HIDDEN_ATTR, SECTION_HIDDEN_ATTR, RAIL_HIDDEN_ATTR, SOURCE_HIDDEN_ATTR].forEach((attribute) => {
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
  function sourcePath(url) {
    try {
      const parsed = new URL(url, location.origin);
      return parsed.pathname.replace(/\/+$/, "") || "/";
    } catch { return ""; }
  }
  function articleHasAllowedSource(article) {
    const sources = utils.sanitizeSources(currentState.sources);
    if (!sources.length) return false;

    // Facebook may expose the source as a canonical URL, profile.php ID,
    // or a source-name link whose destination differs from the saved vanity URL.
    return [...article.querySelectorAll("a[href]")].some((anchor) =>
      filterRules.matchesAllowedSourceLink(
        anchor.getAttribute("href"),
        sources,
        anchor.innerText || anchor.getAttribute("aria-label") || anchor.textContent
      )
    );
  }
  function applySourceAllowlist(root = document) {
    const articles = getArticleCandidates(root);
    let allowed = 0;
    articles.forEach((article) => {
      if (articleHasAllowedSource(article)) {
        allowed += 1;
        article.removeAttribute(SOURCE_HIDDEN_ATTR);
      } else {
        article.setAttribute(SOURCE_HIDDEN_ATTR, "1");
      }
    });
    const status = document.querySelector("#" + SIDEBAR_ID + " .hsk-filter-status");
    if (status) {
      status.textContent = articles.length
        ? "Đã nhận diện " + articles.length + " bài · giữ lại " + allowed
        : "Chưa nhận diện được khung bài đăng Facebook";
      status.dataset.detected = String(articles.length);
      status.dataset.allowed = String(allowed);
    }
    return { detected: articles.length, allowed };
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
        sidebarFilter = key;
        filterButtons.forEach(({ key: itemKey, button: itemButton }) => itemButton.classList.toggle("is-active", itemKey === activeFilter));
        renderSources();
      });
      filterButtons.push({ key, button });
      filterBar.appendChild(button);
    });
    body.append(filterBar, list);
    const filterStatus = document.createElement("div");
    filterStatus.className = "hsk-filter-status";
    filterStatus.setAttribute("role", "status");
    filterStatus.textContent = "Đang khởi tạo bộ lọc...";
    body.appendChild(filterStatus);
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
          location.href.replace(/\/+$/, "") === source.url.replace(/\/+$/, ""), () => { window.open(source.url, "_blank", "noopener,noreferrer"); });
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
  const ARTICLE_SELECTOR = [
    '[role="article"]',
    '[data-pagelet^="FeedUnit_"]',
    '[data-pagelet^="FeedUnit"]',
    '[data-testid="fbfeed_story"]'
  ].join(", ");

  function getArticleCandidates(root) {
    const candidates = new Set(elementsWithin(root, ARTICLE_SELECTOR));
    if (root.nodeType === Node.ELEMENT_NODE) {
      const parentArticle = root.closest(ARTICLE_SELECTOR);
      if (parentArticle) candidates.add(parentArticle);
    }
    // Prefer the outermost feed unit when Facebook nests an accessible article
    // inside it; never treat a child comment/article as a separate feed post.
    return [...candidates].filter((article) =>
      !article.closest("#" + SIDEBAR_ID) &&
      (!article.parentElement || !article.parentElement.closest(ARTICLE_SELECTOR))
    );
  }
  function hasExplicitNoiseLabel(article) {
    // Chỉ xét nhãn span ngắn ở lớp metadata sát header; bỏ qua comment và nội dung lồng sâu.
    for (const header of article.querySelectorAll("header, [role='banner']")) {
      if (header.closest('[role="article"]') !== article) continue;
      for (const node of header.querySelectorAll("span")) {
        if (node.closest('[role="article"]') !== article) continue;
        if (node.closest("[role='comment'], [data-testid*='comment']")) continue;
        let ancestor = node;
        let depth = 0;
        while (ancestor && ancestor !== header) { depth += 1; ancestor = ancestor.parentElement; }
        if (ancestor !== header) continue;
        if (filterRules.isNoiseLabelCandidate({ tagName: node.tagName, childElementCount: node.children.length, depth, text: node.textContent })) return true;
      }
    }
    return false;
  }
  function findStandaloneSections(root) {
    const found = new Set();
    for (const heading of elementsWithin(root, "h1, h2, h3, [role='heading']")) {
      const label = filterRules.normalizeLabel(heading.textContent);
      let section = heading;
      for (let level = 0; level < 4 && section.parentElement; level++) {
        section = section.parentElement;
        if (!section.matches("section, [role='region']")) continue;
        if (section.closest("#" + SIDEBAR_ID)) break;
        const safe = filterRules.isSafeSectionCandidate({
          label, tagName: section.tagName, role: section.getAttribute("role"),
          childElementCount: section.childElementCount, textLength: (section.textContent || "").length,
          hasFeed: section.matches('[role="feed"], main') || Boolean(section.querySelector('[role="feed"], main')),
          articleCount: section.querySelectorAll('article, [role="article"]').length
        });
        if (safe) found.add(section);
        break;
      }
    }
    return [...found];
  }
  function applyFocusFilters(root = document) {
    const safeSections = new Set(findStandaloneSections(root));
    elementsWithin(root, "[" + SECTION_HIDDEN_ATTR + "]").forEach((section) => {
      if (!safeSections.has(section)) section.removeAttribute(SECTION_HIDDEN_ATTR);
    });
    const safeRails = new Set(elementsWithin(root, '[data-pagelet="RightRail"], [data-pagelet="FeedRightRail"]'));
    elementsWithin(root, "[" + RAIL_HIDDEN_ATTR + "]").forEach((rail) => {
      if (!safeRails.has(rail)) rail.removeAttribute(RAIL_HIDDEN_ATTR);
    });
    getArticleCandidates(root).forEach((article) => {
      if (hasExplicitNoiseLabel(article)) article.setAttribute(HIDDEN_ATTR, "1");
      else article.removeAttribute(HIDDEN_ATTR);
    });
    applySourceAllowlist(root);
    safeSections.forEach((section) => section.setAttribute(SECTION_HIDDEN_ATTR, "1"));
    safeRails.forEach((rail) => rail.setAttribute(RAIL_HIDDEN_ATTR, "1"));
  }
  function revealSectionAncestors(node) {
    let section = node?.closest("section, [role='region']");
    while (section && !section.closest("#" + SIDEBAR_ID)) {
      // A mutation inside a hidden section makes its new contents unknown.
      // Reveal conservatively instead of rescanning a potentially huge feed region.
      section.removeAttribute(SECTION_HIDDEN_ATTR);
      section = section.parentElement?.closest("section, [role='region']") || null;
    }
  }
  function queueRoot(root) {
    if (!root || (root.nodeType !== Node.ELEMENT_NODE && root.nodeType !== Node.DOCUMENT_NODE)) return;
    if (root.nodeType === Node.ELEMENT_NODE && (root.id === SIDEBAR_ID || root.closest("#" + SIDEBAR_ID))) return;
    // If a background tab accumulates too many roots, collapse to one bounded full scan
    // rather than dropping older nodes and leaving some newly loaded posts unfiltered.
    if (pendingRoots.has(document.body)) return;
    if (root === document.body) {
      pendingRoots.clear();
      pendingRoots.add(document.body);
      return;
    }
    pendingRoots.add(root);
    if (pendingRoots.size > 200) {
      pendingRoots.clear();
      pendingRoots.add(document.body);
    }
  }
  function scheduleFilters(records) {
    for (const record of records) {
      const target = record.target.nodeType === Node.ELEMENT_NODE ? record.target : record.target.parentElement;
      if (target?.closest("#" + SIDEBAR_ID)) continue;
      revealSectionAncestors(target);
      const targetArticle = target?.closest(ARTICLE_SELECTOR);
      if (targetArticle) queueRoot(targetArticle);
      else if (record.type === "characterData" && target) queueRoot(target);
      record.addedNodes.forEach((node) => {
        if (node.nodeType !== Node.ELEMENT_NODE) return;
        revealSectionAncestors(node);
        queueRoot(node);
      });
    }
    if (scheduled || !pendingRoots.size || !currentState.enabled) return;
    scheduled = true;
    requestAnimationFrame(() => {
      scheduled = false;
      if (!currentState.enabled) { pendingRoots.clear(); return; }
      const roots = [...pendingRoots];
      pendingRoots.clear();
      roots.filter((node) => node.isConnected && !roots.some((other) => other !== node && other.contains(node)))
        .forEach((root) => {
          try { applyFocusFilters(root); }
          catch (error) { console.error("[HSK Focus Feed] Could not re-evaluate a changed DOM region.", error); }
        });
    });
  }
  function stopFocus() {
    if (observer) { observer.disconnect(); observer = null; }
    pendingRoots.clear();
    document.documentElement.removeAttribute("data-hsk-focus");
    document.getElementById(SIDEBAR_ID)?.remove();
    clearOwnedMarks();
  }
  function startFocus() {
    if (!document.body) return;
    document.documentElement.setAttribute("data-hsk-focus", "on");
    renderSidebar();
    applyFocusFilters(document);
    if (!observer) {
      observer = new MutationObserver((records) => {
        if (location.href !== lastUrl) {
          lastUrl = location.href;
          renderSidebar();
        }
        scheduleFilters(records);
      });
      observer.observe(document.body, { childList: true, subtree: true, characterData: true });
    }
  }
  function applyState(state) {
    currentState = utils.sanitizeState(state);
    if (currentState.enabled) startFocus();
    else stopFocus();
  }
  function syncState() {
    try {
      if (typeof chrome === "undefined" || !chrome.runtime?.id) { stopFocus(); return; }
      chrome.storage.local.get(STORAGE_DEFAULTS, (state) => {
        try {
          if (!chrome.runtime?.id) { stopFocus(); return; }
          const storageError = chrome.runtime.lastError;
          applyState(storageError ? STORAGE_DEFAULTS : state);
        } catch { stopFocus(); }
      });
    } catch {
      // Extension context can be invalidated while a Facebook tab remains open.
      stopFocus();
    }
  }
  try {
    chrome.storage.onChanged.addListener((changes, area) => {
      if (area === "local" && (changes.enabled || changes.sources)) syncState();
    });
  } catch { stopFocus(); }
  window.addEventListener("pageshow", syncState);
  syncState();
})();