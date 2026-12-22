(() => {
  if (window.__HSK_FOCUS_FEED_INITIALIZED__) return;
  window.__HSK_FOCUS_FEED_INITIALIZED__ = true;

  const STORAGE_DEFAULTS = { enabled: false, sources: [] };
  const SIDEBAR_ID = "hsk-focus-sidebar";
  const STYLE_ID = "hsk-focus-styles";
  const HIDDEN_ATTR = "data-hsk-focus-hidden";
  const OWNED_ATTR = "data-hsk-focus-owned";
  const SECTION_HIDDEN_ATTR = "data-hsk-focus-section-hidden";
  const LABELS = [
    "sponsored", "được tài trợ", "được quảng cáo",
    "suggested for you", "gợi ý cho bạn", "bài viết được đề xuất"
  ];

  let observer = null;
  let currentState = { enabled: false, sources: [] };
  let scheduled = false;
  let lastUrl = location.href;

  const normalize = (value) => (value || "").replace(/\s+/g, " ").trim().toLocaleLowerCase("vi");

  function ensureStyles() {
    if (document.getElementById(STYLE_ID)) return;
    const link = document.createElement("link");
    link.id = STYLE_ID;
    link.rel = "stylesheet";
    link.href = chrome.runtime.getURL("styles.css");
    (document.head || document.documentElement).appendChild(link);
  }

  function removeStyles() {
    document.getElementById(STYLE_ID)?.remove();
  }

  function clearOwnedMarks() {
    document.querySelectorAll("[" + HIDDEN_ATTR + "]").forEach((element) => {
      element.removeAttribute(HIDDEN_ATTR);
    });
    document.querySelectorAll("[" + SECTION_HIDDEN_ATTR + "]").forEach((element) => {
      element.removeAttribute(SECTION_HIDDEN_ATTR);
    });
    document.querySelectorAll("[" + OWNED_ATTR + "]").forEach((element) => {
      element.removeAttribute(OWNED_ATTR);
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

    const header = document.createElement("div");
    header.className = "hsk-sidebar-heading";
    header.textContent = "HSK Focus Feed";
    aside.appendChild(header);

    const search = document.createElement("input");
    search.className = "hsk-sidebar-search";
    search.type = "search";
    search.placeholder = "Tìm nhóm hoặc Fanpage...";
    search.setAttribute("aria-label", "Tìm nguồn Facebook");
    aside.appendChild(search);

    const filterBar = document.createElement("div");
    filterBar.className = "hsk-filter-bar";
    const list = document.createElement("div");
    list.className = "hsk-source-list";

    let activeFilter = "all";
    const filterButtons = [];
    [
      ["all", "Tất cả"],
      ["group", "Nhóm"],
      ["page", "Fanpage"],
      ["favorite", "★ Yêu thích"]
    ].forEach(([key, label]) => {
      const button = createButton(label, key === activeFilter, () => {
        activeFilter = key;
        filterButtons.forEach(({ key: itemKey, button: itemButton }) => {
          itemButton.classList.toggle("is-active", itemKey === activeFilter);
        });
        renderSources();
      });
      filterButtons.push({ key, button });
      filterBar.appendChild(button);
    });
    aside.append(filterBar, list);

    function renderSources() {
      list.replaceChildren();
      const query = normalize(search.value);
      const sources = Array.isArray(currentState.sources) ? currentState.sources : [];
      const visible = sources.filter((source) => {
        const matchesSearch = normalize(source.name).includes(query);
        const matchesFilter =
          activeFilter === "all" ||
          (activeFilter === "favorite" && source.favorite) ||
          source.type === activeFilter;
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
        const button = createButton(
          (source.favorite ? "★ " : "") + (source.type === "page" ? "Trang: " : "Nhóm: ") + source.name,
          location.href.replace(/\/$/, "") === String(source.url).replace(/\/$/, ""),
          () => { location.href = source.url; }
        );
        button.title = source.url;
        list.appendChild(button);
      });
    }

    search.addEventListener("input", renderSources);
    renderSources();
    document.body.appendChild(aside);
    aside.setAttribute(OWNED_ATTR, "1");
  }

  function getArticleCandidates() {
    const candidates = new Set(document.querySelectorAll('[role="article"]'));
    document.querySelectorAll('[role="feed"] > div').forEach((element) => {
      if (element.querySelector('[role="article"]')) return;
      if (element.innerText && element.innerText.trim().length > 40) candidates.add(element);
    });
    return [...candidates].filter((element) => !element.closest("#" + SIDEBAR_ID));
  }

  function hasExplicitNoiseLabel(article) {
    const nodes = article.querySelectorAll("span, div");
    for (const node of nodes) {
      if (node.children.length > 2) continue;
      const text = normalize(node.innerText || node.textContent);
      if (!text || text.length > 90) continue;
      if (LABELS.includes(text)) return true;
    }
    return false;
  }

  function applyConservativeFeedFilter() {
    getArticleCandidates().forEach((article) => {
      if (hasExplicitNoiseLabel(article)) {
        article.setAttribute(HIDDEN_ATTR, "1");
      } else if (article.hasAttribute(HIDDEN_ATTR)) {
        article.removeAttribute(HIDDEN_ATTR);
      }
    });
  }

  function findStandaloneSection(label) {
    const headings = document.querySelectorAll("h1, h2, h3, [role='heading']");
    for (const heading of headings) {
      if (normalize(heading.innerText || heading.textContent) !== label) continue;
      let section = heading;
      for (let level = 0; level < 4 && section.parentElement; level++) {
        section = section.parentElement;
        if (section.matches("section, [role='region']")) return section;
      }
    }
    return null;
  }

  function applyFocusFilters() {
    document.querySelectorAll("[" + SECTION_HIDDEN_ATTR + "]").forEach((element) => {
      element.removeAttribute(SECTION_HIDDEN_ATTR);
    });
    applyConservativeFeedFilter();
    // Stories/Reels are hidden only when Facebook exposes an unambiguous section heading.
    ["stories", "reels"].forEach((label) => {
      const section = findStandaloneSection(label);
      if (section && !section.closest("#" + SIDEBAR_ID)) section.setAttribute(SECTION_HIDDEN_ATTR, "1");
    });
  }

  function scheduleFilters() {
    if (scheduled || !currentState.enabled) return;
    scheduled = true;
    requestAnimationFrame(() => {
      scheduled = false;
      if (currentState.enabled) applyFocusFilters();
    });
  }

  function stopFocus() {
    if (observer) {
      observer.disconnect();
      observer = null;
    }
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
    applyFocusFilters();

    if (!observer) {
      observer = new MutationObserver(() => {
        scheduleFilters();
        if (location.href !== lastUrl) {
          lastUrl = location.href;
          renderSidebar();
        }
      });
      observer.observe(document.body, { childList: true, subtree: true });
    }
  }

  function applyState(state) {
    currentState = {
      enabled: Boolean(state.enabled),
      sources: Array.isArray(state.sources) ? state.sources : []
    };
    if (currentState.enabled) startFocus();
    else stopFocus();
  }

  function syncState() {
    chrome.storage.local.get(STORAGE_DEFAULTS, applyState);
  }

  chrome.storage.onChanged.addListener((changes, area) => {
    if (area === "local" && (changes.enabled || changes.sources)) syncState();
  });

  window.addEventListener("pageshow", syncState);
  syncState();
})();