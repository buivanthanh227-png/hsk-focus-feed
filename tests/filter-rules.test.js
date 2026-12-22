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
