"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
require("../shared.js");

const utils = globalThis.HSKFocusUtils;

test("accepts only HTTPS Facebook apex/www hosts", () => {
  assert.equal(utils.normalizeFacebookUrl("https://www.facebook.com/groups/123"), "https://www.facebook.com/groups/123");
  assert.equal(utils.normalizeFacebookUrl("https://facebook.com/groups/123/"), "https://www.facebook.com/groups/123");
  assert.equal(utils.normalizeFacebookUrl("http://facebook.com/groups/123"), null);
  assert.equal(utils.normalizeFacebookUrl("https://facebook.com.evil.test/groups/123"), null);
  assert.equal(utils.normalizeFacebookUrl("https://l.facebook.com/l.php?u=https://evil.test"), null);
  assert.equal(utils.normalizeFacebookUrl("https://business.facebook.com/adsmanager"), null);
});

test("rejects credentials and nonstandard ports", () => {
  assert.equal(utils.normalizeFacebookUrl("https://user:pass@facebook.com/groups/1"), null);
  assert.equal(utils.normalizeFacebookUrl("https://facebook.com:8080/groups/1"), null);
});

test("removes tracking query/hash and preserves profile identifier", () => {
  assert.equal(utils.normalizeFacebookUrl("https://www.facebook.com/groups/abc/?ref=share#top"), "https://www.facebook.com/groups/abc");
  assert.equal(utils.normalizeFacebookUrl("https://facebook.com/profile.php?id=123&ref=bookmarks"), "https://www.facebook.com/profile.php?id=123");
  assert.equal(utils.normalizeFacebookUrl("https://facebook.com/profile.php?ref=bad"), null);
});

test("sanitizes malformed storage entries and deduplicates canonical URLs", () => {
  const safe = utils.sanitizeSources([
    null, "bad",
    { name: "   ", url: "https://facebook.com/groups/1", type: "group" },
    { name: "Group", url: "https://facebook.com/groups/1?ref=share", type: "group" },
    { name: "Duplicate", url: "https://www.facebook.com/groups/1/", type: "group" },
    { name: "Bad type", url: "https://facebook.com/groups/2", type: "other" },
    { name: "Page", url: "https://facebook.com/pages/2", type: "page", favorite: 1 }
  ]);
  assert.deepEqual(safe.map((item) => item.name), ["Group", "Page"]);
  assert.equal(safe[1].favorite, false);
});

test("sanitizes whole state without trusting malformed values", () => {
  assert.deepEqual(utils.sanitizeState({ enabled: "true", sources: [null] }), { enabled: false, sources: [] });
  assert.deepEqual(utils.sanitizeState(null), { enabled: false, sources: [] });
});