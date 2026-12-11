const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const source = fs.readFileSync(path.join(__dirname, "..", "sw.js"), "utf8");

test("network requests have a bounded timeout so offline fallbacks can run", () => {
  assert.ok(source.includes("const NETWORK_TIMEOUT_MS = 4500"));
  assert.ok(source.includes("async function fetchWithTimeout(request)"));
  assert.ok(source.includes("controller.abort()"));
  assert.ok(source.includes("clearTimeout(timeout)"));
  assert.ok(source.includes("signal: controller.signal"));
});

test("navigation, shell and static assets all use the bounded network request", () => {
  assert.ok(source.includes("async function updateNavigationCache(request)"));
  assert.ok(source.includes("async function updateShellCache(request)"));
  assert.ok(source.includes("async function updateStaticAssetCache(request)"));
  assert.equal((source.match(/fetchWithTimeout\(request\)/g) || []).length, 4);
});

test("the offline navigation fallback remains available after timeout or network failure", () => {
  assert.ok(source.includes("updateNavigationCache(request).catch(async () => {"));
  assert.ok(source.includes("const cached = await caches.match(request)"));
  assert.ok(source.includes("const offline = await caches.match(OFFLINE_URL)"));
});

test("install-time shell downloads are bounded and cached independently", () => {
  assert.ok(source.includes("Promise.all(SHELL.map(async url"));
  assert.ok(source.includes("fetchWithTimeout(url)"));
  assert.ok(source.includes("await cache.put(url, response)"));
  assert.ok(source.includes("Shell asset skipped during install"));
  assert.ok(source.includes("await self.skipWaiting()"));
});

test("partial shell installs preserve the previous offline cache", () => {
  assert.ok(source.includes("const INSTALL_STATUS_URL = OFFLINE_URL"));
  assert.ok(source.includes('installComplete ? "complete" : "partial"'));
  assert.ok(source.includes('const installComplete = status && (await status.text()) === "complete"'));
  assert.ok(source.includes('if (installComplete) {'));
  assert.ok(source.includes('key.startsWith(CACHE_PREFIX) && key !== CACHE_NAME'));
});

test("complete cache upgrades migrate previously visited offline pages before cleanup", () => {
  const migration = source.indexOf("for (const previousName of previousNames)");
  const copy = source.indexOf("const previousCache = await caches.open(previousName)", migration);
  const put = source.indexOf("await cache.put(request, response)", copy);
  const cleanup = source.indexOf("await Promise.all(previousNames.map(name => caches.delete(name)))", put);
  assert.ok(migration >= 0 && copy > migration && put > copy && cleanup > put);
});
