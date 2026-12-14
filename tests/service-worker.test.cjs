const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const ROOT = path.resolve(__dirname, "..");
const read = file => fs.readFileSync(path.join(ROOT, file), "utf8");
 
function createFetchHandler(cachePut) {
  const listeners = new Map();
  const cache = {
    addAll: async () => {},
    put: cachePut
  };
  const cacheStore = {
    open: async () => cache,
    match: async () => null,
    keys: async () => [],
    delete: async () => true
  };
  const self = {
    registration: { scope: "https://voidforge.invalid/" },
    location: { origin: "https://voidforge.invalid" },
    addEventListener: (type, callback) => listeners.set(type, callback),
    skipWaiting: async () => {},
    clients: { claim: async () => {} }
  };
  const sandbox = {
    self,
    caches: cacheStore,
    fetch: async () => new Response("fresh network response", { status: 200 }),
    URL,
    Response,
    Promise,
    Set,
    AbortController,
    setTimeout,
    clearTimeout,
    console: { warn: () => {} }
  };

  vm.runInNewContext(read("sw.js"), sandbox, { filename: "sw.js" });
  return listeners.get("fetch");
}

async function dispatchFetch(request, cachePut) {
  const handler = createFetchHandler(cachePut);
  let responsePromise;
  handler({
    request,
    respondWith(value) { responsePromise = Promise.resolve(value); },
    waitUntil() {}
  });
  return responsePromise;
}


test("the launcher uses the original interactive Milky Way loading screen", () => {
  const index = read("index.html");
  assert.match(index, /id="voidforge-launcher-loader"/);
  assert.match(index, /id="vfGalaxyCanvas"/);
  assert.match(index, /id="vfGalaxyShade"/);
  assert.match(index, /id="vfGalaxyBrand"/);
  assert.match(index, /id="vfGalaxySkip"/);
  assert.match(index, /requestAnimationFrame\(draw\)/);
  assert.match(index, /document\.readyState==="complete"/);
});

test("missions and Neon Rift are included in the offline shell", () => {
  const source = read("sw.js");
  assert.match(source, /CACHE_NAME = "voidforge-shell-v31"/);
  for (const asset of ["./missions.html", "./games/neon-rift/index.html", "./games/skyline-sprint/index.html", "./games/skyline-sprint/cover.svg", "./games/crystal-caverns/index.html", "./games/crystal-caverns/cover.svg", "./assets/css/professional-refresh.css", "./assets/css/mobile-compat.css", "./assets/css/clean-design-system.css", "./assets/js/mission-calendar.js"]) {
    assert.ok(source.includes(`new URL("${asset}", self.registration.scope)`), `Missing offline mission asset: ${asset}`);
  }
});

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

  assert.equal(extensionMatcher.test("/games/minecraft/assets/world.js"), true);
  assert.equal(extensionMatcher.test("/games/fortnite/assets/texture.png"), true);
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
  assert.ok(index.includes("<link rel=\"apple-touch-icon\" href=\"./assets/icons/voidforge-mark-192.png\">"));
});


test("successful page navigations survive cache write failures", async () => {
  const response = await dispatchFetch({
    url: "https://voidforge.invalid/games/asteroids/",
    method: "GET",
    mode: "navigate",
    destination: "document"
  }, async () => { throw new Error("QuotaExceededError"); });

  assert.equal(response.status, 200);
  assert.equal(await response.text(), "fresh network response");
});

test("the latest game registry survives cache write failures", async () => {
  const response = await dispatchFetch({
    url: "https://voidforge.invalid/games.json",
    method: "GET",
    mode: "cors",
    destination: ""
  }, async () => { throw new Error("QuotaExceededError"); });

  assert.equal(response.status, 200);
  assert.equal(await response.text(), "fresh network response");
});


test("the galaxy intro limits rendering work and respects reduced motion", () => {
  const index = read("index.html");
  assert.match(index, /for\(let i=0;i<850;i\+\+\)/);
  assert.match(index, /for\(let i=0;i<1900;i\+\+\)/);
  assert.match(index, /prefers-reduced-motion: reduce/);
  assert.match(index, /Date\.now\(\)-startedAt>12000/);
  assert.match(index, /if\(document\.hidden\)/);
});

test("a failed shell asset does not abort service-worker installation", () => {
  const source = read("sw.js");
  assert.match(source, /Promise\.all\(SHELL\.map\(async url/);
  assert.match(source, /Shell asset skipped during install/);
  assert.match(source, /await self\.skipWaiting\(\)/);
});
