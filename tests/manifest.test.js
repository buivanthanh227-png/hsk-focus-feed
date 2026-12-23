"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.join(__dirname, "..");
const manifest = JSON.parse(fs.readFileSync(path.join(root, "manifest.json"), "utf8"));

test("manifest statically injects scoped CSS and loads shared utilities first", () => {
  const script = manifest.content_scripts[0];
  assert.deepEqual(script.js, ["shared.js", "filter-rules.js", "content.js"]);
  assert.deepEqual(script.css, ["styles.css"]);
  assert.equal(Object.hasOwn(manifest, "web_accessible_resources"), false);
  assert.deepEqual(manifest.host_permissions, ["https://facebook.com/*", "https://www.facebook.com/*"]);
});

test("all declared extension icons exist and have PNG signatures", () => {
  for (const iconPath of Object.values(manifest.icons)) {
    const bytes = fs.readFileSync(path.join(root, iconPath));
    assert.deepEqual([...bytes.subarray(0, 8)], [137, 80, 78, 71, 13, 10, 26, 10]);
  }
  assert.deepEqual(manifest.action.default_icon, manifest.icons);
});

test("popup loads shared utilities before popup logic", () => {
  const html = fs.readFileSync(path.join(root, "popup.html"), "utf8");
  assert.ok(html.indexOf('src="shared.js"') < html.indexOf('src="popup.js"'));
});

test("content filtering avoids broad complementary and full-page text scans", () => {
  const source = fs.readFileSync(path.join(root, "content.js"), "utf8");
  assert.equal(source.includes("document.body.innerText"), false);
  assert.equal(source.includes('div[role="complementary"]'), false);
  assert.ok(source.includes("header, [role='banner']"));
  assert.ok(source.includes('[role="article"]'));
  assert.ok(source.includes("article, [role=\"article\"]"));
  assert.ok(source.includes("section.querySelector('[role=\"feed\"], main')"));
  assert.ok(source.includes("function revealSectionAncestors"));
  assert.ok(source.includes("filterRules.isNoiseLabelCandidate"));
  assert.ok(source.includes("function articleHasAllowedSource"));
  assert.ok(source.includes("function applySourceAllowlist"));
  assert.ok(source.includes("SOURCE_HIDDEN_ATTR"));
  assert.ok(source.includes("filterRules.isSafeSectionCandidate"));
  assert.ok(source.includes('window.open(source.url, "_blank", "noopener,noreferrer")'));
  const popup = fs.readFileSync(path.join(root, "popup.js"), "utf8");
  assert.ok(popup.includes("Extension context invalidated"));
});

test("content mutations are re-evaluated locally without rescanning ancestor feed regions", () => {
  const source = fs.readFileSync(path.join(root, "content.js"), "utf8");
  assert.ok(source.includes("characterData: true"));
  assert.ok(source.includes('record.type === "characterData"'));
  assert.ok(source.includes("function revealSectionAncestors"));
  assert.ok(source.includes("section.removeAttribute(SECTION_HIDDEN_ATTR)"));
  assert.ok(source.includes("if (pendingRoots.size > 200)"));
  assert.ok(source.includes("pendingRoots.add(document.body)"));
  assert.ok(source.includes("applyFocusFilters(root)"));
  assert.equal(source.includes("applyFocusFilters(document);\n        } else"), false);
  assert.ok(source.includes("sidebarFilter = key"));
  assert.ok(source.includes("Could not re-evaluate a changed DOM region"));
});

test("hidden section and rail marks are updated differentially to avoid flicker", () => {
  const source = fs.readFileSync(path.join(root, "content.js"), "utf8");
  assert.ok(source.includes("const safeSections = new Set(findStandaloneSections(root))"));
  assert.ok(source.includes("if (!safeSections.has(section)) section.removeAttribute(SECTION_HIDDEN_ATTR)"));
  assert.ok(source.includes("const safeRails = new Set(elementsWithin(root"));
  assert.ok(source.includes("if (!safeRails.has(rail)) rail.removeAttribute(RAIL_HIDDEN_ATTR)"));
});

test("popup awaits tab creation so rejected Chrome API promises are handled", () => {
  const popup = fs.readFileSync(path.join(root, "popup.js"), "utf8");
  assert.ok(popup.includes('open.addEventListener("click", async () =>'));
  assert.ok(popup.includes("await chrome.tabs.create({ url: source.url })"));
});
