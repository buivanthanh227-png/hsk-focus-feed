"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
require("../filter-rules.js");
const rules = globalThis.HSKFocusFilterRules;

test("Sponsored labels require an exact short span in the immediate header area", () => {
  assert.equal(rules.isNoiseLabelCandidate({ tagName: "SPAN", childElementCount: 0, depth: 1, text: "Sponsored" }), true);
  assert.equal(rules.isNoiseLabelCandidate({ tagName: "SPAN", childElementCount: 0, depth: 2, text: "Được tài trợ" }), true);
  assert.equal(rules.isNoiseLabelCandidate({ tagName: "DIV", childElementCount: 0, depth: 1, text: "Sponsored" }), false);
  assert.equal(rules.isNoiseLabelCandidate({ tagName: "SPAN", childElementCount: 1, depth: 1, text: "Sponsored" }), false);
  assert.equal(rules.isNoiseLabelCandidate({ tagName: "SPAN", childElementCount: 0, depth: 3, text: "Sponsored" }), false);
  assert.equal(rules.isNoiseLabelCandidate({ tagName: "SPAN", childElementCount: 0, depth: 1, text: "Sponsored content" }), false);
});

test("ambiguous comment/body labels are not treated as sponsored labels", () => {
  assert.equal(rules.isNoiseLabelCandidate({ tagName: "SPAN", childElementCount: 0, depth: 4, text: "Sponsored" }), false);
  assert.equal(rules.isNoiseLabelCandidate({ tagName: "SPAN", childElementCount: 0, depth: 2, text: "A comment mentioning Sponsored" }), false);
  assert.equal(rules.isNoiseLabelCandidate({ tagName: "SPAN", childElementCount: 0, depth: 2, text: "Gợi ý cho bạn" }), true);
});

test("Stories and Reels labels are explicit; generic labels are rejected", () => {
  assert.equal(rules.isSafeSectionCandidate({ label: "Stories", tagName: "SECTION", role: null, childElementCount: 5, textLength: 1200, hasFeed: false, articleCount: 0 }), true);
  assert.equal(rules.isSafeSectionCandidate({ label: "Reels và video ngắn", tagName: "DIV", role: "region", childElementCount: 4, textLength: 900, hasFeed: false, articleCount: 0 }), true);
  assert.equal(rules.isSafeSectionCandidate({ label: "Tin", tagName: "SECTION", childElementCount: 4, textLength: 500, hasFeed: false, articleCount: 0 }), false);
  assert.equal(rules.isSafeSectionCandidate({ label: "Video ngắn", tagName: "SECTION", childElementCount: 4, textLength: 500, hasFeed: false, articleCount: 0 }), false);
});

test("large, feed-like or article-containing regions are never hidden", () => {
  const base = { label: "Stories", tagName: "SECTION", childElementCount: 4, textLength: 500, hasFeed: false, articleCount: 0 };
  assert.equal(rules.isSafeSectionCandidate({ ...base, childElementCount: 13 }), false);
  assert.equal(rules.isSafeSectionCandidate({ ...base, textLength: 6001 }), false);
  assert.equal(rules.isSafeSectionCandidate({ ...base, textLength: 5, childElementCount: 1 }), false);
  assert.equal(rules.isSafeSectionCandidate({ ...base, textLength: 19 }), false);
  assert.equal(rules.isSafeSectionCandidate({ ...base, textLength: 20 }), true);
  assert.equal(rules.isSafeSectionCandidate({ ...base, hasFeed: true }), false);
  assert.equal(rules.isSafeSectionCandidate({ ...base, articleCount: 1 }), false);
  assert.equal(rules.isSafeSectionCandidate({ ...base, tagName: "MAIN" }), false);
});


test("allowlist matches a Page link anywhere inside the post by canonical Facebook URL", () => {
  const sources = [{ type: "page", name: "HSK Page", url: "https://www.facebook.com/hsk.page/" }];
  assert.equal(rules.matchesAllowedSourceLink("https://www.facebook.com/hsk.page/?ref=feed", sources), true);
  assert.equal(rules.matchesAllowedSourceLink("https://www.facebook.com/other.page/", sources), false);
  assert.equal(rules.matchesAllowedSourceLink("https://www.facebook.com/profile.php?id=555", sources, "HSK Page"), true);
  assert.equal(rules.matchesAllowedSourceLink("https://www.facebook.com/profile.php?id=555", sources, "A different page"), false);
});

test("allowlist matches Group links and ignores trailing slashes and tracking parameters", () => {
  const sources = [{ type: "group", name: "HSK Group", url: "https://www.facebook.com/groups/123456/" }];
  assert.equal(rules.matchesAllowedSourceLink("/groups/123456/?multi_permalinks=1", sources), true);
  assert.equal(rules.matchesAllowedSourceLink("https://www.facebook.com/groups/123456/posts/99", sources), true);
  assert.equal(rules.matchesAllowedSourceLink("https://www.facebook.com/groups/999999/posts/99", sources), false);
});

test("profile.php sources are matched by numeric ID and reject non-Facebook URLs", () => {
  const sources = [{ type: "page", name: "Page", url: "https://www.facebook.com/profile.php?id=12345" }];
  assert.equal(rules.matchesAllowedSourceLink("https://facebook.com/profile.php?ref=page_internal&id=12345", sources), true);
  assert.equal(rules.matchesAllowedSourceLink("https://example.com/profile.php?id=12345", sources), false);
  assert.equal(rules.matchesAllowedSourceLink("https://www.facebook.com/profile.php?id=999", sources), false);
});

test("allowlist rejects missing or malformed source lists and invalid links", () => {
  assert.equal(rules.matchesAllowedSourceLink("https://www.facebook.com/page", []), false);
  assert.equal(rules.matchesAllowedSourceLink("javascript:alert(1)", [{ url: "https://www.facebook.com/page" }]), false);
});
