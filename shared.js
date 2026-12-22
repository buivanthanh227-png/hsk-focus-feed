(() => {
  "use strict";
  const root = typeof window !== "undefined" ? window : globalThis;
  const ALLOWED_HOSTS = new Set(["facebook.com", "www.facebook.com"]);

  function normalizeFacebookUrl(raw) {
    if (typeof raw !== "string" || !raw.trim()) return null;
    try {
      const url = new URL(raw.trim());
      const host = url.hostname.toLowerCase().replace(/\.$/, "");
      if (
        url.protocol !== "https:" ||
        !ALLOWED_HOSTS.has(host) ||
        url.username ||
        url.password ||
        (url.port && url.port !== "443")
      ) return null;

      url.hostname = "www.facebook.com";
      url.port = "";
      url.hash = "";

      if (url.pathname.toLowerCase() === "/profile.php") {
        const id = url.searchParams.get("id");
        if (!id || !/^\d+$/.test(id)) return null;
        url.search = "";
        url.searchParams.set("id", id);
      } else {
        url.search = "";
      }

      url.pathname = url.pathname.replace(/\/{2,}/g, "/").replace(/\/+$/, "") || "/";
      return url.href;
    } catch {
      return null;
    }
  }

  function sanitizeSources(input) {
    if (!Array.isArray(input)) return [];
    const result = [];
    const seen = new Set();

    for (const [index, item] of input.entries()) {
      if (!item || typeof item !== "object" || Array.isArray(item)) continue;
      const name = typeof item.name === "string" ? item.name.trim().slice(0, 80) : "";
      const url = normalizeFacebookUrl(item.url);
      const type = item.type === "page" ? "page" : item.type === "group" ? "group" : null;
      if (!name || !url || !type || seen.has(url)) continue;
      seen.add(url);
      result.push({
        id: typeof item.id === "string" && item.id ? item.id : "source-" + index,
        name,
        url,
        type,
        favorite: item.favorite === true
      });
      if (result.length >= 500) break;
    }
    return result;
  }

  function sanitizeState(input) {
    const data = input && typeof input === "object" && !Array.isArray(input) ? input : {};
    return {
      enabled: data.enabled === true,
      sources: sanitizeSources(data.sources)
    };
  }

  root.HSKFocusUtils = Object.freeze({ normalizeFacebookUrl, sanitizeSources, sanitizeState });
})();