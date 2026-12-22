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
  root.HSKFocusFilterRules = Object.freeze({ normalizeLabel: normalize, isNoiseLabelCandidate, isSafeSectionCandidate });
})();
