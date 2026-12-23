(() => {
  "use strict";
  const root = typeof window !== "undefined" ? window : globalThis;
  const normalize = (value) => String(value || "").replace(/\s+/g, " ").trim().toLocaleLowerCase("vi");
  const NOISE_LABELS = new Set(["sponsored", "được tài trợ", "được quảng cáo", "suggested for you", "gợi ý cho bạn", "bài viết được đề xuất"]);
  const SECTION_LABELS = new Set(["stories", "tin của bạn", "reels", "reels và video ngắn"]);
  function isNoiseLabelCandidate({ tagName, childElementCount, depth, text }) {
    const label = normalize(text);
    return String(tagName || "").toUpperCase() === "SPAN" && Number(childElementCount) === 0 &&
      Number(depth) >= 1 && Number(depth) <= 2 && label.length > 0 && label.length <= 90 && NOISE_LABELS.has(label);
  }
  function isSafeSectionCandidate({ label, tagName, role, childElementCount, textLength, hasFeed, articleCount }) {
    const normalizedTag = String(tagName || "").toUpperCase();
    const normalizedRole = String(role || "").toLowerCase();
    const semanticRegion = normalizedTag === "SECTION" || normalizedRole === "region";
    return SECTION_LABELS.has(normalize(label)) && semanticRegion &&
      Number(childElementCount) >= 1 && Number(childElementCount) <= 12 &&
      Number(textLength) >= 20 && Number(textLength) <= 6000 &&
      hasFeed !== true && Number(articleCount) === 0;
  }
  function sourceIdentity(raw) {
    try {
      const url = new URL(raw, "https://www.facebook.com");
      const host = url.hostname.toLowerCase().replace(/^www\./, "");
      if (url.protocol !== "https:" || host !== "facebook.com") return null;
      const path = url.pathname.replace(/\/+$/, "") || "/";
      if (path.toLowerCase() === "/profile.php") {
        const id = url.searchParams.get("id");
        return id && /^\d+$/.test(id) ? "profile:" + id : null;
      }
      return "path:" + path.toLowerCase();
    } catch { return null; }
  }

  // Compare the actual destination, not the anchor's position in Facebook's
  // frequently changing header markup. Query parameters used only for tracking
  // are ignored; profile.php IDs remain significant.
  function matchesAllowedSourceLink(href, sources, label = "") {
    if (!Array.isArray(sources)) return false;
    const candidate = sourceIdentity(href);
    if (!candidate) return false;
    const normalizedLabel = normalize(label);
    return sources.some((source) => {
      if (!source) return false;
      const wanted = sourceIdentity(source.url);
      if (wanted && wanted === candidate) return true;
      // Group post permalinks commonly extend the group URL.
      if (source.type === "group" && wanted && wanted.startsWith("path:/groups/") &&
          candidate.startsWith(wanted + "/")) return true;
      // Facebook sometimes links the source using a numeric profile URL even
      // when the user saved its vanity URL. Accept only an exact source label
      // on a Facebook link inside the current post, never arbitrary body text.
      return normalizedLabel.length >= 2 && normalizedLabel === normalize(source.name);
    });
  }

  root.HSKFocusFilterRules = Object.freeze({
    normalizeLabel: normalize,
    isNoiseLabelCandidate,
    isSafeSectionCandidate,
    matchesAllowedSourceLink
  });
})();
