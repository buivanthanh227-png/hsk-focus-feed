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
  assert.equal(source.includes("innerText"), false);
  assert.equal(source.includes('div[role="complementary"]'), false);
  assert.ok(source.includes("header, [role='banner']"));
  assert.ok(source.includes('[role="article"]'));
  assert.ok(source.includes("article, [role=\"article\"]"));
  assert.ok(source.includes("section.querySelector('[role=\"feed\"], main')"));
  assert.ok(source.includes("function addSectionAncestors"));
  assert.ok(source.includes("filterRules.isNoiseLabelCandidate"));
  assert.ok(source.includes("filterRules.isSafeSectionCandidate"));
  assert.ok(source.includes('window.open(source.url, "_blank", "noopener,noreferrer")'));
  const popup = fs.readFileSync(path.join(root, "popup.js"), "utf8");
  assert.ok(popup.includes("Extension context invalidated"));
});
