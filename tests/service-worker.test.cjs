const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const ROOT = path.resolve(__dirname, "..");
const read = file => fs.readFileSync(path.join(ROOT, file), "utf8");

test("every service-worker shell URL points to a real repository file", () => {
  const source = read("sw.js");
  const entries = [...source.matchAll(/new URL\(["']([^"']+)["'],\s*self\.registration\.scope\)/g)];

  assert.ok(entries.length > 0, "The service worker should declare a shell cache");

  for (const entry of entries) {
    const url = new URL(entry[1], "https://voidforge.invalid/");
    const relativePath = decodeURIComponent(url.pathname.replace(/^\/+/, ""));
    const target = relativePath || "index.html";

    assert.ok(
      fs.existsSync(path.join(ROOT, target)),
      "Missing service-worker shell asset: " + entry[1] + " (" + target + ")"
    );
  }
});

test("the service worker caches the actual web manifest and current bookmark icon", () => {
  const source = read("sw.js");
  const manifest = JSON.parse(read("manifest.webmanifest"));

  assert.match(source, /new URL\(["']\.\/manifest\.webmanifest["']/);
  assert.match(source, /new URL\(["']\.\/assets\/icons\/bookmark-icon\.svg\?v=15["']/);
  assert.doesNotMatch(source, /["']\.\/manifest\.json["']/);
  assert.equal(manifest.icons[0].src, "./assets/icons/bookmark-icon.svg?v=15");

  const index = read("index.html");
  assert.match(index, /rel=["']manifest["'][^>]*href=["']manifest\.webmanifest["']/i);
});

test("manifest icons resolve to real local assets", () => {
  const manifest = JSON.parse(read("manifest.webmanifest"));

  for (const icon of manifest.icons || []) {
    const url = new URL(icon.src, "https://voidforge.invalid/");
    const relativePath = decodeURIComponent(url.pathname.replace(/^\/+/, ""));

    assert.ok(
      fs.existsSync(path.join(ROOT, relativePath)),
      "Missing manifest icon: " + icon.src
    );
  }
});

test("same-origin game assets are cached while dynamic API endpoints are excluded", () => {
  const source = read("sw.js");
  const match = source.match(/const STATIC_FILE_EXTENSION = (\/.*\/i);/);

  assert.ok(match, "A static file extension matcher should be defined");
  const finalSlash = match[1].lastIndexOf("/");
  const extensionMatcher = new RegExp(match[1].slice(1, finalSlash), match[1].slice(finalSlash + 1));

  assert.equal(extensionMatcher.test("/minecraft/assets/world.js"), true);
  assert.equal(extensionMatcher.test("/fortnite/assets/texture.png"), true);
  assert.equal(extensionMatcher.test("/assets/models/player.glb"), true);
  assert.equal(extensionMatcher.test("/api/jarvis"), false);
  const excludedMatch = source.match(/if \((\/.*\/i)\.test\(relativePath\)\)/);
  assert.ok(excludedMatch, "Dynamic API paths should have an exclusion rule");
  const excludedPathMatcher = new RegExp(
    excludedMatch[1].slice(1, excludedMatch[1].lastIndexOf("/")),
    excludedMatch[1].slice(excludedMatch[1].lastIndexOf("/") + 1)
  );
  assert.equal(excludedPathMatcher.test("api/jarvis"), true);
  assert.equal(excludedPathMatcher.test("socket.io/poll"), true);
  assert.equal(excludedPathMatcher.test("assets/api/luatojs.js"), false);
  assert.match(source, /updateStaticAssetCache\(request\)/);
});

test("visited HTML pages are stored for offline revisits", () => {
  const source = read("sw.js");

  assert.match(source, /async function updateNavigationCache/);
  assert.match(
    source,
    /async function updateNavigationCache[\s\S]*?cache\.put\(request, response\.clone\(\)\)/
  );
});


test("PWA manifest includes standard install icons and iOS uses a PNG touch icon", () => {
  const manifest = JSON.parse(read("manifest.webmanifest"));
  const icons = manifest.icons || [];
  assert.ok(icons.some(icon => icon.src === "./assets/icons/voidforge-mark-192.png" && icon.sizes === "192x192" && icon.type === "image/png"));
  assert.ok(icons.some(icon => icon.src === "./assets/icons/voidforge-mark-512.png" && icon.sizes === "512x512" && icon.type === "image/png"));
  const index = read("index.html");
  assert.match(index, /<link rel=["\']apple-touch-icon["\'] href=["\']\\.\/assets\/icons\/voidforge-mark-192\\.png["\']>/i);
});
