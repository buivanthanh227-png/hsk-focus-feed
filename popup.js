const DEFAULT_STATE = { enabled: false, sources: [] };

const $ = (id) => document.getElementById(id);
const enabledToggle = $("enabledToggle");
const statusText = $("statusText");
const sourceForm = $("sourceForm");
const sourceName = $("sourceName");
const sourceUrl = $("sourceUrl");
const sourceType = $("sourceType");
const searchInput = $("searchInput");
const sourceList = $("sourceList");

let state = { ...DEFAULT_STATE, sources: [] };
let activeFilter = "all";

function normalizeFacebookUrl(raw) {
  try {
    const url = new URL(raw.trim());
    const host = url.hostname.toLowerCase();
    const validHost = host === "facebook.com" || host.endsWith(".facebook.com");
    if (url.protocol !== "https:" || !validHost || url.username || url.password) return null;
    url.hash = "";
    return url.href;
  } catch {
    return null;
  }
}

function setStatus(message, isError = false) {
  statusText.textContent = message;
  statusText.style.color = isError ? "#b91c1c" : "#475569";
}

function save(patch) {
  return new Promise((resolve, reject) => {
    chrome.storage.local.set(patch, () => {
      if (chrome.runtime.lastError) reject(chrome.runtime.lastError);
      else resolve();
    });
  });
}

function load() {
  chrome.storage.local.get(DEFAULT_STATE, (data) => {
    if (chrome.runtime.lastError) {
      setStatus("Không đọc được dữ liệu tiện ích.", true);
      return;
    }
    state = {
      enabled: Boolean(data.enabled),
      sources: Array.isArray(data.sources) ? data.sources : []
    };
    enabledToggle.checked = state.enabled;
    setStatus(state.enabled ? "Focus đang bật trên các tab Facebook." : "Focus đang tắt.");
    renderList();
  });
}

function visibleSources() {
  const query = searchInput.value.trim().toLocaleLowerCase("vi");
  return state.sources
    .map((source, index) => ({ ...source, index }))
    .filter((source) => {
      const matchesQuery = source.name.toLocaleLowerCase("vi").includes(query);
      const matchesFilter =
        activeFilter === "all" ||
        (activeFilter === "favorite" && source.favorite) ||
        source.type === activeFilter;
      return matchesQuery && matchesFilter;
    });
}

function renderList() {
  sourceList.replaceChildren();
  const sources = visibleSources();

  document.querySelectorAll("[data-filter]").forEach((button) => {
    button.setAttribute("aria-pressed", String(button.dataset.filter === activeFilter));
  });

  if (!sources.length) {
    const empty = document.createElement("div");
    empty.className = "empty";
    empty.textContent = state.sources.length ? "Không tìm thấy nguồn phù hợp." : "Chưa có nguồn nào. Hãy thêm nhóm hoặc Fanpage ở trên.";
    sourceList.appendChild(empty);
    return;
  }

  sources.forEach((source) => {
    const row = document.createElement("div");
    row.className = "item";

    const open = document.createElement("button");
    open.type = "button";
    open.className = "item-main";
    const name = document.createElement("span");
    name.className = "item-name";
    name.textContent = source.name;
    const kind = document.createElement("span");
    kind.className = "item-kind";
    kind.textContent = source.type === "group" ? "Nhóm Facebook" : "Fanpage";
    open.append(name, kind);
    open.title = source.url;
    open.addEventListener("click", () => {
      chrome.tabs.create({ url: source.url });
    });

    const favorite = document.createElement("button");
    favorite.type = "button";
    favorite.className = "icon-btn favorite";
    favorite.textContent = source.favorite ? "★" : "☆";
    favorite.title = source.favorite ? "Bỏ yêu thích" : "Đánh dấu yêu thích";
    favorite.setAttribute("aria-label", favorite.title);
    favorite.addEventListener("click", async () => {
      const next = state.sources.map((item, i) =>
        i === source.index ? { ...item, favorite: !item.favorite } : item
      );
      await save({ sources: next });
      state.sources = next;
      renderList();
    });

    const remove = document.createElement("button");
    remove.type = "button";
    remove.className = "icon-btn remove";
    remove.textContent = "×";
    remove.title = "Xóa nguồn";
    remove.setAttribute("aria-label", "Xóa " + source.name);
    remove.addEventListener("click", async () => {
      const next = state.sources.filter((_, i) => i !== source.index);
      await save({ sources: next });
      state.sources = next;
      renderList();
      setStatus("Đã xóa nguồn.");
    });

    row.append(open, favorite, remove);
    sourceList.appendChild(row);
  });
}

enabledToggle.addEventListener("change", async () => {
  const enabled = enabledToggle.checked;
  try {
    await save({ enabled });
    state.enabled = enabled;
    setStatus(enabled ? "Focus đã bật. Tải lại tab Facebook nếu giao diện chưa cập nhật." : "Focus đã tắt trên các tab Facebook.");
  } catch {
    enabledToggle.checked = !enabled;
    setStatus("Không thể lưu trạng thái.", true);
  }
});

sourceForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const name = sourceName.value.trim();
  const url = normalizeFacebookUrl(sourceUrl.value);
  if (!name || !url) {
    setStatus("Hãy nhập tên và URL HTTPS thuộc facebook.com hợp lệ.", true);
    return;
  }
  if (state.sources.some((source) => source.url === url)) {
    setStatus("Nguồn này đã có trong danh sách.", true);
    return;
  }

  const source = {
    id: (globalThis.crypto && crypto.randomUUID) ? crypto.randomUUID() : String(Date.now()) + Math.random().toString(16).slice(2),
    name,
    url,
    type: sourceType.value === "page" ? "page" : "group",
    favorite: false
  };

  try {
    const next = [...state.sources, source];
    await save({ sources: next });
    state.sources = next;
    sourceForm.reset();
    sourceType.value = "group";
    activeFilter = "all";
    renderList();
    setStatus("Đã lưu nguồn Facebook.");
  } catch {
    setStatus("Không thể lưu nguồn.", true);
  }
});

searchInput.addEventListener("input", renderList);
document.querySelectorAll("[data-filter]").forEach((button) => {
  button.addEventListener("click", () => {
    activeFilter = button.dataset.filter;
    renderList();
  });
});

chrome.storage.onChanged.addListener((changes, area) => {
  if (area === "local" && (changes.sources || changes.enabled)) load();
});

load();