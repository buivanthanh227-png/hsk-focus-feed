"use strict";

const utils = window.HSKFocusUtils;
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
let writeQueue = Promise.resolve();

function setStatus(message, isError = false) {
  statusText.textContent = message;
  statusText.style.color = isError ? "#b91c1c" : "#475569";
}

function readStorage() {
  return new Promise((resolve, reject) => {
    try {
      if (!chrome.runtime?.id) throw new Error("Extension context invalidated");
      chrome.storage.local.get(DEFAULT_STATE, (data) => {
        try {
          if (!chrome.runtime?.id) throw new Error("Extension context invalidated");
          if (chrome.runtime.lastError) reject(chrome.runtime.lastError);
          else resolve(utils.sanitizeState(data));
        } catch (error) { reject(error); }
      });
    } catch (error) { reject(error); }
  });
}

function save(nextState) {
  return new Promise((resolve, reject) => {
    try {
      if (!chrome.runtime?.id) throw new Error("Extension context invalidated");
      chrome.storage.local.set(nextState, () => {
        try {
          if (!chrome.runtime?.id) throw new Error("Extension context invalidated");
          if (chrome.runtime.lastError) reject(chrome.runtime.lastError);
          else resolve();
        } catch (error) { reject(error); }
      });
    } catch (error) { reject(error); }
  });
}

function enqueueMutation(mutator) {
  const operation = writeQueue.then(async () => {
    const latest = await readStorage();
    const next = utils.sanitizeState(mutator(latest));
    await save(next);
    state = next;
    renderList();
    enabledToggle.checked = state.enabled;
    return state;
  });
  writeQueue = operation.catch(() => {});
  return operation;
}

async function load(announce = true) {
  try {
    state = await readStorage();
    enabledToggle.checked = state.enabled;
    renderList();
    if (announce) setStatus(state.enabled ? "Focus đang bật trên các tab Facebook." : "Focus đang tắt.");
  } catch {
    state = { ...DEFAULT_STATE, sources: [] };
    enabledToggle.checked = false;
    renderList();
    if (announce) setStatus("Không đọc được dữ liệu tiện ích.", true);
  }
}

function visibleSources() {
  const query = searchInput.value.trim().toLocaleLowerCase("vi");
  return state.sources
    .map((source, index) => ({ ...source, index }))
    .filter((source) => {
      const matchesQuery = source.name.toLocaleLowerCase("vi").includes(query);
      const matchesFilter = activeFilter === "all" ||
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
    empty.textContent = state.sources.length
      ? "Không tìm thấy nguồn phù hợp."
      : "Chưa có nguồn nào. Hãy thêm nhóm hoặc Fanpage ở trên.";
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
    open.addEventListener("click", async () => {
      try {
        if (!chrome.runtime?.id) throw new Error("Extension context invalidated");
        await chrome.tabs.create({ url: source.url });
      } catch {
        setStatus("Không thể mở nguồn. Tiện ích có thể vừa được cập nhật - hãy đóng và mở lại popup.", true);
      }
    });

    const favorite = document.createElement("button");
    favorite.type = "button";
    favorite.className = "icon-btn favorite";
    favorite.textContent = source.favorite ? "★" : "☆";
    favorite.title = source.favorite ? "Bỏ yêu thích" : "Đánh dấu yêu thích";
    favorite.setAttribute("aria-label", favorite.title);
    favorite.addEventListener("click", async () => {
      try {
        await enqueueMutation((latest) => ({
          ...latest,
          sources: latest.sources.map((item) =>
            item.id === source.id ? { ...item, favorite: !item.favorite } : item
          )
        }));
        setStatus("Đã cập nhật yêu thích.");
      } catch {
        setStatus("Không thể lưu thay đổi. Hãy thử lại.", true);
      }
    });

    const remove = document.createElement("button");
    remove.type = "button";
    remove.className = "icon-btn remove";
    remove.textContent = "×";
    remove.title = "Xóa nguồn";
    remove.setAttribute("aria-label", "Xóa " + source.name);
    remove.addEventListener("click", async () => {
      try {
        await enqueueMutation((latest) => ({
          ...latest,
          sources: latest.sources.filter((item) => item.id !== source.id)
        }));
        setStatus("Đã xóa nguồn.");
      } catch {
        setStatus("Không thể xóa nguồn. Hãy thử lại.", true);
      }
    });

    row.append(open, favorite, remove);
    sourceList.appendChild(row);
  });
}

enabledToggle.addEventListener("change", async () => {
  const enabled = enabledToggle.checked;
  try {
    await enqueueMutation((latest) => ({ ...latest, enabled }));
    setStatus(enabled
      ? "Focus đã bật trên các tab Facebook."
      : "Focus đã tắt trên các tab Facebook.");
  } catch {
    enabledToggle.checked = state.enabled;
    setStatus("Không thể lưu trạng thái.", true);
  }
});

sourceForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const name = sourceName.value.trim();
  const url = utils.normalizeFacebookUrl(sourceUrl.value);
  if (!name || !url) {
    setStatus("Hãy nhập tên và URL HTTPS thuộc facebook.com hợp lệ.", true);
    return;
  }

  try {
    await enqueueMutation((latest) => {
      if (latest.sources.some((source) => source.url === url)) {
        throw new Error("DUPLICATE_SOURCE");
      }
      const id = globalThis.crypto?.randomUUID
        ? globalThis.crypto.randomUUID()
        : "source-" + Date.now() + "-" + Math.random().toString(16).slice(2);
      return {
        ...latest,
        sources: [...latest.sources, {
          id,
          name: name.slice(0, 80),
          url,
          type: sourceType.value === "page" ? "page" : "group",
          favorite: false
        }]
      };
    });
    sourceForm.reset();
    sourceType.value = "group";
    activeFilter = "all";
    renderList();
    setStatus("Đã lưu nguồn Facebook.");
  } catch (error) {
    setStatus(error?.message === "DUPLICATE_SOURCE"
      ? "Nguồn này đã có trong danh sách."
      : "Không thể lưu nguồn. Hãy thử lại.", true);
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
  if (area === "local" && (changes.sources || changes.enabled)) load(false);
});

load(true);